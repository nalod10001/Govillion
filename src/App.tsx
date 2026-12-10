import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Flag,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Timer,
  XCircle,
} from 'lucide-react';
import {
  fetchDailyRun,
  fetchDailySet,
  formatClock,
  saveDailyRun,
  utcDateToday,
} from '@/lib/daily';
import type { DailyQuestion, DailyRun } from '@/lib/daily';

type Phase = 'loading' | 'error' | 'ready' | 'finished';

const QUESTIONS_PER_DAY = 10;

function todayLabel(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default function App() {
  const [date, setDate] = useState<string>(utcDateToday());
  const [phase, setPhase] = useState<Phase>('loading');
  const [questions, setQuestions] = useState<DailyQuestion[]>([]);
  const [run, setRun] = useState<DailyRun>({
    date,
    elapsed_seconds: 0,
    current_index: 0,
    completed: false,
  });
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setPhase('loading');
      setRunning(false);
      setSelected(null);
      setAnswered(false);
      try {
        const [set, existingRun] = await Promise.all([
          fetchDailySet(date),
          fetchDailyRun(date),
        ]);
        if (cancelled) return;

        const nextRun: DailyRun =
          existingRun ?? { date, elapsed_seconds: 0, current_index: 0, completed: false };
        setQuestions(set);
        setRun(nextRun);
        setAnswers(Array.from({ length: nextRun.current_index }, () => true));
        setPhase(set.length === 0 ? 'error' : nextRun.completed ? 'finished' : 'ready');
        if (set.length === 0) setErrorMsg('No questions are available for today yet.');
      } catch (err) {
        if (cancelled) return;
        setErrorMsg(err instanceof Error ? err.message : 'Could not load the daily quiz.');
        setPhase('error');
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [date]);

  useEffect(() => {
    if (running && phase === 'ready') {
      timerRef.current = window.setInterval(() => {
        setRun((prev) => ({ ...prev, elapsed_seconds: prev.elapsed_seconds + 1 }));
      }, 1000);
      return () => {
        if (timerRef.current !== null) window.clearInterval(timerRef.current);
      };
    }
  }, [running, phase]);

  const current = questions[run.current_index];
  const score = useMemo(() => answers.filter(Boolean).length, [answers]);
  const progressPct = (answers.length / QUESTIONS_PER_DAY) * 100;

  async function persist(next: DailyRun) {
    setRun(next);
    try {
      await saveDailyRun(next);
    } catch {
      // Timer keeps running locally; the next save will retry.
    }
  }

  function handleChoice(index: number) {
    if (!current || answered) return;
    setSelected(index);
    setAnswered(true);
    const nextAnswers = [...answers, index === current.answer_index];
    setAnswers(nextAnswers);
  }

  async function handleNext() {
    if (!current) return;
    const nextIndex = run.current_index + 1;
    setSelected(null);
    setAnswered(false);

    if (nextIndex >= questions.length) {
      setRunning(false);
      await persist({ ...run, current_index: nextIndex, completed: true });
      setPhase('finished');
      return;
    }
    await persist({ ...run, current_index: nextIndex });
  }

  function toggleTimer() {
    setRunning((r) => !r);
  }

  async function resetDay() {
    setRunning(false);
    setSelected(null);
    setAnswered(false);
    setAnswers([]);
    const fresh: DailyRun = { date, elapsed_seconds: 0, current_index: 0, completed: false };
    await persist(fresh);
    setPhase('ready');
  }

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-navy-800 bg-navy-900/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-500 font-display text-lg font-bold text-navy-950">
              G
            </span>
            <div>
              <p className="font-display text-lg font-bold tracking-wide">Govillion</p>
              <p className="text-xs text-slate-400">Daily U.S. Government Quiz</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-navy-700 bg-navy-800 px-3.5 py-1.5">
            <Timer className={`h-4 w-4 ${running ? 'text-gold-400' : 'text-slate-400'}`} />
            <span className="font-mono text-base font-semibold tabular-nums">
              {formatClock(run.elapsed_seconds)}
            </span>
            {phase === 'ready' && (
              <button
                onClick={toggleTimer}
                aria-label={running ? 'Pause timer' : 'Start timer'}
                className="ml-1 rounded-full p-1 text-slate-300 transition hover:bg-navy-700 hover:text-white"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <p className="flex items-center gap-2 text-sm text-slate-400">
            <CalendarDays className="h-4 w-4 text-gold-400" />
            {todayLabel(date)} · 10 questions, same for everyone
          </p>
          {phase !== 'loading' && phase !== 'error' && (
            <span className="rounded-full bg-navy-800 px-3 py-1 text-xs font-semibold text-slate-300">
              {answered ? `${answers.length} answered` : `${answers.length} / ${questions.length}`}
            </span>
          )}
        </div>

        <div className="mb-8 h-1.5 overflow-hidden rounded-full bg-navy-800">
          <div
            className="h-full rounded-full bg-gold-500 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {phase === 'loading' && (
          <div className="flex flex-col items-center gap-3 py-24 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin text-gold-400" />
            <p>Setting up today's quiz…</p>
          </div>
        )}

        {phase === 'error' && (
          <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border border-red-900/50 bg-red-950/40 p-8 text-center">
            <AlertCircle className="h-8 w-8 text-red-400" />
            <p className="font-semibold text-red-200">Something went wrong</p>
            <p className="text-sm text-red-300/80">{errorMsg}</p>
            <button
              onClick={() => setDate(utcDateToday())}
              className="mt-2 rounded-lg bg-red-900/60 px-4 py-2 text-sm font-semibold text-red-100 transition hover:bg-red-900"
            >
              Try again
            </button>
          </div>
        )}

        {phase === 'ready' && current && (
          <div className="rounded-2xl border border-navy-800 bg-navy-900 p-6 shadow-xl shadow-black/20 sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <span className="rounded-full bg-navy-800 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gold-400">
                {current.category}
              </span>
              <span className="text-sm text-slate-500">
                Question {run.current_index + 1} of {questions.length}
              </span>
            </div>

            <h2 className="mb-6 font-display text-xl font-semibold leading-snug sm:text-2xl">
              {current.prompt}
            </h2>

            <div className="grid gap-3">
              {current.choices.map((choice, i) => {
                const isCorrect = i === current.answer_index;
                const isPicked = selected === i;
                let cls =
                  'border-navy-700 bg-navy-800 hover:border-gold-500/60 hover:bg-navy-750';
                if (answered && isCorrect) {
                  cls = 'border-emerald-500 bg-emerald-950/60 text-emerald-100';
                } else if (answered && isPicked) {
                  cls = 'border-red-500 bg-red-950/50 text-red-100';
                } else if (answered) {
                  cls = 'border-navy-800 bg-navy-850 text-slate-500';
                }
                return (
                  <button
                    key={i}
                    disabled={answered}
                    onClick={() => handleChoice(i)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-all sm:text-base ${cls}`}
                  >
                    <span>{choice}</span>
                    {answered && isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />}
                    {answered && isPicked && !isCorrect && (
                      <XCircle className="h-5 w-5 shrink-0 text-red-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {answered && (
              <div className="mt-6 flex flex-col gap-4">
                <p className="rounded-xl border border-navy-700 bg-navy-800/60 p-4 text-sm leading-relaxed text-slate-300">
                  {current.explanation}
                </p>
                <button
                  onClick={handleNext}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gold-500 px-5 py-3 font-semibold text-navy-950 transition hover:bg-gold-400"
                >
                  {run.current_index + 1 === questions.length ? (
                    <>
                      <Flag className="h-4 w-4" /> Finish quiz
                    </>
                  ) : (
                    'Next question'
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {phase === 'finished' && (
          <div className="rounded-2xl border border-navy-800 bg-navy-900 p-8 text-center shadow-xl shadow-black/20 sm:p-10">
            <BadgeCheck className="mx-auto mb-4 h-12 w-12 text-gold-400" />
            <h2 className="font-display text-2xl font-bold">Daily quiz complete</h2>
            <p className="mt-2 text-slate-400">
              You scored {score} out of {questions.length} in {formatClock(run.elapsed_seconds)}.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              A fresh set of 10 government questions arrives tomorrow.
            </p>

            <div className="mx-auto mt-6 flex max-w-xs items-center justify-center gap-6 rounded-xl border border-navy-700 bg-navy-800/60 p-4">
              <div>
                <p className="font-display text-2xl font-bold text-gold-400">{score}</p>
                <p className="text-xs text-slate-400">Correct</p>
              </div>
              <div className="h-8 w-px bg-navy-700" />
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {formatClock(run.elapsed_seconds)}
                </p>
                <p className="text-xs text-slate-400">Time</p>
              </div>
            </div>

            <button
              onClick={resetDay}
              className="mt-8 inline-flex items-center gap-2 rounded-xl border border-navy-700 bg-navy-800 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-gold-500/50 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" /> Practice again
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-navy-800 py-5 text-center text-xs text-slate-500">
        Govillion · 10 government questions a day, tracked with your time
      </footer>
    </div>
  );
}
