import { PageId } from '../types';
import { MAIN_INSTRUCTOR } from '../data';
import { ArrowRight, CheckCircle2, MapPin, ScrollText } from 'lucide-react';

interface AboutPanelProps {
  setCurrentPage: (page: PageId) => void;
}

/* Esta página responde a três perguntas, por esta ordem:
   quem somos, como ensinamos, e o que isso vale para quem estuda. */

const PRINCIPLES = [
  {
    title: 'Turmas pequenas',
    body: 'Cada turma tem um limite de formandos para que todos falem em todas as sessões. Sem exceções.',
  },
  {
    title: 'Avaliação por entregas',
    body: 'Em vez de exames de memorização, cada módulo fecha com um documento real: um parecer, um contrato, uma defesa oral.',
  },
  {
    title: 'Inglês com contexto angolano',
    body: 'Trabalhamos com contratos, arbitragens e negociações que acontecem em Angola. O vocabulário é o do mercado real.',
  },
  {
    title: 'Formadores em exercício',
    body: 'Quem ensina continua a praticar. A formadora coordena turmas e mantém atividade profissional em tradução e interpretação.',
  },
];

export default function AboutPanel({ setCurrentPage }: AboutPanelProps) {
  return (
    <div id="about-panel-root" className="bg-cream-200 pb-20">
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-24 sm:px-6 lg:px-8 lg:pt-28">
          <p className="mp-eyebrow">A academia</p>
          <h1 className="mt-4 max-w-[26ch] font-serif text-3xl font-semibold leading-tight text-ink-900 text-balance sm:text-4xl">
            Uma academia de línguas com sede no Huambo, feita para o mercado angolano.
          </h1>
          <p className="mt-5 max-w-[62ch] text-base leading-relaxed text-body/85">
            A MultiPlus Academy nasceu de uma constatação simples: faltam profissionais angolanos
            que consigam negociar, redigir e litigar em inglês. Não por falta de capacidade, mas por
            falta de formação específica — genérica o suficiente para não servir, cara o suficiente
            para não ser acessível.
          </p>
        </div>
      </header>

      {/* Números e localização */}
      <section aria-label="A academia em números" className="border-b border-border bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div>
            <p className="font-serif text-2xl font-semibold tabular text-ink-900">Huambo</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-strong">
              <MapPin size={14} aria-hidden="true" />
              Sede e workshops presenciais
            </p>
          </div>
          <div>
            <p className="font-serif text-2xl font-semibold tabular text-ink-900">
              {MAIN_INSTRUCTOR.experienceYears} anos
            </p>
            <p className="mt-1 text-sm text-muted-strong">de experiência de ensino da formadora</p>
          </div>
          <div>
            <p className="font-serif text-2xl font-semibold tabular text-ink-900">3 módulos</p>
            <p className="mt-1 text-sm text-muted-strong">com entrega avaliada em cada um</p>
          </div>
        </div>
      </section>

      {/* Missão */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <p className="mp-eyebrow">Missão</p>
            <h2 className="mt-4 font-serif text-2xl font-semibold leading-tight text-ink-900">
              Transformar competência linguística em acesso ao trabalho.
            </h2>
          </div>
          <div className="space-y-5 text-base leading-relaxed text-body/85 lg:col-span-8">
            <p className="max-w-[68ch]">
              Ensinamos inglês onde ele decide carreiras: no direito, na gestão e na negociação
              internacional. A ambição é concreta — que quem passa por aqui consiga ler um contrato
              em inglês sem dicionário, participar numa reunião sem tradutor e defender uma posição
              num painel arbitral.
            </p>
            <p className="max-w-[68ch]">
              Não vendemos fluência em doze semanas. Vendemos prática deliberada, com avaliação
              honesta do ponto de partida e do que ficou por fazer.
            </p>
          </div>
        </div>
      </section>

      {/* Princípios */}
      <section className="border-y border-border bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="mp-eyebrow">Como ensinamos</p>
            <h2 className="mt-4 font-serif text-2xl font-semibold leading-tight text-ink-900">
              Quatro regras que não negociamos.
            </h2>
          </div>
          <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {PRINCIPLES.map((principle) => (
              <div key={principle.title} className="border-t-2 border-ink-900 pt-4">
                <dt className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-900">
                  <CheckCircle2 size={17} className="shrink-0 text-accent" aria-hidden="true" />
                  {principle.title}
                </dt>
                <dd className="mt-2 max-w-[46ch] text-sm leading-relaxed text-body/85">{principle.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Acreditação e certificados */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="mp-eyebrow">Certificação</p>
            <h2 className="mt-4 font-serif text-2xl font-semibold leading-tight text-ink-900">
              Um certificado que se pode confirmar.
            </h2>
            <p className="mt-4 max-w-[50ch] text-base leading-relaxed text-body/85">
              Cada certificado emitido tem um código único. Qualquer entidade pode verificá-lo
              online, sem contactar a academia — o que resolve a maior objeção de quem já foi
              confrontado com diplomas duvidosos.
            </p>
            <button
              type="button"
              onClick={() => setCurrentPage('verify-certificate')}
              className="ledger-secondary mt-6"
            >
              <ScrollText size={16} aria-hidden="true" />
              Verificar um certificado
            </button>
          </div>
          <div className="lg:col-span-7">
            <ol className="space-y-4">
              {[
                {
                  title: 'Formadora certificada',
                  body: 'Licenciatura em Linguística / Inglês e cédula profissional da ATIA — Associação dos Tradutores e Intérpretes de Angola.',
                },
                {
                  title: 'Avaliação alinhada ao CEFR',
                  body: 'Os níveis de saída correspondem aos descritores do Quadro Europeu Comum de Referência.',
                },
                {
                  title: 'Verificação pública',
                  body: 'O código do certificado é verificável por qualquer pessoa, a qualquer momento, nesta plataforma.',
                },
              ].map((item, index) => (
                <li key={item.title} className="mp-card flex gap-4 p-5">
                  <span className="font-serif text-xl font-semibold tabular text-accent">0{index + 1}</span>
                  <div>
                    <h3 className="text-base font-semibold text-ink-900">{item.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-body/85">{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Chamada */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-ink-900 px-6 py-10 text-white sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="max-w-[30ch] font-serif text-2xl font-semibold leading-tight text-balance">
              A próxima turma está a receber candidaturas.
            </h2>
            <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-white/70">
              Conheça o programa e o calendário antes de decidir.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCurrentPage('courses')}
            className="mp-cta-gold shrink-0"
          >
            Ver programas
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
