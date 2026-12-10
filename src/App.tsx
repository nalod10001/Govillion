import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Play, BookOpen, Compass, Anchor, MapPin } from 'lucide-react';
import {
  INITIAL_QUESTIONS,
  AP_SUBJECT_CATEGORIES,
  APCategory,
  EraTag,
  QuestionItem,
  AnswerOption,
} from './questionData';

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
  { tier: 1, min: 1, max: 25, title: 'Harbor Lookout', port: 'Lisbon & Spain', x: 26 },
  { tier: 2, min: 26, max: 50, title: 'Atlantic Navigator', port: 'Bordeaux & France', x: 43 },
  { tier: 3, min: 51, max: 75, title: 'Continental Explorer', port: 'Hamburg & Germany', x: 61 },
  { tier: 4, min: 76, max: 90, title: 'Imperial Cartographer', port: 'Vienna & Constantinople', x: 78 },
  { tier: 5, min: 91, max: 100, title: '5-Score Grand Admiral', port: 'Terra Incognita', x: 93 },
];

function getRank(rarity: number) {
  const found = RANKS.find((t) => rarity >= t.min && rarity <= t.max) || RANKS[0];
  return { apScore: found.tier, rankTitle: found.title, port: found.port, x: found.x };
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
  const [shipProgress, setShipProgress] = useState(6);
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
    setShipProgress(6);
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
    let rankTitle = 'Shipwrecked at Harbor';
    let isNewDiscovery = false;
    let targetX = 8;

    if (matched) {
      finalRarity = Math.max(1, matched.rarity - (hintOpen ? 10 : 0));
      const r = getRank(finalRarity);
      apScore = r.apScore;
      rankTitle = r.rankTitle;
      targetX = Math.min(94, Math.max(18, 12 + finalRarity * 0.82));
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
    setShipProgress(6);
    setRevealed(res);
    setHistory((prev) => [...prev, res]);
    setTimeout(() => setShipProgress(targetX), 80);
  };

  const nextPrompt = () => {
    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((i) => i + 1);
      setTimeLeft(25);
      setInputVal('');
      setHintOpen(false);
      setRevealed(null);
      setShipProgress(6);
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
      .map((r) => (!r.matchedAnswer ? '⚓' : r.apScore >= 4 ? '🧭' : '⛵'))
      .join('');
    navigator.clipboard.writeText(`📜 APillion Voyage\nScore: ${totalScore} pts | Avg AP: ${avgAP}/5\n${grid}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const totalDiscoverable = useMemo(() => INITIAL_QUESTIONS.reduce((s, q) => s + q.answers.length, 0), []);
  const totalUnlocked = useMemo(() => Object.values(unlocked).filter(Boolean).length, [unlocked]);
  const allSubjects = useMemo(() => Object.keys(AP_SUBJECT_CATEGORIES), []);
  const q = deck[currentIndex];
  const voyageInfo = revealed?.matchedAnswer ? getRank(revealed.finalRarity) : null;

  return (
    <div className="min-h-screen parchment-bg text-[#2c1a0e] flex flex-col border-[10px] border-double border-[#5c3a1e]">
      <header className="border-b-2 border-[#7c5028]/50 bg-[#e6cb99]/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <button onClick={() => setView('home')} className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-[#6b1d14] border-2 border-[#c8963e] flex items-center justify-center text-[#f7e7c4] font-display font-bold shadow">
              <Compass className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-2xl tracking-wider text-[#3b1f0e]">APillion</span>
          </button>
          <nav className="flex items-center gap-2">
            <button
              onClick={() => setView('home')}
              className={`px-4 py-1.5 rounded-md font-display text-sm font-bold border transition ${
                view !== 'logbook'
                  ? 'bg-[#6b1d14] text-[#fbf3dc] border-[#42100a] shadow'
                  : 'bg-[#f4e4c1] text-[#4a2c16] border-[#8c5e32]'
              }`}
            >
              Voyage
            </button>
            <button
              onClick={() => setView('logbook')}
              className={`px-4 py-1.5 rounded-md font-display text-sm font-bold border flex items-center gap-1.5 transition ${
                view === 'logbook'
                  ? 'bg-[#6b1d14] text-[#fbf3dc] border-[#42100a] shadow'
                  : 'bg-[#f4e4c1] text-[#4a2c16] border-[#8c5e32]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Atlas ({totalUnlocked}/{totalDiscoverable})</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        {view === 'home' && (
          <div className="space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2 border-y-2 border-double border-[#7c5028]/60 py-6">
              <p className="font-display text-xs uppercase tracking-[0.25em] text-[#7a2318] font-bold">
                Cartography of the 38 AP Courses
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#2b1608]">
                Chart Your AP Voyage
              </h1>
              <p className="text-lg italic text-[#4e311a]">
                Board your answer aboard the scholar’s galleon. Common answers dock in Spain; obscure deep cuts sail to Germany and beyond.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-lg bg-[#f7ebd2]/90 border-2 border-[#7c5028] p-6 shadow-md flex flex-col justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#3a1e0d]">Grand Expedition (All Subjects)</h2>
                  <p className="text-base text-[#5a3920] mt-1">7 prompts across the entire AP world map.</p>
                </div>
                <button
                  onClick={() => startGame('normal')}
                  className="mt-5 w-full py-2.5 rounded bg-[#6b1d14] hover:bg-[#52140d] text-[#fbf3dc] font-display font-bold tracking-wide shadow"
                >
                  Set Sail
                </button>
              </div>

              <div className="rounded-lg bg-[#f7ebd2]/90 border-2 border-[#9e6b24] p-6 shadow-md flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center">
                    <h2 className="font-display text-xl font-bold text-[#3a1e0d]">Daily Dispatch</h2>
                    <span className="text-xs font-display font-bold px-2 py-0.5 rounded bg-[#d9b679] text-[#3a1e0d]">
                      Streak: {daily.streak}d
                    </span>
                  </div>
                  <p className="text-base text-[#5a3920] mt-1">Same 7 charted prompts for every scholar today.</p>
                </div>
                <button
                  onClick={() => startGame('daily')}
                  className="mt-5 w-full py-2.5 rounded bg-[#8c5819] hover:bg-[#704410] text-[#fbf3dc] font-display font-bold tracking-wide shadow"
                >
                  Board Daily Ship
                </button>
              </div>

              <div className="rounded-lg bg-[#f7ebd2]/90 border-2 border-[#7c5028] p-6 shadow-md space-y-3">
                <h2 className="font-display text-xl font-bold text-[#3a1e0d]">Course Expedition</h2>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value as APCategory | 'ALL');
                      setSelectedSubject('ALL');
                    }}
                    className="bg-[#efe0be] border border-[#7c5028] rounded px-3 py-2 text-sm text-[#2c1a0e]"
                  >
                    <option value="ALL">All Disciplines</option>
                    <option value="STEM">STEM</option>
                    <option value="History & Social Sciences">History & Social Sciences</option>
                    <option value="English & Languages">English & Languages</option>
                    <option value="Arts">Arts</option>
                  </select>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="bg-[#efe0be] border border-[#7c5028] rounded px-3 py-2 text-sm text-[#2c1a0e]"
                  >
                    <option value="ALL">Any AP Course</option>
                    {Array.from(new Set(INITIAL_QUESTIONS.map((item) => item.subject))).map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => startGame('subject')}
                  className="w-full py-2.5 rounded bg-[#3b2514] hover:bg-[#29190d] text-[#fbf3dc] font-display font-bold text-sm"
                >
                  Chart Course
                </button>
              </div>

              <div className="rounded-lg bg-[#f7ebd2]/90 border-2 border-[#7c5028] p-6 shadow-md space-y-3">
                <h2 className="font-display text-xl font-bold text-[#3a1e0d]">Chronological Era</h2>
                <select
                  value={selectedEra}
                  onChange={(e) => setSelectedEra(e.target.value as EraTag)}
                  className="w-full bg-[#efe0be] border border-[#7c5028] rounded px-3 py-2 text-sm text-[#2c1a0e]"
                >
                  <option value="Pre-1750">Pre-1750</option>
                  <option value="1750–1900">1750–1900</option>
                  <option value="1900–Present">1900–Present</option>
                  <option value="Founding 1955 APs">1955 Founding APs</option>
                </select>
                <button
                  onClick={() => startGame('era')}
                  className="w-full py-2.5 rounded bg-[#3b2514] hover:bg-[#29190d] text-[#fbf3dc] font-display font-bold text-sm"
                >
                  Sail Through Time
                </button>
              </div>
            </div>
          </div>
        )}

                {view === 'playing' && q && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="flex justify-between items-center bg-[#f7ebd2]/90 border-2 border-[#7c5028] rounded-lg px-5 py-2.5 font-display text-sm font-bold">
              <span>Dispatch {currentIndex + 1} of {deck.length}</span>
              <span className="text-[#7a2318]">Hourglass: {timeLeft}s</span>
            </div>

            <div className="rounded-lg bg-[#e8d2a6] border-2 border-[#6e4621] p-4 shadow-inner">
              <div className="flex justify-between text-[11px] font-display font-bold text-[#4e311a] mb-1">
                <span>⚓ America (Start)</span>
                <span>🇪🇸 Spain (Common)</span>
                <span>🇩🇪 Germany (Rare)</span>
                <span>🧭 Terra Incognita (90+)</span>
              </div>
              <div className="relative h-14 rounded bg-[#d5b884]/70 border border-[#8c5e32] overflow-hidden flex items-center">
                <div className="absolute inset-x-4 border-b-2 border-dashed border-[#6b1d14]/45" />
                {[6, 28, 60, 92].map((pos, idx) => (
                  <span
                    key={idx}
                    style={{ left: `${pos}%` }}
                    className="absolute -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#6b1d14] border border-[#fbf3dc]"
                  />
                ))}
                <div
                  style={{ left: `${shipProgress}%`, transition: 'left 1.4s cubic-bezier(0.22, 1, 0.36, 1)' }}
                  className="absolute -translate-x-1/2 flex flex-col items-center z-10"
                >
                  <span className="text-2xl ship-bob select-none">⛵</span>
                  {revealed?.matchedAnswer && (
                    <span className="px-1.5 py-0.2 rounded bg-[#3b1f0e] text-[#fbf3dc] text-[10px] font-display whitespace-nowrap shadow">
                      {revealed.matchedAnswer.canonical}
                    </span>
                  )}
                </div>
              </div>
              {revealed && (
                <p className="text-center text-xs font-display font-bold text-[#6b1d14] mt-2">
                  {voyageInfo
                    ? `Your galleon reached ${voyageInfo.port}! (Rarity ${revealed.finalRarity} • AP ${revealed.apScore}/5)`
                    : 'Your ship ran aground in harbor! (0 Rarity Points)'}
                </p>
              )}
            </div>

            <div className="rounded-lg bg-[#f7ebd2]/95 border-2 border-[#7c5028] p-6 shadow-md space-y-5">
              <div className="flex flex-wrap gap-2 text-xs font-display font-bold">
                <span className="px-3 py-1 rounded bg-[#6b1d14] text-[#fbf3dc]">{q.subject}</span>
                <span className="px-3 py-1 rounded bg-[#dfC492] text-[#3b1f0e] border border-[#8c5e32]">{q.era}</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#2b1608]">{q.prompt}</h2>

              {!revealed ? (
                <div className="space-y-3">
                  <form onSubmit={(e) => { e.preventDefault(); submitAnswer(false); }} className="flex gap-2">
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputVal}
                      onChange={(e) => setInputVal(e.target.value)}
                      placeholder="Inscribe your answer to launch the ship..."
                      className="flex-1 bg-[#fbf5e6] border-2 border-[#7c5028] rounded px-4 py-2.5 text-lg text-[#2c1a0e] focus:outline-none"
                    />
                    <button type="submit" className="px-6 py-2.5 rounded bg-[#6b1d14] hover:bg-[#4e130c] text-[#fbf3dc] font-display font-bold">
                      Launch
                    </button>
                  </form>
                  {!hintOpen ? (
                    <button onClick={() => setHintOpen(true)} className="text-sm italic text-[#6b1d14] hover:underline">
                      Consult Navigator’s Clue (-10 Rarity)
                    </button>
                  ) : (
                    <p className="text-sm bg-[#ebd5a7] border border-[#8c5e32] p-3 rounded italic">Clue: {q.hint}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {revealed.matchedAnswer ? (
                    <div className="p-4 rounded bg-[#e5d5ad] border-2 border-[#5c3a1e] space-y-1">
                      <div className="flex justify-between font-display font-bold text-lg text-[#3b1f0e]">
                        <span>{revealed.matchedAnswer.canonical}</span>
                        <span className="text-[#6b1d14]">+{revealed.finalRarity} Rarity</span>
                      </div>
                      <p className="text-xs font-display font-bold uppercase text-[#7a2318]">{revealed.rankTitle}</p>
                      <p className="text-base text-[#2c1a0e]">{revealed.matchedAnswer.fact}</p>
                    </div>
                  ) : (
                    <div className="p-4 rounded bg-[#e8c6b8] border-2 border-[#7a2318] text-[#5c160d] font-bold">
                      {revealed.userAnswer ? `"${revealed.userAnswer}" was not found on our charts.` : 'The hourglass ran out!'}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    {[...q.answers].sort((a, b) => a.rarity - b.rarity).filter((_, i) => i === 0 || i === 2 || i === 5 || i === 7).map((ans) => (
                      <div key={ans.canonical} className="flex justify-between px-3 py-1.5 rounded bg-[#efe0be] border border-[#9c723e] text-sm">
                        <span>{ans.canonical}</span>
                        <span className="font-display font-bold text-[#6b1d14]">{ans.rarity}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={nextPrompt} className="w-full py-3 rounded bg-[#3b2514] hover:bg-[#26170c] text-[#fbf3dc] font-display font-bold">
                    {currentIndex + 1 < deck.length ? 'Next Leg of Voyage' : 'Open Captain’s Log'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {view === 'summary' && (
          <div className="max-w-2xl mx-auto rounded-lg bg-[#f7ebd2]/95 border-2 border-[#7c5028] p-6 shadow-lg space-y-6">
            <h2 className="font-display text-3xl font-bold text-center text-[#2b1608]">Captain’s Voyage Report</h2>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="p-4 rounded bg-[#ebd5a7] border border-[#8c5e32]">
                <p className="font-display text-xs uppercase">Total Rarity</p>
                <p className="font-display text-3xl font-bold text-[#6b1d14]">{totalScore}</p>
              </div>
              <div className="p-4 rounded bg-[#ebd5a7] border border-[#8c5e32]">
                <p className="font-display text-xs uppercase">Avg AP Rating</p>
                <p className="font-display text-3xl font-bold text-[#3b2514]">{avgAP} / 5</p>
              </div>
            </div>
            <div className="space-y-2">
              {history.map((item, i) => (
                <div key={i} className="flex justify-between px-4 py-2 rounded bg-[#efe0be] border border-[#9c723e] text-sm">
                  <span className="font-bold">{item.matchedAnswer ? item.matchedAnswer.canonical : 'Lost at Sea'}</span>
                  <span className="font-display font-bold text-[#6b1d14]">AP {item.apScore} (+{item.finalRarity})</span>
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={copyShare} className="flex-1 py-3 rounded bg-[#6b1d14] text-[#fbf3dc] font-display font-bold">
                {copied ? 'Copied Dispatch!' : 'Share Voyage'}
              </button>
              <button onClick={() => startGame(mode)} className="flex-1 py-3 rounded bg-[#3b2514] text-[#fbf3dc] font-display font-bold">
                Sail Again
              </button>
            </div>
          </div>
        )}

        {view === 'logbook' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center border-b-2 border-[#7c5028] pb-3">
              <h1 className="font-display text-3xl font-bold text-[#2b1608]">The Scholar’s Atlas</h1>
              <span className="font-display font-bold text-[#6b1d14]">{totalUnlocked}/{totalDiscoverable} Charted</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search AP course..."
                className="flex-1 bg-[#fbf5e6] border border-[#7c5028] rounded px-4 py-2 text-sm"
              />
              {(['all', 'unlocked', 'locked', 'rare5'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setLogFilter(f)}
                  className={`px-3 py-1.5 rounded font-display text-xs font-bold uppercase border ${
                    logFilter === f ? 'bg-[#6b1d14] text-[#fbf3dc] border-[#42100a]' : 'bg-[#efe0be] text-[#3b1f0e] border-[#8c5e32]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="space-y-3">
              {allSubjects.filter((sub) => sub.toLowerCase().includes(logSearch.toLowerCase())).map((sub) => {
                const subQs = INITIAL_QUESTIONS.filter((item) => item.subject === sub);
                const total = subQs.reduce((a, item) => a + item.answers.length, 0);
                const count = subQs.reduce((a, item) => a + item.answers.filter((ans) => !!unlocked[`${item.id}::${ans.canonical}`]).length, 0);

                                                                                                    
                                 const open = expandedSub === sub;
                  return (
                    <div key={sub} className="rounded-lg bg-[#f7ebd2]/90 border border-[#7c5028] overflow-hidden">
                      <button
                        onClick={() => setExpandedSub(open ? null : sub)}
                        className="w-full px-5 py-3.5 flex justify-between items-center text-left hover:bg-[#ebd5a7]/70"
                      >
                        <div>
                          <p className="font-display text-[11px] uppercase text-[#7a2318]">{AP_SUBJECT_CATEGORIES[sub]}</p>
                          <h3 className="font-display font-bold text-[#2b1608]">{sub}</h3>
                        </div>
                        <span className="font-display text-xs font-bold text-[#5a3920]">
                          {total > 0 ? `${count}/${total}` : 'Uncharted'}
                        </span>
                      </button>
                      {open && (
                        <div className="px-5 pb-5 pt-2 border-t border-[#7c5028]/40 space-y-4">
                          {subQs.length === 0 ? (
                            <p className="text-sm italic text-[#5a3920]">Add prompts for {sub} in src/questionData.ts.</p>
                          ) : (
                            subQs.map((item) => (
                              <div key={item.id} className="space-y-2">
                                <p className="font-bold text-[#3b1f0e]">{item.prompt}</p>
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
                                        <div key={ans.canonical} className="p-3 rounded bg-[#efe0be] border border-[#7c5028]">
                                          <div className="flex justify-between font-display font-bold text-sm text-[#2b1608]">
                                            <span>{ans.canonical}</span>
                                            <span className="text-[#6b1d14]">{ans.rarity}</span>
                                          </div>
                                          <p className="text-xs text-[#4e311a] mt-1">{ans.fact}</p>
                                        </div>
                                      ) : (
                                        <div key={ans.canonical} className="p-3 rounded bg-[#e5cfa3]/60 border border-[#9c723e]/60 text-xs italic text-[#6e4c2e]">
                                          Uncharted Territory — Rarity {ans.rarity}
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

      <footer className="border-t-2 border-[#7c5028]/50 py-5 px-4 text-center text-xs text-[#4e311a]">
        APillion is an unofficial student-made study game and is not affiliated with the College Board. AP® is a registered trademark of the College Board.
      </footer>
    </div>
  );
}
                                                                                     
