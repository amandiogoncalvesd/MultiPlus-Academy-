// Edge function: configuração institucional (nome, domínio, contacto).
//
// Reescrita sem imports, como `admin-users`: o arranque com
// `deno.land/std@0.168.0` + `esm.sh/@supabase/supabase-js@2` deixou de ser de
// confiança — foi o que impediu a `admin-users` de arrancar (503 BOOT_ERROR).
//
// Duas correcções além da migração:
//
//  1. `dominio` é NOT NULL na base. O formulário não o obriga, e o código antigo
//     gravava `null` quando o campo ficava vazio — a gravação falhava com 500.
//     Agora um domínio vazio significa «manter o que lá está».
//  2. Mensagens em português e estados distintos (401 sem sessão, 403 sem papel).

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SUPABASE_URL = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/+$/, '');
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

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

/** Confirma que o pedido vem de um ADMIN autenticado. */
async function requireAdmin(req: Request): Promise<{ id: string }> {
  const authorization = req.headers.get('Authorization') ?? '';
  if (!authorization.startsWith('Bearer ')) {
    throw new Response(JSON.stringify({ error: 'Sessão inválida. Volte a entrar.' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: ANON_KEY, Authorization: authorization },
  });
  if (!userRes.ok) {
    throw new Response(JSON.stringify({ error: 'Sessão inválida ou expirada. Volte a entrar.' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const user = await userRes.json();
  if (!user?.id) {
    throw new Response(JSON.stringify({ error: 'Sessão inválida. Volte a entrar.' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const roleRes = await fetch(
    `${SUPABASE_URL}/rest/v1/users?select=role&id=eq.${encodeURIComponent(user.id)}&limit=1`,
    { headers: serviceHeaders() },
  );
  const rows = roleRes.ok ? await roleRes.json() : [];
  if (rows?.[0]?.role !== 'ADMIN') {
    throw new Response(JSON.stringify({ error: 'Precisa de permissão de administrador.' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
  return user;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);

  try {
    if (!SUPABASE_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
      return json({ error: 'A função está sem as chaves do projecto. Verifique os secrets.' }, 500);
    }

    const admin = await requireAdmin(req);

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return json({ error: 'Pedido inválido.' }, 400);
    }

    if (body.action !== 'update-institution') return json({ error: 'Acção inválida.' }, 400);

    const nome = String(body.name ?? '').trim();
    if (!nome) return json({ error: 'O nome institucional é obrigatório.' }, 422);

    const dominio = String(body.domain ?? '').trim();
    const contacto = String(body.phone ?? '').trim();

    // Só se envia o que se quer mudar: `dominio` vazio mantém o valor actual
    // (a coluna é NOT NULL, não admite `null`).
    const payload: Record<string, unknown> = {
      id: 1,
      nome,
      contacto: contacto || null,
      updated_at: new Date().toISOString(),
      updated_by: admin.id,
    };
    if (dominio) payload.dominio = dominio;

    const saved = await fetch(`${SUPABASE_URL}/rest/v1/institution_settings?on_conflict=id`, {
      method: 'POST',
      headers: serviceHeaders({ Prefer: 'resolution=merge-duplicates,return=representation' }),
      body: JSON.stringify(payload),
    });
    if (!saved.ok) {
      const detail = await saved.json().catch(() => ({}));
      return json({ error: 'Não foi possível guardar a configuração.', detail }, 500);
    }
    const rows = await saved.json();
    const data = rows?.[0] ?? null;

    // Auditoria é desejável, não crítica.
    await fetch(`${SUPABASE_URL}/rest/v1/audit_logs`, {
      method: 'POST',
      headers: serviceHeaders({ Prefer: 'return=minimal' }),
      body: JSON.stringify({
        actor_id: admin.id,
        action: 'INSTITUTION_SETTINGS_UPDATED',
        entity_type: 'institution_settings',
        metadata: { domain: data?.dominio ?? null, contact: data?.contacto ?? null },
      }),
    }).catch(() => undefined);

    return json({ data });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error('admin-settings:', error);
    return json({ error: 'Erro inesperado ao guardar a configuração.' }, 500);
  }
});
