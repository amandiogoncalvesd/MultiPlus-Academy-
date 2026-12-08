import React, { useState, useEffect } from 'react';
import { academicService } from '../../services/supabase/academicService';
import { CheckCircle2, AlertTriangle, RefreshCw, Trophy, ArrowRight, Loader2, Award, Play } from 'lucide-react';

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
}

interface QuizAreaProps {
  lessonId: string;
  userId: string;
  onQuizPassed: () => void;
}

export default function QuizArea({ lessonId, userId, onQuizPassed }: QuizAreaProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hasSubmittedCurrent, setHasSubmittedCurrent] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState(false);

  const [correctCount, setCorrectCount] = useState(0);
  const [answersLog, setAnswersLog] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [alreadyPassed, setAlreadyPassed] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [hasError, setHasError] = useState(false);

  const loadQuizAndSubmission = async () => {
    if (!lessonId || !userId) return;
    setLoading(true);
    setHasError(false);
    setQuizStarted(false);
    setCurrentQuestionIdx(0);
    setSelectedOption(null);
    setHasSubmittedCurrent(false);
    setCorrectCount(0);
    setAnswersLog([]);
    setAlreadyPassed(false);
    setLastScore(null);

    try {
      const submissions = await academicService.getQuizSubmissions(userId);
      const pastSubmission = submissions.find((s) => s.lesson_id === lessonId);
      if (pastSubmission) {
        setLastScore(pastSubmission.score);
        if (pastSubmission.score >= 100) {
          setAlreadyPassed(true);
        }
      }
    } catch (err) {
      console.error('Error loading quiz submission:', err);
    }

    try {
      const dbQuiz = await academicService.getQuizByLesson(lessonId);
      setQuestions((dbQuiz as QuizQuestion[]) ?? []);
    } catch (err) {
      console.error('Error loading quiz:', err);
      setHasError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuizAndSubmission();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, userId]);

  useEffect(() => {
    if (!showConfetti) return;
    const timer = window.setTimeout(() => setShowConfetti(false), 2200);
    return () => window.clearTimeout(timer);
  }, [showConfetti]);

  const handleStartQuiz = () => {
    setQuizStarted(true);
    setCurrentQuestionIdx(0);
    setSelectedOption(null);
    setHasSubmittedCurrent(false);
    setIsCurrentCorrect(false);
    setCorrectCount(0);
    setAnswersLog([]);
  };

  const handleSubmitQuestion = () => {
    if (selectedOption === null) return;
    const currentQuestion = questions[currentQuestionIdx];
    const correct = selectedOption === currentQuestion.correctAnswer;
    setIsCurrentCorrect(correct);
    setHasSubmittedCurrent(true);
    setAnswersLog((prev) => [
      ...prev,
      {
        question: currentQuestion.question,
        selected: currentQuestion.options[selectedOption],
        correctAnswer: currentQuestion.options[currentQuestion.correctAnswer],
        isCorrect: correct,
      },
    ]);
    if (correct) setCorrectCount((prev) => prev + 1);
  };

  const handleNextOrFinish = async () => {
    if (currentQuestionIdx < questions.length - 1) {
      setCurrentQuestionIdx((prev) => prev + 1);
      setSelectedOption(null);
      setHasSubmittedCurrent(false);
      setIsCurrentCorrect(false);
      return;
    }

    setSaving(true);
    // correctCount já inclui a resposta que acabou de ser confirmada.
    const finalCorrect = correctCount;
    const finalScore = Math.round((finalCorrect / questions.length) * 100);
    try {
      await academicService.submitQuizResponse(userId, lessonId, finalScore, {
        totalQuestions: questions.length,
        correctAnswers: finalCorrect,
        scorePercent: finalScore,
        responses: answersLog,
      });
      setLastScore(finalScore);
      if (finalScore >= 100) {
        setAlreadyPassed(true);
        setShowConfetti(true);
        onQuizPassed();
      }
    } catch (err) {
      console.error('Error saving final quiz score:', err);
      setHasError(true);
    } finally {
      setSaving(false);
      setQuizStarted(false);
    }
  };

  if (loading) {
    return (
      <div
        id="quiz-loading"
        aria-busy="true"
        className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-cream-100 p-8 dark:border-ink-800 dark:bg-ink-900"
      >
        <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
        <span className="text-sm text-muted-strong">A carregar o questionário da aula…</span>
      </div>
    );
  }

  if (hasError) {
    return (
      <div
        id="quiz-error"
        role="alert"
        className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-danger-700/30 bg-danger-700/5 p-8 text-center"
      >
        <AlertTriangle className="h-8 w-8 text-danger-700" aria-hidden="true" />
        <div className="space-y-1">
          <h3 className="font-serif text-base font-semibold text-ink-900 dark:text-cream-100">
            Não foi possível carregar o questionário
          </h3>
          <p className="mx-auto max-w-sm text-sm text-body/80 dark:text-cream-200/80">
            Verifique a ligação e tente de novo. Se persistir, avise o seu professor em Mensagens.
          </p>
        </div>
        <button
          type="button"
          onClick={loadQuizAndSubmission}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-danger-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-danger-700/90"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Tentar novamente
        </button>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div
        id="quiz-empty"
        className="rounded-2xl border border-dashed border-cream-250 bg-cream-200/60 p-6 text-center text-sm text-muted-strong dark:border-ink-750 dark:bg-ink-900/40"
      >
        Esta aula não tem questionário de avaliação. O progresso é registado pela leitura dos materiais.
      </div>
    );
  }

  if (!quizStarted) {
    return (
      <section
        id="quiz-welcome"
        className="relative overflow-hidden rounded-2xl border border-border bg-cream-100 p-5 text-left shadow-sm dark:border-ink-800 dark:bg-ink-900"
      >
        {showConfetti && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden" aria-hidden="true">
            <div className="h-40 w-40 animate-ping rounded-full bg-accent/10" />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-250 pb-3 dark:border-ink-750">
          <h3 className="m-0 flex items-center gap-2 font-serif text-base font-semibold text-ink-900 dark:text-cream-100">
            <Trophy className="h-4 w-4 text-accent dark:text-gold-400" aria-hidden="true" />
            Questionário de compreensão
          </h3>
          <span className="text-sm text-muted-strong">
            {questions.length} {questions.length === 1 ? 'pergunta' : 'perguntas'}
          </span>
        </div>

        {alreadyPassed ? (
          <div className="mt-4 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-success/30 bg-success-soft p-3 text-success-700 dark:bg-success/10">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="m-0 text-sm font-semibold">Já concluiu este questionário com 100%.</p>
                <p className="m-0 mt-1 text-sm text-body/80 dark:text-cream-200/80">
                  A aula está concluída no seu percurso. Pode repetir o exercício para praticar.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleStartQuiz}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-accent px-4 text-sm font-semibold text-accent transition-colors hover:bg-accent/10 dark:text-gold-400"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Praticar novamente
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="space-y-1">
              <h4 className="m-0 font-serif text-base font-semibold text-ink-900 dark:text-cream-100">
                Pronto para testar os seus conhecimentos?
              </h4>
              <p className="m-0 text-sm leading-relaxed text-body/85 dark:text-cream-200/80">
                Para concluir esta aula, responda corretamente às {questions.length}{' '}
                {questions.length === 1 ? 'pergunta' : 'perguntas'} na mesma tentativa.
              </p>
            </div>

            {lastScore !== null && (
              <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-soft p-3 text-warning dark:bg-warning/10">
                <Award className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="m-0 text-sm font-semibold">Último resultado: {lastScore}%</p>
                  <p className="m-0 mt-1 text-sm text-body/80 dark:text-cream-200/80">
                    É preciso acertar todas as perguntas de uma só vez.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleStartQuiz}
              className="ledger-primary inline-flex min-h-11 items-center gap-2 px-5"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Começar questionário
            </button>
          </div>
        )}
      </section>
    );
  }

  const currentQuestion = questions[currentQuestionIdx];
  const progress = Math.round(((currentQuestionIdx + (hasSubmittedCurrent ? 1 : 0)) / questions.length) * 100);

  return (
    <section
      id="quiz-container"
      className="relative space-y-4 overflow-hidden rounded-2xl border border-border bg-cream-100 p-4 text-left shadow-sm dark:border-ink-800 dark:bg-ink-900 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-250 pb-3 dark:border-ink-750">
        <h3 className="m-0 font-serif text-base font-semibold text-ink-900 dark:text-cream-100">
          Pergunta {currentQuestionIdx + 1} de {questions.length}
        </h3>
        <span className="text-sm tabular text-muted-strong">
          {correctCount} certas até agora
        </span>
      </div>

      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-cream-250 dark:bg-ink-750"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-label="Progresso do questionário"
      >
        <div className="h-full rounded-full bg-accent transition-[width] duration-300 dark:bg-gold-400" style={{ width: `${progress}%` }} />
      </div>

      <div className="space-y-3">
        <h4 className="m-0 font-serif text-lg font-semibold leading-snug text-ink-900 dark:text-cream-100">
          {currentQuestion.question}
        </h4>

        <div className="space-y-2" role="group" aria-labelledby="quiz-question-label">
          <span id="quiz-question-label" className="sr-only">
            Escolha uma opção
          </span>
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            let optionStyle =
              'border-cream-250 bg-cream-200/70 text-ink-900 hover:border-accent dark:border-ink-750 dark:bg-ink-800/60 dark:text-cream-100';

            if (isSelected) {
              optionStyle = 'border-accent bg-accent/10 text-ink-900 dark:border-gold-400 dark:bg-gold-400/10 dark:text-cream-100';
            }
            if (hasSubmittedCurrent) {
              if (idx === currentQuestion.correctAnswer) {
                optionStyle = 'border-success bg-success-soft text-success-700 dark:bg-success/15';
              } else if (isSelected) {
                optionStyle = 'border-danger-700 bg-danger-700/10 text-danger-700 dark:bg-danger-700/20';
              } else {
                optionStyle = 'border-cream-250 bg-transparent text-muted-strong dark:border-ink-750';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={hasSubmittedCurrent}
                aria-pressed={isSelected}
                onClick={() => setSelectedOption(idx)}
                className={`flex min-h-11 w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm leading-relaxed transition-colors disabled:cursor-default ${optionStyle}`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                    isSelected ? 'border-current' : 'border-current/40'
                  }`}
                >
                  {hasSubmittedCurrent && idx === currentQuestion.correctAnswer ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : hasSubmittedCurrent && isSelected ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    String.fromCharCode(65 + idx)
                  )}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div aria-live="polite" aria-atomic="true">
        {hasSubmittedCurrent && (
          <p className={`rounded-xl px-3 py-2 text-sm font-semibold ${isCurrentCorrect ? 'bg-success-soft text-success-700' : 'bg-danger-700/10 text-danger-700'}`}>
            {isCurrentCorrect
              ? 'Resposta certa. Continue para a pergunta seguinte.'
              : 'Resposta errada. A opção certa está destacada a verde.'}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="ml-auto">
          {!hasSubmittedCurrent ? (
            <button
              type="button"
              onClick={handleSubmitQuestion}
              disabled={selectedOption === null}
              className="ledger-primary inline-flex min-h-11 items-center px-5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Confirmar resposta
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNextOrFinish}
              disabled={saving}
              className="ledger-primary inline-flex min-h-11 items-center gap-2 px-5 disabled:opacity-60"
            >
              {saving ? (
                'A guardar…'
              ) : currentQuestionIdx < questions.length - 1 ? (
                <>
                  Seguinte <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              ) : (
                'Terminar questionário'
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
