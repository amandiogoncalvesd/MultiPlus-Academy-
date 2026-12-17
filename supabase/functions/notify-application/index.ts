// Edge function: avisos por e-mail da secretaria (candidaturas e contactos).
//
// **É pública de propósito.** O formulário de contacto e o de candidatura estão
// na parte aberta do site: quem escreve não tem sessão. Com `verify_jwt: true`
// o gateway respondia 401 antes de a função correr e o aviso nunca chegava à
// secretaria — o `catch` do cliente engolia o erro e o utilizador só via o
// atalho «enviar por e-mail». Publica-se com `--no-verify-jwt` e o abuso
// travа-se cá dentro: honeypot, limites de tamanho e um limite por IP.
//
// Aceita dois formatos:
//  1) Invocação direta do cliente: { kind: 'application' | 'contact', payload: {...} }
//  2) Webhook de base de dados:    { type: 'INSERT', record: {...} }
//
// Sem imports: `Deno.serve` e `fetch`, como nas outras funções.

const RESEND_KEY = Deno.env.get('RESEND_API_KEY') ?? '';
// Enviar recibo ao candidato exige um domínio verificado no provedor.
// Ative com CANDIDATE_RECEIPT=true depois de configurar RESEND_FROM_VERIFIED.
const SEND_CANDIDATE_RECEIPT = (Deno.env.get('CANDIDATE_RECEIPT') ?? '').toLowerCase() === 'true';
const ACADEMY_EMAIL = Deno.env.get('ACADEMY_EMAIL') || 'multiplusacademy@gmail.com';
const FROM_ADDRESS = 'MultiPlus Academy <onboarding@resend.dev>';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

interface LooseRecord {
  [key: string]: unknown;
}

/** Limites do que se aceita de um formulário aberto. */
const LIMITS = { name: 120, email: 160, phone: 40, subject: 120, message: 4000 } as const;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Limite modesto em memória. Cada instância da função só conhece os pedidos que
 * passaram por ela — não substitui um WAF, mas trava a rajada de um formulário
 * deixado aberto a um script.
 */
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 6;
const hits = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);

  if (hits.size > 500) {
    for (const [other, stamps] of hits) {
      if (!stamps.some((at) => now - at < WINDOW_MS)) hits.delete(other);
    }
  }
  return false;
}

function pick(record: LooseRecord, keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function courseTitle(record: LooseRecord): string {
  const direct = pick(record, ['course_title', 'courseTitle']);
  if (direct) return direct;
  const nested = record['courses'] as { title?: string; titulo?: string } | null | undefined;
  const nestedTitle = nested?.title || nested?.titulo;
  if (typeof nestedTitle === 'string' && nestedTitle) return nestedTitle;
  return 'Curso não especificado';
}

/** Recibo enviado ao candidato quando CANDIDATE_RECEIPT=true. */
function buildReceipt(record: LooseRecord): { subject: string; text: string } {
  const name = pick(record, ['nome_completo', 'name']);
  const subject = 'Recebemos a sua candidatura — MultiPlus Academy';
  const text = [
    `Olá, ${name.split(' ')[0] || name}.`,
    '',
    'Recebemos a sua candidatura e a secretaria académica já foi notificada.',
    '',
    `Programa pretendido: ${courseTitle(record)}`,
    `Modalidade: ${pick(record, ['modalidade']) || 'a confirmar'}`,
    '',
    'O que acontece a seguir:',
    '1. Entramos em contacto em até dois dias úteis, por telefone ou e-mail.',
    '2. Marcamos a entrevista oral de nivelamento (no Huambo ou por videochamada).',
    '3. Depois da entrevista recebe a guia de pagamento e o calendário da turma.',
    '',
    'Se precisar de falar antes disso, responda a este e-mail ou use o WhatsApp da secretaria.',
    '',
    'MultiPlus Academy — Huambo, Angola',
    'multiplusacademy@gmail.com',
  ].join('\n');
  return { subject, text };
}

function buildEmail(kind: string, record: LooseRecord): { subject: string; text: string } {
  const now = new Date().toLocaleString('pt-PT');
  if (kind === 'contact') {
    const name = pick(record, ['name', 'nome_completo']);
    const subject = `[Contacto — ${pick(record, ['subject']) || 'Geral'}] ${name}`;
    const text = [
      'MENSAGEM RECEBIDA NO FORMULÁRIO DE CONTACTOS',
      '============================================',
      '',
      `Nome: ${name}`,
      `Correio eletrónico: ${pick(record, ['email'])}`,
      `Telefone: ${pick(record, ['phone', 'telefone'])}`,
      `Assunto: ${pick(record, ['subject'])}`,
      '',
      'Mensagem:',
      pick(record, ['message']),
      '',
      `Registado em: ${now}`,
    ].join('\n');
    return { subject, text };
  }

  const name = pick(record, ['nome_completo', 'name']);
  const subject = `Nova candidatura — ${name}`;
  const text = [
    'NOVA CANDIDATURA RECEBIDA NO SITE DA MULTIPLUS ACADEMY',
    '========================================================',
    '',
    `Nome completo: ${name}`,
    `Correio eletrónico: ${pick(record, ['email'])}`,
    `Telefone: ${pick(record, ['telefone', 'phone'])}`,
    `Curso pretendido: ${courseTitle(record)}`,
    `Modalidade: ${pick(record, ['modalidade'])}`,
    '',
    'Ação solicitada: contactar o candidato e concluir a inscrição no painel',
    'administrativo (separador Candidaturas).',
    '',
    `Registado em: ${now}`,
  ].join('\n');
  return { subject, text };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'desconhecido';
  if (rateLimited(ip)) {
    return json({ error: 'demasiados_pedidos', hint: 'Tente de novo mais tarde.' }, 429);
  }

  let body: LooseRecord = {};
  try {
    body = (await req.json()) as LooseRecord;
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }

  // Honeypot: um campo que ninguém vê. Preenchido, é um robô — responde-se «ok»
  // para não lhe dar sinal nenhum e não se envia correio.
  if (typeof body['website'] === 'string' && body['website'].trim()) return json({ ok: true });

  // Normaliza os dois formatos aceites.
  let kind = 'application';
  let record: LooseRecord = {};
  if (body && typeof body['record'] === 'object' && body['record']) {
    record = body['record'] as LooseRecord;
  } else if (body && typeof body['payload'] === 'object' && body['payload']) {
    record = body['payload'] as LooseRecord;
    kind = typeof body['kind'] === 'string' ? (body['kind'] as string) : 'application';
  } else {
    record = body;
    kind = typeof body['kind'] === 'string' ? (body['kind'] as string) : 'application';
  }
  if (kind !== 'contact' && kind !== 'application') kind = 'application';

  const name = pick(record, ['nome_completo', 'name']);
  const email = pick(record, ['email']);
  const message = pick(record, ['message']);
  const phone = pick(record, ['telefone', 'phone']);
  const subject = pick(record, ['subject']);

  if (!name || !email) return json({ error: 'missing_name_or_email' }, 422);
  if (!EMAIL_PATTERN.test(email)) return json({ error: 'invalid_email' }, 422);
  if (
    name.length > LIMITS.name ||
    email.length > LIMITS.email ||
    phone.length > LIMITS.phone ||
    subject.length > LIMITS.subject ||
    message.length > LIMITS.message
  ) {
    return json({ error: 'payload_too_large' }, 422);
  }

  if (!RESEND_KEY) return json({ error: 'resend_not_configured' }, 500);

  const { subject: mailSubject, text } = buildEmail(kind, record);

  // Recibo ao candidato (opcional): falha aqui nunca impede o aviso à secretaria.
  if (kind === 'application' && SEND_CANDIDATE_RECEIPT) {
    const receipt = buildReceipt(record);
    fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM_ADDRESS,
        to: [email],
        reply_to: ACADEMY_EMAIL,
        subject: receipt.subject,
        text: receipt.text,
      }),
    }).catch((error) => console.error('receipt_exception', error));
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_ADDRESS,
        to: [ACADEMY_EMAIL],
        subject: mailSubject,
        text,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('resend_error', res.status, JSON.stringify(data));
      return json({ error: 'resend_failed', detail: data }, 502);
    }
    return json({ ok: true, email_id: (data as { id?: string }).id ?? null });
  } catch (err) {
    console.error('resend_exception', err);
    return json({ error: 'resend_exception' }, 502);
  }
});
