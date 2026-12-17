// Gestão de contas pela administração: criar, suspender/reactivar e apagar.
//
// Esta função não importa nada de fora. A versão anterior arrancava com
// `deno.land/std@0.168.0/http/server.ts` e `esm.sh/@supabase/supabase-js@2`;
// o worker não conseguia arrancar (o gateway devolvia 503 BOOT_ERROR) e por
// isso **nenhuma** conta nova era criada — o browser só mostrava
// "Edge Function returned a non-2xx status code". Com `Deno.serve` e `fetch`
// não há resolução de módulos remotos no arranque, logo não há como falhar aí.
//
// Fala directamente com a API de autenticação (GoTrue) e com o PostgREST,
// sempre com a chave de serviço. Quem chama é verificado duas vezes: o gateway
// (verify_jwt) e, aqui, o papel na tabela `users`.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SUPABASE_URL = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/+$/, '');
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

const ROLES = ['ADMIN', 'PROFESSOR', 'ALUNO'];
const STATUSES = ['ACTIVE', 'SUSPENDED'];

type Payload = {
  action?: string;
  email?: string;
  password?: string;
  nome_completo?: string;
  telefone?: string | null;
  biografia?: string | null;
  role?: string;
  id?: string;
  status?: string;
};

class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const serviceHeaders = (extra: Record<string, string> = {}) => ({
  apikey: SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json',
  ...extra,
});

/** Lê a mensagem de erro do GoTrue ou do PostgREST e traduz as mais comuns. */
async function errorMessage(res: Response): Promise<string> {
  let body: Record<string, unknown> | null = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  const code = typeof body?.error_code === 'string' ? body.error_code : '';
  const raw =
    (typeof body?.msg === 'string' && body.msg) ||
    (typeof body?.message === 'string' && body.message) ||
    (typeof body?.error_description === 'string' && body.error_description) ||
    (typeof body?.error === 'string' && body.error) ||
    `O serviço respondeu ${res.status}.`;

  if (code === 'weak_password' || /password should be at least/i.test(raw)) {
    return 'A palavra-passe é demasiado fraca: use pelo menos 6 caracteres.';
  }
  if (code === 'email_exists' || /already been registered|already exists/i.test(raw)) {
    return 'Já existe uma conta com este email.';
  }
  if (code === 'email_address_invalid' || /invalid email/i.test(raw)) {
    return 'O email indicado não é válido.';
  }
  if (res.status === 401 || res.status === 403) {
    return 'A função não tem permissões para esta operação. Verifique as chaves do projecto.';
  }
  return raw;
}

/** Confirma que o pedido vem de um ADMIN autenticado. */
async function requireAdmin(req: Request): Promise<{ id: string; email?: string }> {
  const authorization = req.headers.get('Authorization') ?? '';
  if (!authorization.startsWith('Bearer ')) {
    throw new HttpError('Sessão inválida. Volte a entrar.', 401);
  }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: ANON_KEY, Authorization: authorization },
  });
  if (!res.ok) throw new HttpError('Sessão inválida ou expirada. Volte a entrar.', 401);

  const user = await res.json();
  if (!user?.id) throw new HttpError('Sessão inválida. Volte a entrar.', 401);

  const roleRes = await fetch(
    `${SUPABASE_URL}/rest/v1/users?select=role&id=eq.${encodeURIComponent(user.id)}&limit=1`,
    { headers: serviceHeaders() },
  );
  if (!roleRes.ok) throw new HttpError(await errorMessage(roleRes), 500);
  const rows = await roleRes.json();
  if (rows?.[0]?.role !== 'ADMIN') {
    throw new HttpError('Só um administrador pode gerir contas.', 403);
  }
  return user;
}

async function createUser(payload: Payload, actorId: string) {
  const email = (payload.email ?? '').trim().toLowerCase();
  const password = payload.password ?? '';
  const role = payload.role ?? 'ALUNO';
  const nomeCompleto = (payload.nome_completo ?? '').trim();
  const telefone = (payload.telefone ?? '') || null;
  const biografia = (payload.biografia ?? '') || null;

  if (!email || !password) throw new HttpError('Email e palavra-passe são obrigatórios.', 422);
  if (!ROLES.includes(role)) throw new HttpError('Papel inválido.', 422);

  const created = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: serviceHeaders(),
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { nome_completo: nomeCompleto || email, role },
    }),
  });
  if (!created.ok) throw new HttpError(await errorMessage(created), created.status === 422 ? 422 : 400);
  const user = await created.json();

  // O trigger de registo cria a linha em `users` como ALUNO. Só esta função,
  // depois de confirmar que quem chama é ADMIN, pode atribuir outro papel.
  // A conta nasce com a palavra-passe padrão entregue pela secretaria: fica
  // marcada para o dono a trocar no primeiro acesso. A administração nunca
  // volta a tocar na palavra-passe de ninguém.
  const patched = await fetch(
    `${SUPABASE_URL}/rest/v1/users?id=eq.${encodeURIComponent(user.id)}`,
    {
      method: 'PATCH',
      headers: serviceHeaders({ Prefer: 'return=representation' }),
      body: JSON.stringify({ role, telefone, must_change_password: true }),
    },
  );
  if (!patched.ok) {
    // Não deixar meias contas: se o perfil não ficou completo, apaga-se a conta
    // criada para o administrador poder tentar outra vez sem lixo na base.
    await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${user.id}`, {
      method: 'DELETE',
      headers: serviceHeaders(),
    });
    throw new HttpError(await errorMessage(patched));
  }

  if (biografia) {
    const profile = await fetch(`${SUPABASE_URL}/rest/v1/profiles?on_conflict=user_id`, {
      method: 'POST',
      headers: serviceHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({ user_id: user.id, biografia }),
    });
    if (!profile.ok) throw new HttpError(await errorMessage(profile));
  }

  // Auditoria é desejável, não crítica: não faz falhar a criação da conta.
  await fetch(`${SUPABASE_URL}/rest/v1/audit_logs`, {
    method: 'POST',
    headers: serviceHeaders({ Prefer: 'return=minimal' }),
    body: JSON.stringify({
      actor_id: actorId,
      action: 'USER_CREATED',
      entity_type: 'user',
      entity_id: user.id,
      metadata: { role, email, hasPhone: Boolean(telefone), hasBio: Boolean(biografia) },
    }),
  }).catch(() => undefined);

  return { user };
}

async function updateStatus(payload: Payload, actorId: string) {
  const id = payload.id;
  const status = payload.status;
  if (!id || !status || !STATUSES.includes(status)) {
    throw new HttpError('É preciso indicar a conta e um estado válido.', 422);
  }
  if (id === actorId) throw new HttpError('Não pode suspender a própria conta.', 403);

  const res = await fetch(`${SUPABASE_URL}/rest/v1/users?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: serviceHeaders({ Prefer: 'return=representation' }),
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new HttpError(await errorMessage(res));
  const rows = await res.json();
  if (!rows?.length) throw new HttpError('Conta não encontrada.', 404);

  await fetch(`${SUPABASE_URL}/rest/v1/audit_logs`, {
    method: 'POST',
    headers: serviceHeaders({ Prefer: 'return=minimal' }),
    body: JSON.stringify({
      actor_id: actorId,
      action: 'USER_STATUS_UPDATED',
      entity_type: 'user',
      entity_id: id,
      metadata: { status },
    }),
  }).catch(() => undefined);

  return { id: rows[0].id, status: rows[0].status };
}

async function deleteUser(payload: Payload, actorId: string) {
  const id = payload.id;
  if (!id) throw new HttpError('É preciso indicar a conta a apagar.', 422);
  if (id === actorId) throw new HttpError('Não pode apagar a própria conta.', 403);

  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: serviceHeaders(),
  });
  if (!res.ok) {
    const message = await errorMessage(res);
    throw new HttpError(res.status === 404 ? 'Conta não encontrada.' : message, res.status === 404 ? 404 : 400);
  }

  await fetch(`${SUPABASE_URL}/rest/v1/audit_logs`, {
    method: 'POST',
    headers: serviceHeaders({ Prefer: 'return=minimal' }),
    body: JSON.stringify({
      actor_id: actorId,
      action: 'USER_DELETED',
      entity_type: 'user',
      entity_id: id,
      metadata: {},
    }),
  }).catch(() => undefined);

  return { id };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);

  try {
    // Falha cedo e em português se as chaves do projecto não chegarem ao worker.
    if (!SUPABASE_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
      throw new HttpError('A função está sem as chaves do projecto. Verifique os secrets.', 500);
    }

    const actor = await requireAdmin(req);

    let payload: Payload;
    try {
      payload = await req.json();
    } catch {
      throw new HttpError('Pedido inválido.', 400);
    }

    switch (payload?.action) {
      case 'create':
        return json({ data: await createUser(payload, actor.id) });
      case 'update-status':
        return json({ data: await updateStatus(payload, actor.id) });
      case 'delete':
        return json({ data: await deleteUser(payload, actor.id) });
      default:
        return json({ error: 'Acção inválida.' }, 400);
    }
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Erro inesperado ao falar com o serviço de contas.';
    return json({ error: message }, status);
  }
});
