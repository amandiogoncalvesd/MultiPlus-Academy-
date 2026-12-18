// Edge function: leitura administrativa de candidaturas.
//
// Esteve a correr em produção sem existir no repositório (v4). Foi trazida para
// aqui com duas correcções que faltavam:
//
//  1. **Só um ADMIN lê.** Antes bastava um JWT válido — qualquer aluno podia
//     pedir a lista e receber nome, email e telefone de todos os candidatos,
//     porque a consulta usa a chave de serviço e não passa por RLS.
//  2. **CORS**, para poder ser chamada do browser como as outras funções.
//
// Tal como `admin-users`, não importa nada: `Deno.serve` e `fetch`.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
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

/** Só deixa passar quem tem papel ADMIN na tabela `users`. */
async function requireAdmin(req: Request): Promise<void> {
  const authorization = req.headers.get('Authorization') ?? '';
  if (!authorization.startsWith('Bearer ')) {
    throw new Response(JSON.stringify({ error: 'Não autenticado.' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: ANON_KEY, Authorization: authorization },
  });
  if (!userRes.ok) {
    throw new Response(JSON.stringify({ error: 'Sessão inválida ou expirada.' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const user = await userRes.json();
  if (!user?.id) {
    throw new Response(JSON.stringify({ error: 'Sessão inválida ou expirada.' }), {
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
    throw new Response(JSON.stringify({ error: 'Só um administrador pode ler candidaturas.' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET') return json({ error: 'Método não permitido.' }, 405);

  try {
    if (!SUPABASE_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
      return json({ error: 'A função está sem as chaves do projecto. Verifique os secrets.' }, 500);
    }

    await requireAdmin(req);

    const url = new URL(req.url);
    const statusFilter = url.searchParams.get('status');
    const queryText = (url.searchParams.get('q') || '').toLowerCase();

    let apiUrl =
      `${SUPABASE_URL}/rest/v1/applications` +
      '?select=id,nome_completo,email,telefone,course_id,modalidade,status,created_at,updated_at,curso:courses(id,title)' +
      '&order=created_at.desc';
    if (statusFilter && statusFilter !== 'ALL') {
      apiUrl += `&status=eq.${encodeURIComponent(statusFilter)}`;
    }

    const res = await fetch(apiUrl, { headers: serviceHeaders({ Prefer: 'return=representation' }) });
    let data: Array<Record<string, unknown>> = await res.json().catch(() => []);
    if (!res.ok) return json({ error: 'Não foi possível ler as candidaturas.', detail: data }, 502);

    if (queryText) {
      data = data.filter((row) => {
        // `courses.title`, não `titulo`: a coluna em `courses` está em inglês e a
        // consulta antiga pedia `titulo`, o que fazia a função devolver 502 sempre.
        const curso = (row.curso as { title?: string } | null)?.title || '';
        const haystack = `${row.nome_completo || ''} ${row.email || ''} ${row.telefone || ''} ${curso}`.toLowerCase();
        return haystack.includes(queryText);
      });
    }

    return json(data);
  } catch (error) {
    // `requireAdmin` atira respostas prontas; o resto é falha inesperada.
    if (error instanceof Response) return error;
    console.error('get-applications:', error);
    return json({ error: 'Erro inesperado ao ler as candidaturas.' }, 500);
  }
});
