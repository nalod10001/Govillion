import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Play, BookOpen } from 'lucide-react';
import {
  INITIAL_QUESTIONS,
  AP_SUBJECT_CATEGORIES,
  APCategory,
  EraTag,
  QuestionItem,
  AnswerOption,
} from './questionsData';

type GameMode = 'normal' | 'daily' | 'subject' | 'era';
type ViewState = 'home' | 'playing' | 'summary' | 'logbook';

interface RoundResult {
  question: QuestionItem;
  userAnswer: string;
  matchedAnswer: AnswerOption | null;
  finalRarity: number;
  apScore: number;
  rankTitle: string;
  usedHint: boolean;
  isNewDiscovery: boolean;
}

const RANKS = [
  { tier: 1, min: 1, max: 25, title: 'Freshman Auditor' },
  { tier: 2, min: 26, max: 50, title: 'Study Hall Regular' },
  { tier: 3, min: 51, max: 75, title: 'Syllabus Scholar' },
  { tier: 4, min: 76, max: 90, title: 'Chief Reader' },
  { tier: 5, min: 91, max: 100, title: '5-Score Legend' },
];

function getRank(rarity: number) {
  const found = RANKS.find((t) => rarity >= t.min && rarity <= t.max) || RANKS[0];
  return { apScore: found.tier, rankTitle: found.title };
}

function normalize(str: string) {
  return str.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

export default function App() {
  const [view, setView] = useState<ViewState>('home');
  const [mode, setMode] = useState<GameMode>('normal');
  const [selectedCategory, setSelectedCategory] = useState<APCategory | 'ALL'>('ALL');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [selectedEra, setSelectedEra] = useState<EraTag>('Pre-1750');
  const [deck, setDeck] = useState<QuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);
  const [inputVal, setInputVal] = useState('');
  const [hintOpen, setHintOpen] = useState(false);
  const [revealed, setRevealed] = useState<RoundResult | null>(null);
  const [history, setHistory] = useState<RoundResult[]>([]);
  const [copied, setCopied] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [logFilter, setLogFilter] = useState<'all' | 'unlocked' | 'locked' | 'rare5'>('all');
  const [expandedSub, setExpandedSub] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [unlocked, setUnlocked] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('apillion_unlocked') || '{}');
    } catch {
      return {};
    }
  });

  const [daily, setDaily] = useState<{ lastDate: string; streak: number }>(() => {
    try {
      return JSON.parse(localStorage.getItem('apillion_daily') || '{"lastDate":"","streak":0}');
    } catch {
      return { lastDate: '', streak: 0 };
    }
  });

  useEffect(() => {
    localStorage.setItem('apillion_unlocked', JSON.stringify(unlocked));
  }, [unlocked]);

  useEffect(() => {
    localStorage.setItem('apillion_daily', JSON.stringify(daily));
  }, [daily]);

  useEffect(() => {
    if (view !== 'playing' || revealed) return;
    if (timeLeft <= 0) {
      submitAnswer(true);
      return;
    }
    const id = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(id);
  }, [view, revealed, timeLeft]);

  const startGame = (chosen: GameMode) => {
    setMode(chosen);
    let pool = [...INITIAL_QUESTIONS];
    if (chosen === 'subject') {
      if (selectedSubject !== 'ALL') pool = pool.filter((q) => q.subject === selectedSubject);
      else if (selectedCategory !== 'ALL')
        pool = pool.filter((q) => AP_SUBJECT_CATEGORIES[q.subject] === selectedCategory);
    } else if (chosen === 'era') {
      pool = pool.filter((q) => q.era === selectedEra);
    }
    if (pool.length === 0) pool = [...INITIAL_QUESTIONS];

    if (chosen === 'daily') {
      let seed = new Date().toISOString().slice(0, 10).split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
      pool.sort(() => {
        seed = (seed * 16807) % 2147483647;
        return (seed % 3) - 1;
      });
    } else {
      pool.sort(() => Math.random() - 0.5);
    }

    setDeck(pool.slice(0, 7));
    setCurrentIndex(0);
    setTimeLeft(25);
    setInputVal('');
    setHintOpen(false);
    setRevealed(null);
    setHistory([]);
    setView('playing');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const submitAnswer = (timedOut = false) => {
    if (revealed) return;
    const q = deck[currentIndex];
    if (!q) return;
    const cleaned = timedOut ? '' : normalize(inputVal);
    const matched = cleaned
      ? q.answers.find((a) => [a.canonical, ...(a.aliases || [])].map(normalize).includes(cleaned)) || null
      : null;

    let finalRarity = 0;
    let apScore = 0;
    let rankTitle = 'Unscored';
    let isNewDiscovery = false;

    if (matched) {
      finalRarity = Math.max(1, matched.rarity - (hintOpen ? 10 : 0));
      const r = getRank(finalRarity);
      apScore = r.apScore;
      rankTitle = r.rankTitle;
      const key = `${q.id}::${matched.canonical}`;
      if (!unlocked[key]) {
        isNewDiscovery = true;
        setUnlocked((prev) => ({ ...prev, [key]: true }));
      }
    }

    const res: RoundResult = {
      question: q,
      userAnswer: timedOut ? '' : inputVal.trim(),
      matchedAnswer: matched,
      finalRarity,
      apScore,
      rankTitle,
      usedHint: hintOpen,
      isNewDiscovery,
    };
    setRevealed(res);
    setHistory((prev) => [...prev, res]);
  };

  const nextPrompt = () => {
    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((i) => i + 1);
      setTimeLeft(25);
      setInputVal('');
      setHintOpen(false);
      setRevealed(null);
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      if (mode === 'daily') {
        const today = new Date().toISOString().slice(0, 10);
        if (daily.lastDate !== today) setDaily({ lastDate: today, streak: daily.streak + 1 });
      }
      setView('summary');
    }
  };
  const totalScore = history.reduce((acc, r) => acc + r.finalRarity, 0);
  const avgAP = history.length
    ? (history.reduce((acc, r) => acc + r.apScore, 0) / history.length).toFixed(1)
    : '0.0';

  const copyShare = () => {
    const grid = history
      .map((r) => (!r.matchedAnswer ? '⬛' : r.apScore === 5 ? '🟨' : r.apScore === 4 ? '🟦' : r.apScore === 3 ? '🟩' : '🟪'))
      .join('');
    navigator.clipboard.writeText(`🎓 APillion\nScore: ${totalScore} pts | Avg AP: ${avgAP}/5\n${grid}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const totalDiscoverable = useMemo(() => INITIAL_QUESTIONS.reduce((s, q) => s + q.answers.length, 0), []);
  const totalUnlocked = useMemo(() => Object.values(unlocked).filter(Boolean).length, [unlocked]);
  const allSubjects = useMemo(() => Object.keys(AP_SUBJECT_CATEGORIES), []);
  const q = deck[currentIndex];

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-[#0a101f] sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <button onClick={() => setView('home')} className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 flex items-center justify-center text-slate-950 font-black">AP</div>
            <span className="font-extrabold text-xl text-amber-300">APillion</span>
          </button>
          <nav className="flex items-center gap-2">
            <button
              onClick={() => setView('home')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 ${
                view !== 'logbook' ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30' : 'text-slate-400'
              }`}
            >
              <Play className="w-4 h-4" />
              <span>Play</span>
            </button>
            <button
              onClick={() => setView('logbook')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 ${
                view === 'logbook' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-slate-400'
              }`}
            >
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>Archive ({totalUnlocked}/{totalDiscoverable})</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        {view === 'home' && (
          <div className="space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <h1 className="text-4xl font-black text-white">
                How obscure is your <span className="text-amber-400">AP knowledge?</span>
              </h1>
              <p className="text-slate-400">7 prompts per round. Deep cuts earn up to 100 Rarity points.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#0d1526] border border-slate-800 p-6 flex flex-col justify-between">
                <div>
                  <h2 className="text-xl font-bold text-white">Normal Mode (All-Subject Mix)</h2>
                  <p className="text-sm text-slate-400 mt-1">7-question gauntlet across all AP courses.</p>
                </div>
                <button onClick={() => startGame('normal')} className="mt-6 w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold">
                  Start Gauntlet
                </button>
              </div>

              <div className="rounded-2xl bg-[#0d1526] border border-amber-500/30 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center">
                    <h2 className="text-xl font-bold text-white">Daily Exam Mode</h2>
                    <span className="text-xs font-mono text-amber-300">Streak: {daily.streak}d</span>
                  </div>
                  <p className="text-sm text-slate-400 mt-1">Same 7 seeded questions for everyone today.</p>
                </div>
                <button onClick={() => startGame('daily')} className="mt-6 w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold">
                  Play Daily Exam
                </button>
              </div>

              <div className="rounded-2xl bg-[#0d1526] border border-slate-800 p-6 space-y-4">
                <h2 className="text-xl font-bold text-white">Subject Cram Mode</h2>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value as APCategory | 'ALL');
                      setSelectedSubject('ALL');
                    }}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs"
                  >
                    <option value="ALL">All Categories</option>
                    <option value="STEM">STEM</option>
                    <option value="History & Social Sciences">History & Social Sciences</option>
                    <option value="English & Languages">English & Languages</option>
                    <option value="Arts">Arts</option>
                  </select>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs"
                  >
                    <option value="ALL">Any Subject</option>
                    {Array.from(new Set(INITIAL_QUESTIONS.map((item) => item.subject))).map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>
                <button onClick={() => startGame('subject')} className="w-full py-2.5 rounded-xl bg-slate-800 text-blue-300 font-bold text-sm">
                  Launch Cram Session
                </button>
              </div>

              <div className="rounded-2xl bg-[#0d1526] border border-slate-800 p-6 space-y-4">
                <h2 className="text-xl font-bold text-white">Era / Exam Year Mode</h2>
                <select
                  value={selectedEra}
                  onChange={(e) => setSelectedEra(e.target.value as EraTag)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs"
                >
                  <option value="Pre-1750">Pre-1750</option>
                  <option value="1750–1900">1750–1900</option>
                  <option value="1900–Present">1900–Present</option>
                  <option value="Founding 1955 APs">1955 Founding APs</option>
                </select>
                <button onClick={() => startGame('era')} className="w-full py-2.5 rounded-xl bg-slate-800 text-emerald-300 font-bold text-sm">
                  Start Era Challenge
                </button>
              </div>
            </div>
          </div>
        )}

        {view === 'playing' && q && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex justify-between bg-[#0d1526] border border-slate-800 rounded-2xl px-5 py-3 font-mono">
              <span>Prompt {currentIndex + 1}/{deck.length}</span>
              <span className="text-blue-300 font-bold">{timeLeft}s</span>
            </div>

            <div className="rounded-2xl bg-[#0d1526] border border-slate-800 p-6 space-y-6">
              <div className="flex gap-2 text-xs">
                <span className="px-3 py-1 rounded-full bg-blue-500/15 text-blue-300 font-bold">{q.subject}</span>
                <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">{q.era}</span>
              </div>
              <h2 className="text-2xl font-bold text-white">{q.prompt}</h2>

              {!revealed ? (
                <div className="space-y-3">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitAnswer(false);
                    }}
                    className="flex gap-3"
                  >
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputVal}
                      onChange={(e) => setInputVal(e.target.value)}
                      placeholder="Type an answer..."
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white"
                    />
                    <button type="submit" className="px-6 py-3 rounded-xl bg-amber-400 text-slate-950 font-extrabold">
                      Submit
                    </button>
                  </form>
                  {!hintOpen ? (
                    <button onClick={() => setHintOpen(true)} className="text-xs text-slate-400 hover:text-amber-300">
                      💡 Hint (-10 Rarity penalty)
                    </button>
                  ) : (
                    <p className="text-xs text-amber-200 bg-amber-500/10 p-3 rounded-xl">Hint: {q.hint}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {revealed.matchedAnswer ? (
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1">
                      <div className="flex justify-between font-bold">
                        <span>{revealed.matchedAnswer.canonical}</span>
                        <span className="text-amber-300">AP {revealed.apScore}/5 • +{revealed.finalRarity}</span>
                      </div>
                      <p className="text-xs font-semibold text-emerald-400">{revealed.rankTitle}</p>
                      <p className="text-sm text-slate-300">{revealed.matchedAnswer.fact}</p>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 font-bold">
                      {revealed.userAnswer ? `"${revealed.userAnswer}" didn't match.` : 'Time expired!'} (0 pts)
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    {[...q.answers]
                      .sort((a, b) => a.rarity - b.rarity)
                      .filter((_, i) => i === 0 || i === 2 || i === 5 || i === 7)
                      .map((ans) => (
                        <div key={ans.canonical} className="flex justify-between px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                          <span>{ans.canonical}</span>
                          <span className="font-mono text-amber-400">{ans.rarity}</span>
                        </div>
                      ))}
                  </div>

                  <button onClick={nextPrompt} className="w-full py-3.5 rounded-xl bg-blue-600 text-white font-bold">
                    {currentIndex + 1 < deck.length ? 'Next Prompt' : 'View Score Report'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {view === 'summary' && (
          <div className="max-w-2xl mx-auto rounded-2xl bg-[#0d1526] border border-slate-800 p-6 space-y-6">
            <h2 className="text-3xl font-black text-center text-white">Exam Score Report</h2>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="p-4 rounded-xl bg-slate-900">
                <p className="text-xs text-slate-400">Total Rarity</p>
                <p className="text-3xl font-black text-amber-400">{totalScore}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-900">
                <p className="text-xs text-slate-400">Avg AP Score</p>
                <p className="text-3xl font-black text-blue-400">{avgAP} / 5</p>
              </div>
            </div>
            <div className="space-y-2">
              {history.map((item, i) => (
                <div key={i} className="flex justify-between px-4 py-3 rounded-xl bg-slate-900 text-sm">
                  <span>{item.matchedAnswer ? item.matchedAnswer.canonical : 'Missed'}</span>
                  <span className="font-mono text-amber-300">AP {item.apScore} (+{item.finalRarity})</span>
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={copyShare} className="flex-1 py-3 rounded-xl bg-amber-400 text-slate-950 font-extrabold">
                {copied ? 'Copied Grid!' : 'Share Results'}
              </button>
              <button onClick={() => startGame(mode)} className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-bold">
                Play Again
              </button>
            </div>
          </div>
        )}

        {view === 'logbook' && (
          <div className="space-y-6">
            <div className="flex justify-between items-end">
              <h1 className="text-3xl font-black text-white">The Syllabus Archive</h1>
              <span className="font-mono text-sm text-amber-400">{totalUnlocked}/{totalDiscoverable} Discovered</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search AP subject..."
                className="flex-1 bg-[#0d1526] border border-slate-800 rounded-xl px-4 py-2 text-sm"
              />
              {(['all', 'unlocked', 'locked', 'rare5'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setLogFilter(f)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold uppercase ${
                    logFilter === f ? 'bg-amber-400 text-slate-950' : 'bg-[#0d1526] text-slate-400'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {allSubjects
                .filter((sub) => sub.toLowerCase().includes(logSearch.toLowerCase()))
                .map((sub) => {
                  const subQs = INITIAL_QUESTIONS.filter((item) => item.subject === sub);
                  const total = subQs.reduce((a, item) => a + item.answers.length, 0);
                  const count = subQs.reduce(
                    (a, item) => a + item.answers.filter((ans) => !!unlocked[`${item.id}::${ans.canonical}`]).length,
                    0
                  );
                  const open = expandedSub === sub;
                  return (
                    <div key={sub} className="rounded-2xl bg-[#0d1526] border border-slate-800 overflow-hidden">
                      <button
                        onClick={() => setExpandedSub(open ? null : sub)}
                        className="w-full px-5 py-4 flex justify-between items-center text-left hover:bg-slate-800/40"
                      >
                        <div>
                          <span className="text-xs text-blue-400">{AP_SUBJECT_CATEGORIES[sub]}</span>
                          <h3 className="text-lg font-bold text-white">{sub}</h3>
                        </div>
                        <span className="font-mono text-xs text-slate-300">{total > 0 ? `${count}/${total}` : 'Ready'}</span>
                      </button>
                      {open && (
                        <div className="px-5 pb-5 pt-2 border-t border-slate-800 space-y-4">
                          {subQs.length === 0 ? (
                            <p className="text-xs text-slate-500">Add prompts for {sub} in src/questionsData.ts.</p>
                          ) : (
                            subQs.map((item) => (
                              <div key={item.id} className="space-y-2">
                                <p className="text-sm font-semibold text-slate-200">{item.prompt}</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {item.answers
                                    .slice()
                                    .sort((a, b) => a.rarity - b.rarity)
                                    .filter((ans) => {
                                      const isUnl = !!unlocked[`${item.id}::${ans.canonical}`];
                                      if (logFilter === 'unlocked') return isUnl;
                                      if (logFilter === 'locked') return !isUnl;
                                      if (logFilter === 'rare5') return ans.rarity >= 91;
                                      return true;
                                    })
                                    .map((ans) => {
                                      const isUnl = !!unlocked[`${item.id}::${ans.canonical}`];
                                      return isUnl ? (
                                        <div key={ans.canonical} className="p-3 rounded-xl bg-slate-900 border border-amber-500/30">
                                          <div className="flex justify-between font-bold text-sm">
                                            <span>{ans.canonical}</span>
                                            <span className="text-amber-300 font-mono">{ans.rarity}</span>
                                          </div>
                                          <p className="text-xs text-slate-400 mt-1">{ans.fact}</p>
                                        </div>
                                      ) : (
                                        <div key={ans.canonical} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-500">
                                          ??? — Rarity {ans.rarity}
                                        </div>
                                      );
                                    })}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800 py-6 px-4 text-center text-xs text-slate-500">
        APillion is an unofficial student-made study game and is not affiliated with the College Board. AP® is a registered trademark of the College Board.
      </footer>
    </div>
  );
}
