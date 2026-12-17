import { useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { QuizQuestion } from '../../lib/quiz/quiz';

/**
 * Uma pergunta do questionário — a mesma para o aluno e para o professor.
 *
 * O construtor mostrava a pergunta em caixas de texto e o aluno via outra coisa
 * (botões A/B/C/D). Ou seja, o professor publicava uma maquete do que o aluno
 * ia ver, e não o que o aluno ia ver. Aqui a pré-visualização é o componente.
 *
 * `answer` responde, `review` corrige (verde na certa, vermelho na escolhida),
 * `preview` é o que o professor vê enquanto constrói — mexer nele não grava
 * nada.
 */

type Mode = 'answer' | 'review' | 'preview';

interface Props {
  question: QuizQuestion;
  index: number;
  total: number;
  mode: Mode;
  selected?: number | null;
  onSelect?: (index: number) => void;
}

export default function QuizQuestionCard({ question, index, total, mode, selected, onSelect }: Props) {
  const [previewSelection, setPreviewSelection] = useState<number | null>(null);

  const isReview = mode === 'review';
  const isPreview = mode === 'preview';
  const chosen = isPreview ? previewSelection : (selected ?? null);
  const locked = isReview;

  const handlePick = (optionIndex: number) => {
    if (locked) return;
    if (isPreview) setPreviewSelection(optionIndex);
    else onSelect?.(optionIndex);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="m-0 font-serif text-lg font-semibold leading-snug text-ink-900 dark:text-cream-100">
          {question.question || 'Pergunta sem texto'}
        </h4>
        {isPreview && (
          <span className="rounded-full bg-cream-150 px-2.5 py-1 font-mono text-2xs font-bold uppercase text-muted-strong dark:bg-ink-800">
            Pré-visualização · {index + 1}/{total}
          </span>
        )}
      </div>

      <div className="space-y-2" role="group" aria-label={`Opções da pergunta ${index + 1}`}>
        {question.options.map((option, optionIndex) => {
          const isSelected = chosen === optionIndex;
          let style =
            'border-cream-250 bg-cream-200/70 text-ink-900 hover:border-accent dark:border-ink-750 dark:bg-ink-800/60 dark:text-cream-100';

          if (isSelected) {
            style = 'border-accent bg-accent/10 text-ink-900 dark:border-gold-400 dark:bg-gold-400/10 dark:text-cream-100';
          }
          if (isReview) {
            if (optionIndex === question.correctAnswer) {
              style = 'border-success bg-success-soft text-success dark:bg-success/15';
            } else if (isSelected) {
              style = 'border-danger-700 bg-danger-700/10 text-danger-700 dark:bg-danger-700/20';
            } else {
              style = 'border-cream-250 bg-transparent text-muted-strong dark:border-ink-750';
            }
          }

          return (
            <button
              key={optionIndex}
              type="button"
              disabled={locked}
              aria-pressed={isReview ? undefined : isSelected}
              onClick={() => handlePick(optionIndex)}
              className={`flex min-h-11 w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm leading-relaxed transition-colors disabled:cursor-default ${style}`}
            >
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                  isSelected ? 'border-current' : 'border-current/40'
                }`}
              >
                {isReview && optionIndex === question.correctAnswer ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : isReview && isSelected ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : (
                  String.fromCharCode(65 + optionIndex)
                )}
              </span>
              <span>{option || 'Opção em branco'}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
