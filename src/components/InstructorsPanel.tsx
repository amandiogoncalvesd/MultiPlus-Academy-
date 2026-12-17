import { MAIN_INSTRUCTOR } from '../data';
import { PageId } from '../types';
import { BadgeCheck, BookOpen, Globe2, GraduationCap } from 'lucide-react';
import { BarRevealButton } from './ui/BarRevealButton';

interface InstructorsPanelProps {
  setCurrentPage: (page: PageId) => void;
}

export default function InstructorsPanel({ setCurrentPage }: InstructorsPanelProps) {
  const teacher = MAIN_INSTRUCTOR;

  return (
    <div id="instructors-panel-root" className="bg-cream-200 pb-20">
      <header className="border-b border-border bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-12 pt-24 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8 lg:pt-28">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-border bg-cream-150">
              <img
                src={teacher.photo}
                alt={`Retrato de ${teacher.name}`}
                width={800}
                height={1000}
                className="aspect-[4/5] w-full object-cover object-top"
              />
            </div>
          </div>
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="mp-eyebrow">Quem ensina</p>
            <h1 className="mt-4 font-serif text-3xl font-semibold leading-tight text-ink-900 text-balance sm:text-4xl">
              {teacher.name}
            </h1>
            <p className="mt-2 text-base text-muted-strong">
              {teacher.role} · {teacher.experienceYears} anos de ensino
            </p>
            <p className="mt-5 max-w-[58ch] text-base leading-relaxed text-body/85">{teacher.bio}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {teacher.institutions.map((institution) => (
                <span
                  key={institution}
                  className="rounded-[6px] border border-border bg-white px-2.5 py-1 text-sm font-medium text-body"
                >
                  {institution}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <p className="mp-eyebrow">Percurso</p>
            <h2 className="mt-4 font-serif text-2xl font-semibold leading-tight text-ink-900">
              O que sustenta o currículo.
            </h2>
          </div>

          <div className="space-y-8 lg:col-span-8">
            <section>
              <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-900">
                <GraduationCap size={18} className="text-accent" aria-hidden="true" />
                Formação
              </h3>
              <ul className="mt-3 space-y-2">
                {teacher.credentials.slice(0, 2).map((credential) => (
                  <li key={credential} className="flex gap-2.5 text-base leading-relaxed text-body/85">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    {credential}
                  </li>
                ))}
              </ul>
            </section>

            <section className="border-t border-border pt-8">
              <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-900">
                <BadgeCheck size={18} className="text-accent" aria-hidden="true" />
                Acreditação profissional
              </h3>
              <ul className="mt-3 space-y-2">
                {teacher.credentials.slice(2).map((credential) => (
                  <li key={credential} className="flex gap-2.5 text-base leading-relaxed text-body/85">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    {credential}
                  </li>
                ))}
              </ul>
            </section>

            <section className="border-t border-border pt-8">
              <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-900">
                <Globe2 size={18} className="text-accent" aria-hidden="true" />
                Vivência internacional
              </h3>
              <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-body/85">
                Experiência linguística e cultural em Inglaterra, Brasil, África do Sul, Namíbia e
                Zimbabué — a base prática que sustenta o ensino de inglês profissional.
              </p>
            </section>

            <section className="border-t border-border pt-8">
              <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-900">
                <BookOpen size={18} className="text-accent" aria-hidden="true" />
                Áreas de especialização
              </h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {teacher.specializations.map((specialization) => (
                  <li
                    key={specialization}
                    className="rounded-[6px] border border-border bg-white px-3 py-2 text-sm font-medium text-body"
                  >
                    {specialization}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-5 rounded-2xl bg-ink-900 px-6 py-9 text-white sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="max-w-[30ch] font-serif text-2xl font-semibold leading-tight text-balance">
              Quer conhecer o programa que a formadora coordena?
            </h2>
            <p className="mt-2 max-w-[48ch] text-sm leading-relaxed text-white/70">
              Ementa, calendário e modalidades no catálogo de programas.
            </p>
          </div>
          {/* Texto branco sobre transparente: este botão só existe sobre a
              faixa escura. A seta saiu — a peça não tem ícones e pôr-lhe um
              mudaria a forma que lhe dá carácter. */}
          <BarRevealButton
            type="button"
            onClick={() => setCurrentPage('courses')}
            className="mp-barfill--fit shrink-0"
          >
            Ver programas
          </BarRevealButton>
        </div>
      </main>
    </div>
  );
}
