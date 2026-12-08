import { useEffect, useState } from 'react';
import { PRINCIPAL_COURSE, MAIN_INSTRUCTOR, BLOG_POSTS } from '../data';
import { ACADEMY_WHATSAPP } from '../services/supabase/applicationService';
import { PageId } from '../types';
import { supabase } from '../lib/supabase/client';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  MapPin,
  MessagesSquare,
  MonitorPlay,
  Users,
} from 'lucide-react';

interface HomePanelProps {
  setCurrentPage: (page: PageId) => void;
  onOpenSignUp: () => void;
}

/* O hero abre com a coisa mais característica desta academia:
   um programa com data de início, e uma secretaria que responde.
   Não há gradientes, nem contador de números, nem logo animado. */

const STEPS = [
  {
    title: 'Envia a candidatura',
    body: 'Nome, contacto e o programa que quer frequentar. Leva menos de um minuto.',
  },
  {
    title: 'Falamos consigo',
    body: 'A secretaria liga para marcar a entrevista oral de nivelamento, presencial ou por videochamada.',
  },
  {
    title: 'Confirma a vaga',
    body: 'Recebe a guia de pagamento e o calendário da turma. As aulas começam na data indicada.',
  },
];

export default function HomePanel({ setCurrentPage, onOpenSignUp }: HomePanelProps) {
  const course = PRINCIPAL_COURSE;
  const [totalCourses, setTotalCourses] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from('courses')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'PUBLISHED')
      .then(({ count, error }) => {
        if (active && !error && typeof count === 'number') setTotalCourses(count);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div id="home-panel-root" className="overflow-x-hidden bg-[#FBFAF7]">
      {/* ================= BANDA DO PROGRAMA ================= */}
      <section className="bg-ink-900 pb-16 pt-28 text-white sm:pb-20 sm:pt-32">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
          <div className="lg:col-span-7">
            <p className="mp-eyebrow">Huambo · Angola</p>
            <h1 className="mt-5 max-w-[20ch] font-serif text-4xl font-semibold leading-[1.08] tracking-[-0.01em] text-balance sm:text-5xl">
              Inglês jurídico para quem trabalha em direito em Angola.
            </h1>
            <p className="mt-6 max-w-[52ch] text-base leading-relaxed text-white/75">
              Um programa de {course.duration.toLowerCase().replace(' (12 semanas)', '')} desenhado com
              advogados e juristas angolanos: contratos, arbitragem e negociação em inglês, com a
              terminologia e a prática que o mercado internacional exige.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={onOpenSignUp} className="mp-cta-gold">
                <GraduationCap size={18} aria-hidden="true" />
                Candidatar-me à próxima turma
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentPage('courses');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] border border-white/25 px-5 text-base font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/5"
              >
                Ver programa completo
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>

            <p className="mt-5 flex items-center gap-2 text-sm text-white/60">
              <MapPin size={15} aria-hidden="true" />
              Sessões ao vivo online · workshops presenciais no Huambo · vagas limitadas por turma
            </p>
          </div>

          {/* Ficha do programa — informação real, em vez de um mockup decorativo */}
          <aside className="lg:col-span-5 lg:pl-6" aria-label="Resumo do programa">
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-6">
              <p className="text-sm font-semibold text-gold-400">Programa em destaque</p>
              <h2 className="mt-2 font-serif text-xl font-semibold leading-snug text-white">
                {course.title}
              </h2>
              <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5">
                <div>
                  <dt className="text-xs text-white/55">Duração</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular">{course.duration}</dd>
                </div>
                <div>
                  <dt className="text-xs text-white/55">Carga horária</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular">{course.hours}</dd>
                </div>
                <div>
                  <dt className="text-xs text-white/55">Horário</dt>
                  <dd className="mt-0.5 text-sm font-semibold leading-snug">Terças e quintas, 18h30–20h30</dd>
                </div>
                <div>
                  <dt className="text-xs text-white/55">Modalidade</dt>
                  <dd className="mt-0.5 text-sm font-semibold">Híbrido (online + Huambo)</dd>
                </div>
              </dl>
              <div className="mt-6 border-t border-white/12 pt-5">
                <a
                  href={`https://wa.me/${ACADEMY_WHATSAPP}?text=${encodeURIComponent('Olá, gostaria de falar com a secretaria da MultiPlus Academy.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-gold-400 underline-offset-4 hover:underline"
                >
                  <MessagesSquare size={16} aria-hidden="true" />
                  Falar com a secretaria no WhatsApp
                </a>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* ================= PROVAS ================= */}
      <section className="border-b border-border bg-[#FBFAF7]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
          {[
            { value: `${MAIN_INSTRUCTOR.experienceYears}`, label: 'anos de ensino da formadora' },
            { value: '12', label: 'semanas por turma' },
            { value: '3', label: 'módulos com avaliação prática' },
            { value: totalCourses === null ? '—' : String(totalCourses), label: 'programas publicados' },
          ].map((item) => (
            <div key={item.label}>
              <p className="font-serif text-3xl font-semibold tabular text-ink-900">{item.value}</p>
              <p className="mt-1 text-sm leading-snug text-muted-strong">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= O PROGRAMA ================= */}
      <section id="programa" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <p className="mp-eyebrow">O programa</p>
            <h2 className="mt-4 font-serif text-3xl font-semibold leading-tight text-ink-900 text-balance">
              Três meses, três frentes de trabalho.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-body/85">
              Cada mês fecha com uma entrega avaliada — um parecer, um contrato ou uma defesa oral.
              Sai com documentos no portefólio, não com anotações.
            </p>
            <button
              type="button"
              onClick={() => setCurrentPage('courses')}
              className="ledger-secondary mt-6"
            >
              Ver ementa detalhada
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>

          <ol className="lg:col-span-8">
            {course.modules.map((module, index) => (
              <li
                key={module.number}
                className="grid gap-3 border-t border-border py-7 first:border-t-0 first:pt-0 sm:grid-cols-[7rem_1fr] sm:gap-6"
              >
                <div>
                  <p className="font-serif text-sm font-semibold tabular text-accent">{module.number}</p>
                  <p className="mt-0.5 text-sm text-muted-strong">{index === 0 ? 'Fundamentos' : index === 1 ? 'Prática' : 'Aplicação'}</p>
                </div>
                <div>
                  <h3 className="font-serif text-xl font-semibold text-ink-900">{module.title}</h3>
                  <ul className="mt-3 space-y-2">
                    {module.topics.map((topic) => (
                      <li key={topic} className="flex gap-2.5 text-sm leading-relaxed text-body/85">
                        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ================= COMO FUNCIONA ================= */}
      <section className="border-y border-border bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="mp-eyebrow">Admissão</p>
            <h2 className="mt-4 font-serif text-3xl font-semibold leading-tight text-ink-900">
              Do primeiro contacto à primeira aula.
            </h2>
          </div>
          <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-t-2 border-ink-900 pt-5">
                <p className="font-serif text-2xl font-semibold tabular text-accent">0{index + 1}</p>
                <h3 className="mt-2 font-serif text-lg font-semibold text-ink-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-body/85">{step.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <button type="button" onClick={onOpenSignUp} className="ledger-primary">
              Iniciar candidatura
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <a
              href={`https://wa.me/${ACADEMY_WHATSAPP}?text=${encodeURIComponent('Olá, tenho uma dúvida sobre a admissão.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-ink-900 underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
            >
              Tenho uma dúvida
            </a>
          </div>
        </div>
      </section>

      {/* ================= FORMADORA ================= */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <p className="mp-eyebrow">Quem ensina</p>
            <h2 className="mt-4 font-serif text-3xl font-semibold leading-tight text-ink-900">
              {MAIN_INSTRUCTOR.name}
            </h2>
            <p className="mt-1 text-sm text-muted-strong">{MAIN_INSTRUCTOR.role} · {MAIN_INSTRUCTOR.experienceYears} anos de ensino</p>
            <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-cream-150">
              <img
                src={MAIN_INSTRUCTOR.photo}
                alt={`Retrato de ${MAIN_INSTRUCTOR.name}`}
                width={640}
                height={640}
                loading="lazy"
                className="aspect-[4/5] w-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-8 lg:pt-12">
            <p className="max-w-[65ch] text-base leading-relaxed text-body/85">{MAIN_INSTRUCTOR.bio}</p>
            <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-semibold text-ink-900">Formação</dt>
                <dd className="mt-1 text-sm leading-relaxed text-body/85">
                  Licenciatura em Linguística / Inglês
                </dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-ink-900">Instituições</dt>
                <dd className="mt-1 text-sm leading-relaxed text-body/85">
                  {MAIN_INSTRUCTOR.institutions.join(' · ')}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-ink-900">Acreditação</dt>
                <dd className="mt-1 text-sm leading-relaxed text-body/85">
                  Cédula profissional da ATIA (Associação dos Tradutores e Intérpretes de Angola)
                </dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-ink-900">Vivência internacional</dt>
                <dd className="mt-1 text-sm leading-relaxed text-body/85">
                  Inglaterra, Brasil, África do Sul, Namíbia e Zimbabué
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setCurrentPage('instructors')}
              className="mt-8 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink-900 underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
            >
              Conhecer o percurso completo
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* ================= OUTROS PROGRAMAS + NOTAS ================= */}
      <section className="border-t border-border bg-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
          <div className="lg:col-span-7">
            <p className="mp-eyebrow">Em preparação</p>
            <h2 className="mt-4 font-serif text-2xl font-semibold text-ink-900">
              Próximos programas
            </h2>
            <p className="mt-2 max-w-[55ch] text-sm leading-relaxed text-body/85">
              Ainda não têm turma aberta. Se um deles lhe interessa, diga-nos na candidatura — a
              procura decide a ordem de abertura.
            </p>
            <ul className="mt-6 divide-y divide-border">
              {[
                { title: 'Business English', detail: 'Comunicação executiva e negociação' },
                { title: 'IELTS Preparation', detail: 'Preparação para exame académico' },
                { title: 'English for Healthcare', detail: 'Terminologia clínica e investigação' },
              ].map((program) => (
                <li key={program.title} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3.5">
                  <span className="text-base font-semibold text-ink-900">{program.title}</span>
                  <span className="text-sm text-muted-strong">{program.detail}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            <p className="mp-eyebrow">Do blog</p>
            <ul className="mt-4 space-y-5">
              {BLOG_POSTS.slice(0, 2).map((post) => (
                <li key={post.id}>
                  <button
                    type="button"
                    onClick={() => setCurrentPage('blog')}
                    className="group block w-full text-left"
                  >
                    <span className="text-xs font-semibold text-accent">{post.category}</span>
                    <span className="mt-1 block font-serif text-base font-semibold leading-snug text-ink-900 group-hover:underline group-hover:decoration-accent group-hover:decoration-2 group-hover:underline-offset-4">
                      {post.title}
                    </span>
                    <span className="mt-1 flex items-center gap-3 text-xs text-muted-strong">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={13} aria-hidden="true" />
                        {post.date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={13} aria-hidden="true" />
                        {post.readTime}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setCurrentPage('blog')}
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-ink-900 hover:text-accent"
            >
              Ver todos os artigos
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* ================= FECHO ================= */}
      <section className="bg-ink-900 py-16 text-white sm:py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <p className="mp-eyebrow">Turma com vagas limitadas</p>
            <h2 className="mt-4 max-w-[28ch] font-serif text-3xl font-semibold leading-tight text-balance">
              A próxima turma começa em {course.startDate.toLowerCase()}.
            </h2>
            <p className="mt-3 max-w-[52ch] text-base leading-relaxed text-white/70">
              A candidatura é gratuita e não obriga a matrícula. Respondemos em até dois dias úteis.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col xl:flex-row">
            <button type="button" onClick={onOpenSignUp} className="mp-cta-gold">
              <GraduationCap size={18} aria-hidden="true" />
              Candidatar-me
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage('contact')}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] border border-white/25 px-5 text-base font-semibold text-white transition hover:border-white/50 hover:bg-white/5"
            >
              <Users size={17} aria-hidden="true" />
              Falar com a academia
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
