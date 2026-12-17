import { useState, FormEvent } from 'react';
import { PageId } from '../types';
import { ArrowUp, Mail, MapPin, Phone } from 'lucide-react';
import { ACADEMY_EMAIL, ACADEMY_PHONE, ACADEMY_WHATSAPP } from '../services/supabase/applicationService';
import { SweepButton } from './ui/SweepButton';

interface FooterProps {
  setCurrentPage: (page: PageId) => void;
  /**
   * Época de Natal. Na página inicial a época manda: o rodapé perde o texto
   * institucional (endereço, descritivo, newsletter) e fica com o que serve
   * para navegar — o logotipo, os dois grupos de ligações e a linha legal.
   * Fora da homepage o rodapé completo volta, porque as páginas de conteúdo
   * precisam dele.
   */
  seasonal?: boolean;
}

const LINK_GROUPS: Array<{ title: string; links: Array<{ label: string; page: PageId }> }> = [
  {
    title: 'Academia',
    links: [
      { label: 'Programas', page: 'courses' },
      { label: 'A academia', page: 'about' },
      { label: 'Formadora', page: 'instructors' },
      { label: 'Notas e artigos', page: 'blog' },
    ],
  },
  {
    title: 'Estudantes',
    links: [
      { label: 'Entrar na plataforma', page: 'login' },
      { label: 'Verificar certificado', page: 'verify-certificate' },
      { label: 'Contactos', page: 'contact' },
    ],
  },
];

export default function Footer({ setCurrentPage, seasonal = false }: FooterProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleNewsletter = (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(address)) return;
    // Sem servidor de newsletters ainda: o pedido segue por e-mail para a secretaria,
    // em vez de fingir uma subscrição que não existe.
    const subject = encodeURIComponent('Pedido de informação — próximas turmas');
    const body = encodeURIComponent(
      `Olá.\n\nGostaria de receber informação sobre as próximas turmas da MultiPlus Academy.\n\nE-mail: ${address}\n\nObrigado.`,
    );
    window.location.href = `mailto:${ACADEMY_EMAIL}?subject=${subject}&body=${body}`;
    setSubscribed(true);
  };

  const year = new Date().getFullYear();

  return (
    <footer
      id="global-footer"
      className={`border-t border-border bg-white ${seasonal ? 'mp-x-footer' : ''}`.trim()}
    >
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.3fr_0.7fr_0.7fr_1.2fr]">
          {/* Marca */}
          <div>
            <button
              type="button"
              onClick={() => setCurrentPage('home')}
              className="flex items-center gap-2.5 rounded-lg"
              aria-label="MultiPlus Academy — página inicial"
            >
              {/* O lockup oficial já contém o nome: não repetir em texto. */}
              <img
                src="/brand/multiplus-lockup.png"
                alt=""
                width={951}
                height={240}
                className="h-14 w-auto object-contain"
              />
            </button>
            {!seasonal && (
              <>
                <p className="mt-4 max-w-[32ch] text-sm leading-relaxed text-body/85">
                  Formação em inglês profissional e jurídico, com sede no Huambo e turmas híbridas para
                  todo o país.
                </p>
                <address className="mt-5 space-y-2 text-sm not-italic text-body/85">
                  <span className="flex items-center gap-2">
                    <MapPin size={15} className="text-accent" aria-hidden="true" />
                    Huambo, Angola
                  </span>
                  <a href={`tel:${ACADEMY_PHONE}`} className="flex items-center gap-2 hover:text-ink-900">
                    <Phone size={15} className="text-accent" aria-hidden="true" />
                    {ACADEMY_PHONE}
                  </a>
                  <a href={`mailto:${ACADEMY_EMAIL}`} className="flex items-center gap-2 break-all hover:text-ink-900">
                    <Mail size={15} className="shrink-0 text-accent" aria-hidden="true" />
                    {ACADEMY_EMAIL}
                  </a>
                </address>
              </>
            )}
          </div>

          {/* Navegação */}
          {LINK_GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-sm font-semibold text-ink-900">{group.title}</h2>
              <ul className="mt-3 space-y-2">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPage(link.page);
                        window.scrollTo({ top: 0, behavior: 'auto' });
                      }}
                      className="min-h-8 text-sm text-body/85 hover:text-ink-900 hover:underline hover:decoration-accent hover:decoration-2 hover:underline-offset-4"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {/* Próximas turmas — só fora da época: é texto institucional. */}
          {!seasonal && (
          <div>
            <h2 className="text-sm font-semibold text-ink-900">Próximas turmas</h2>
            <p className="mt-3 text-sm leading-relaxed text-body/85">
              Envie o seu e-mail e a secretaria informa quando abrirem inscrições. Não é uma
              newsletter automática: recebe uma resposta de uma pessoa.
            </p>
            {subscribed ? (
              <p role="status" className="mt-4 rounded-xl border border-success/25 bg-success-soft px-3.5 py-2.5 text-sm text-[#14532D]">
                Abrimos o seu e-mail com o pedido já escrito. Envie a mensagem para concluir.
              </p>
            ) : (
              <form onSubmit={handleNewsletter} className="mt-4">
                <label htmlFor="footer-email" className="sr-only">
                  O seu e-mail
                </label>
                {/* O botão tem o lado esquerdo recto e o direito arredondado:
                    nasceu para encostar a um campo. É por isso que fica aqui,
                    colado ao e-mail, e não como botão solto. `items-stretch`
                    alinha-o com a altura do campo em vez de o deixar mais
                    alto. */}
                <div className="flex items-stretch gap-2">
                  <input
                    id="footer-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="nome@exemplo.ao…"
                    className="ledger-input flex-1 text-sm"
                  />
                  <SweepButton type="submit" className="shrink-0" aria-label="Pedir informação">
                    Pedir
                  </SweepButton>
                </div>
              </form>
            )}
            <a
              href={`https://wa.me/${ACADEMY_WHATSAPP}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-ink-900 underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
            >
              WhatsApp da secretaria
            </a>
          </div>
          )}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-strong">© {year} MultiPlus Academy. Todos os direitos reservados.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-strong">
            <button type="button" onClick={() => setCurrentPage('about')} className="hover:text-ink-900 hover:underline">
              Termos de utilização
            </button>
            <button type="button" onClick={() => setCurrentPage('contact')} className="hover:text-ink-900 hover:underline">
              Privacidade e dados
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-ink-900 hover:text-accent"
            >
              <ArrowUp size={15} aria-hidden="true" />
              Topo
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
