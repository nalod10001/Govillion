import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  INITIAL_QUESTIONS,
  AP_SUBJECT_CATEGORIES,
  APCategory,
  EraTag,
  QuestionItem,
  AnswerOption,
} from './questionData';

type GameMode = 'normal' | 'daily' | 'subject' | 'era';
type ViewState = 'home' | 'expedition-setup' | 'playing' | 'summary' | 'logbook';

interface RoundResult {
  question: QuestionItem;
  userAnswer: string;
  matchedAnswer: AnswerOption | null;
  autoCorrected: boolean;
  finalRarity: number;
  apScore: number;
  rankTitle: string;
  crashed: boolean;
}

const RANKS = [
  { tier: 1, min: 1, max: 20, title: 'Harbor Lookout', port: 'Spain' },
  { tier: 2, min: 21, max: 40, title: 'Atlantic Navigator', port: 'France' },
  { tier: 3, min: 41, max: 60, title: 'Continental Explorer', port: 'Germany' },
  { tier: 4, min: 61, max: 80, title: 'Imperial Cartographer', port: 'Constantinople' },
  { tier: 5, min: 81, max: 100, title: '5-Score Grand Admiral', port: 'Terra Incognita' },
];

function getRank(rarity: number) {
  const found = RANKS.find((t) => rarity >= t.min && rarity <= t.max) || RANKS[0];
  return { apScore: found.tier, rankTitle: found.title, port: found.port };
}

function normalize(str: string) {
  return str.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

function TallShipSVG() {
  return (
    <svg width="86" height="76" viewBox="0 0 160 140" fill="none" xmlns="http://w3.org">
      {/* Hull & Bowsprit */}
      <path d="M22 95 L132 92 L152 78 L134 96 L120 112 C90 116, 48 116, 28 110 L18 96 Z" fill="#3b2210" stroke="#1f1006" strokeWidth="2.5" />
      <path d="M26 101 L126 99" stroke="#d4b075" strokeWidth="1.5" strokeDasharray="4 3" />
      <line x1="132" y1="92" x2="156" y2="75" stroke="#1f1006" strokeWidth="2.5" />
      {/* 3 Masts */}
      <line x1="48" y1="28" x2="48" y2="95" stroke="#1f1006" strokeWidth="2.5" />
      <line x1="82" y1="14" x2="82" y2="94" stroke="#1f1006" strokeWidth="3" />
      <line x1="112" y1="30" x2="112" y2="93" stroke="#1f1006" strokeWidth="2.5" />
      {/* Rigging lines */}
      <line x1="22" y1="95" x2="48" y2="28" stroke="#4a2c16" strokeWidth="1" />
      <line x1="48" y1="28" x2="82" y2="14" stroke="#4a2c16" strokeWidth="1" />
      <line x1="82" y1="14" x2="112" y2="30" stroke="#4a2c16" strokeWidth="1" />
      <line x1="112" y1="30" x2="154" y2="76" stroke="#4a2c16" strokeWidth="1" />
      {/* Mizzen Sails */}
      <path d="M48 32 Q64 43 48 56 Q36 44 48 32 Z" fill="#fcf6e6" stroke="#2b180a" strokeWidth="1.8" />
      <path d="M48 58 Q66 70 48 84 Q34 71 48 58 Z" fill="#f3e3c2" stroke="#2b180a" strokeWidth="1.8" />
      {/* Main Sails */}
      <path d="M82 18 Q104 33 82 50 Q66 34 82 18 Z" fill="#fcf6e6" stroke="#2b180a" strokeWidth="2" />
      <path d="M82 52 Q106 68 82 86 Q64 69 82 52 Z" fill="#f3e3c2" stroke="#2b180a" strokeWidth="2" />
      {/* Fore Sails & Jib */}
      <path d="M112 34 Q130 46 112 60 Q100 47 112 34 Z" fill="#fcf6e6" stroke="#2b180a" strokeWidth="1.8" />
      <path d="M112 62 Q132 74 112 87 Q98 74 112 62 Z" fill="#f3e3c2" stroke="#2b180a" strokeWidth="1.8" />
      <path d="M116 36 L148 76 L116 74 Z" fill="#fcf6e6" stroke="#2b180a" strokeWidth="1.5" />
      {/* Crimson Pennant */}
      <path d="M82 14 L64 18 L82 22 Z" fill="#6b1d14" />
      {/* Ink Waves */}
      <path d="M12 118 Q32 113 52 118 T92 118 T136 118" stroke="#2b4c5e" strokeWidth="2" fill="none" />
    </svg>
  );
}

function HourglassSVG({ secondsLeft, totalSeconds = 25 }: { secondsLeft: number; totalSeconds?: number }) {
  const pct = Math.max(0, Math.min(1, secondsLeft / totalSeconds));
  const topHeight = 14 * pct;
  const bottomHeight = 14 * (1 - pct);
  return (
    <svg width="26" height="32" viewBox="0 0 32 40" fill="none" xmlns="http://w3.org">
      <rect x="4" y="2" width="24" height="3.5" rx="1.5" fill="#5c3a1e" />
      <rect x="4" y="34.5" width="24" height="3.5" rx="1.5" fill="#5c3a1e" />
      <path d="M7 5.5 L25 5.5 L18 20 L25 34.5 L7 34.5 L14 20 Z" fill="#fffdf7" stroke="#5c3a1e" strokeWidth="2" />
      {pct > 0 && (
        <rect x="9" y={19 - topHeight} width="14" height={topHeight} fill="#c88a32" />
      )}
      {pct > 0 && pct < 1 && (
        <line x1="16" y1="20" x2="16" y2="34" stroke="#c88a32" strokeWidth="1.5" strokeDasharray="2 2" />
      )}
      <rect x="8" y={34 - bottomHeight} width="16" height={bottomHeight} fill="#c88a32" />
    </svg>
  );
}



export default function App() {
  const [view, setView] = useState<ViewState>('home');
  const [mode, setMode] = useState<GameMode>('normal');
  const [apCount, setApCount] = useState<number>(3);
  const [myAPClasses, setMyAPClasses] = useState<string[]>([
    'AP United States History',
    'AP Biology',
    'AP Calculus AB',
  ]);
  const [selectedCategory, setSelectedCategory] = useState<APCategory | 'ALL'>('ALL');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [selectedEra, setSelectedEra] = useState<EraTag>('Pre-1750');
  const [deck, setDeck] = useState<QuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);
  const [inputVal, setInputVal] = useState('');
  const [hintOpen, setHintOpen] = useState(false);
  const [revealed, setRevealed] = useState<RoundResult | null>(null);
  const [shipX, setShipX] = useState(8);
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

  const handleCountChange = (count: number) => {
    const clamped = Math.max(1, Math.min(10, count));
    setApCount(clamped);
    const available = Object.keys(AP_SUBJECT_CATEGORIES);
    setMyAPClasses((prev) => {
      const next = [...prev];
      while (next.length < clamped) {
        const unused = available.find((s) => !next.includes(s)) || available[0];
        next.push(unused);
      }
      return next.slice(0, clamped);
    });
  };

  const buildSevenQuestionDeck = (pool: QuestionItem[], seeded: boolean) => {
    let working = [...pool];
    if (working.length === 0) working = [...INITIAL_QUESTIONS];

    if (seeded) {
      const todayKey = new Date().toLocaleDateString('en-CA');
      let seed = todayKey.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 17);
      working.sort(() => {
        seed = (seed * 16807) % 2147483647;
        return (seed % 3) - 1;
      });
    } else {
      working.sort(() => Math.random() - 0.5);
    }

    const result: QuestionItem[] = [];
    const usedIds = new Set<string>();
    for (const q of working) {
      if (!usedIds.has(q.id)) {
        result.push(q);
        usedIds.add(q.id);
      }
      if (result.length === 7) break;
    }
    if (result.length < 7) {
      const extras = [...INITIAL_QUESTIONS].sort(() => Math.random() - 0.5);
      for (const q of extras) {
        if (!usedIds.has(q.id)) {
          result.push(q);
          usedIds.add(q.id);
        }
        if (result.length === 7) break;
      }
    }
    return result.slice(0, 7);
  };

  const startGame = (chosen: GameMode, customSubjects?: string[]) => {
    setMode(chosen);
    let pool = [...INITIAL_QUESTIONS];

    if (customSubjects && customSubjects.length > 0) {
      pool = pool.filter((q) => customSubjects.includes(q.subject));
    } else if (chosen === 'subject') {
      if (selectedSubject !== 'ALL') pool = pool.filter((q) => q.subject === selectedSubject);
      else if (selectedCategory !== 'ALL')
        pool = pool.filter((q) => AP_SUBJECT_CATEGORIES[q.subject] === selectedCategory);
    } else if (chosen === 'era') {
      pool = pool.filter((q) => q.era === selectedEra);
    }

    const seven = buildSevenQuestionDeck(pool, chosen === 'daily');
    setDeck(seven);
    setCurrentIndex(0);
    setTimeLeft(25);
    setInputVal('');
    setHintOpen(false);
    setRevealed(null);
    setShipX(8);
    setHistory([]);
    setView('playing');
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const submitAnswer = (timedOut = false) => {
    if (revealed) return;
    const q = deck[currentIndex];
    if (!q) return;
    const cleaned = timedOut ? '' : normalize(inputVal);

    let matched: AnswerOption | null = null;
    let autoCorrected = false;

    if (cleaned) {
      for (const ans of q.answers) {
        const candidates = [ans.canonical, ...(ans.aliases || [])].map(normalize);
        if (candidates.includes(cleaned)) {
          matched = ans;
          break;
        }
      }
      if (!matched && cleaned.length >= 4) {
        for (const ans of q.answers) {
          const candidates = [ans.canonical, ...(ans.aliases || [])].map(normalize);
          const maxEdits = cleaned.length >= 7 ? 2 : 1;
          if (candidates.some((c) => editDistance(cleaned, c) <= maxEdits)) {
            matched = ans;
            autoCorrected = true;
            break;
          }
        }
      }
    }

    let finalRarity = 0;
    let apScore = 0;
    let rankTitle = 'Shipwrecked at Reef';
    let crashed = true;
    let targetX = 24;

    if (matched) {
      const raw = matched.rarity - (hintOpen ? 10 : 0);
      finalRarity = Math.max(10, Math.round(raw / 10) * 10);
      const r = getRank(finalRarity);
      apScore = r.apScore;
      rankTitle = r.rankTitle;

      if (finalRarity <= 10) {
        crashed = true;
        targetX = 28;
      } else {
        crashed = false;
        targetX = Math.min(92, 22 + finalRarity * 0.7);
      }

      const key = `${q.id}::${matched.canonical}`;
      if (!unlocked[key]) {
        setUnlocked((prev) => ({ ...prev, [key]: true }));
      }
    }

    const res: RoundResult = {
      question: q,
      userAnswer: timedOut ? '' : inputVal.trim(),
      matchedAnswer: matched,
      autoCorrected,
      finalRarity,
      apScore,
      rankTitle,
      crashed,
    };
    setShipX(8);
    setRevealed(res);
    setHistory((prev) => [...prev, res]);
    setTimeout(() => setShipX(targetX), 70);
  };

  const nextPrompt = () => {
    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((i) => i + 1);
      setTimeLeft(25);
      setInputVal('');
      setHintOpen(false);
      setRevealed(null);
      setShipX(8);
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      if (mode === 'daily') {
        const today = new Date().toLocaleDateString('en-CA');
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
      .map((r) => (r.crashed ? '💥' : r.apScore >= 4 ? '🧭' : '⛵'))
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
    <div>
      <header>
        <div>
          <button onClick={() => setView('home')}>
            <span>🧭 APillion</span>
          </button>
          <nav>
            <button
              onClick={() => setView('home')}
              className={view !== 'logbook' ? 'active-nav' : ''}
            >
              Voyage
            </button>
            <button
              onClick={() => setView('logbook')}
              className={view === 'logbook' ? 'active-nav' : ''}
            >
              Atlas ({totalUnlocked}/{totalDiscoverable})
            </button>
          </nav>
        </div>
      </header>

      <main>
        {view === 'home' && (
          <div>
            <div className="hero-banner">
              <p style={{ fontSize: '0.85rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#7a2318', fontWeight: 700 }}>
                Cartography of the 38 AP Courses
              </p>
              <h1>Chart Your AP Voyage</h1>
              <p style={{ maxWidth: '640px', margin: '0.5rem auto 0', fontStyle: 'italic', color: '#4e311a' }}>
                Launch your answer aboard our scholar’s galleon. Common 10-point answers hit the reef before Spain; rare deep cuts sail to Germany and beyond.
              </p>
            </div>

            <div className="card-grid">
              <div className="parchment-card">
                <h2>Grand Expedition</h2>
                <p style={{ marginTop: '0.5rem', color: '#5a3920' }}>
                  Select how many AP classes you take, choose your exact courses, and sail a custom 7-question voyage.
                </p>
                <button
                  onClick={() => setView('expedition-setup')}
                  className="primary-btn"
                  style={{ width: '100%', marginTop: '1.25rem' }}
                >
                  Configure Grand Expedition
                </button>
              </div>

              <div className="parchment-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2>Daily Dispatch</h2>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, padding: '0.2rem 0.5rem', background: '#dfc088', borderRadius: '4px' }}>
                    Streak: {daily.streak}d
                  </span>
                </div>
                <p style={{ marginTop: '0.5rem', color: '#5a3920' }}>
                  A new 7-question voyage generated automatically every day for all scholars.
                </p>
                <button
                  onClick={() => startGame('daily')}
                  className="primary-btn"
                  style={{ width: '100%', marginTop: '1.25rem', background: '#8c5819' }}
                >
                  Board Daily Ship
                </button>
              </div>

              <div className="parchment-card">
                <h2>Course Expedition</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.75rem' }}>
                  <select
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value as APCategory | 'ALL');
                      setSelectedSubject('ALL');
                    }}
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
                  >
                    <option value="ALL">Any AP Course</option>
                    {Array.from(new Set(INITIAL_QUESTIONS.map((item) => item.subject))).map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => startGame('subject')}
                  className="primary-btn"
                  style={{ width: '100%', marginTop: '1rem', background: '#3b2514' }}
                >
                  Chart Course
                </button>
              </div>

              <div className="parchment-card">
                <h2>Chronological Era</h2>
                <select
                  value={selectedEra}
                  onChange={(e) => setSelectedEra(e.target.value as EraTag)}
                  style={{ width: '100%', marginTop: '0.75rem' }}
                >
                  <option value="Pre-1750">Pre-1750</option>
                  <option value="1750–1900">1750–1900</option>
                  <option value="1900–Present">1900–Present</option>
                  <option value="Founding 1955 APs">1955 Founding APs</option>
                </select>
                <button
                  onClick={() => startGame('era')}
                  className="primary-btn"
                  style={{ width: '100%', marginTop: '1rem', background: '#3b2514' }}
                >
                  Sail Through Time
                </button>
              </div>
            </div>
          </div>
        )}

        {view === 'expedition-setup' && (
          <div className="parchment-card" style={{ maxWidth: '680px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Grand Expedition Roster</h2>
            <p style={{ color: '#5a3920', marginBottom: '1.25rem' }}>
              Set how many AP courses you are taking, then pick each class below to customize your 7-prompt voyage.
            </p>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.35rem' }}>
                How many AP classes do you have? (1–10)
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={apCount}
                onChange={(e) => handleCountChange(Number(e.target.value))}
                style={{ width: '110px', fontWeight: 700 }}
              />
            </div>

            <div style={{ display: 'grid', gap: '0.65rem', marginBottom: '1.5rem' }}>
              {Array.from({ length: apCount }).map((_, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ fontWeight: 700, minWidth: '85px' }}>Class #{idx + 1}:</span>
                  <select
                    value={myAPClasses[idx] || allSubjects[0]}
                    onChange={(e) => {
                      const updated = [...myAPClasses];
                      updated[idx] = e.target.value;
                      setMyAPClasses(updated);
                    }}
                    style={{ flex: 1 }}
                  >
                    {allSubjects.map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={() => setView('home')} className="secondary-btn">
                Back
              </button>
              <button
                onClick={() => startGame('normal', myAPClasses)}
                className="primary-btn"
                style={{ flex: 1 }}
              >
                Set Sail With Selected Classes (7 Prompts)
              </button>
            </div>
          </div>
        )}


                     <div className="parchment-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1.25rem', marginBottom: '1rem' }}>
           <span className="font-display" style={{ fontWeight: 700 }}>
             Dispatch {currentIndex + 1} of {deck.length}
           </span>
           <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
             <HourglassSVG secondsLeft={timeLeft} />
             <span className="font-display" style={{ fontWeight: 700, color: timeLeft <= 5 ? '#9e1b10' : '#4e311a' }}>
               {timeLeft}s
             </span>
           </div>
         </div>
 

            <div className="parchment-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, color: '#4e311a' }}>
                <span>⚓ America</span>
                <span>🪨 Reef (10)</span>
                <span>🇪🇸 Spain (20)</span>
                <span>🇫🇷 France (40)</span>
                <span>🇩🇪 Germany (60+)</span>
                <span>🧭 Terra Incognita</span>
              </div>

                        <div
             className="voyage-sea"
             style={{
               position: 'relative',
               height: '148px',
               background: 'linear-gradient(180deg, #ead7b0 0%, #c8d8d2 40%, #92b5bf 100%)',
               border: '2px solid #6e4520',
               borderRadius: '8px',
               overflow: 'hidden',
               margin: '0.75rem 0',
             }}
           >

                <div style={{ position: 'absolute', left: '10%', right: '6%', top: '62%', borderBottom: '2px dashed rgba(59, 31, 14, 0.45)' }} />
                {[8, 28, 36, 50, 64, 92].map((pos, idx) => (
                  <span
                    key={idx}
                    style={{
                      position: 'absolute',
                      left: `${pos}%`,
                      top: '62%',
                      transform: 'translate(-50%, -50%)',
                      width: idx === 1 ? '14px' : '10px',
                      height: idx === 1 ? '14px' : '10px',
                      borderRadius: '50%',
                      background: idx === 1 ? '#5c3a1e' : '#6b1d14',
                      border: '2px solid #fcf6e6',
                    }}
                  />
                ))}

                <div
                  className={revealed ? (revealed.crashed ? 'ship-crashed' : 'ship-sailing') : 'ship-sailing'}
                  style={{
                    position: 'absolute',
                    left: `${shipX}%`,
                    top: '18%',
                    transition: 'left 1.45s cubic-bezier(0.22, 1, 0.36, 1)',
                    textAlign: 'center',
                    zIndex: 10,
                  }}
                >
                  <TallShipSVG />
                  {revealed && (
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, background: '#3b1f0e', color: '#fcf6e6', padding: '1px 6px', borderRadius: '4px', whiteSpace: 'nowrap' }}>
                      {revealed.crashed ? '💥 Reef Crash!' : revealed.matchedAnswer?.canonical}
                    </div>
                  )}
                </div>
              </div>

              {revealed && (
                <p className="font-display" style={{ textAlign: 'center', fontSize: '0.9rem', fontWeight: 700, color: revealed.crashed ? '#7a2318' : '#2b5434' }}>
                  {revealed.matchedAnswer
                    ? revealed.crashed
                      ? `Common answer! Your ship hit the reef before Spain (+${revealed.finalRarity} pts • AP 1/5).`
                      : `Smooth sailing! Your galleon docked at ${voyageInfo?.port} (+${revealed.finalRarity} pts • AP ${revealed.apScore}/5).`
                    : 'Shipwrecked at harbor! No matching chart found (0 pts).'}
                </p>
              )}
            </div>

            <div className="parchment-card">
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <span style={{ background: '#6b1d14', color: '#fcf6e6', padding: '0.2rem 0.65rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 700 }}>
                  {q.subject}
                </span>
                <span style={{ background: '#dfc492', color: '#3b1f0e', padding: '0.2rem 0.65rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 700 }}>
                  {q.era}
                </span>
              </div>

              <h2 style={{ fontSize: '1.5rem', marginBottom: '1.1rem' }}>{q.prompt}</h2>

              {!revealed ? (
                <div>
                  <form onSubmit={(e) => { e.preventDefault(); submitAnswer(false); }} style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputVal}
                      onChange={(e) => setInputVal(e.target.value)}
                      placeholder="Inscribe your answer to launch the ship..."
                      style={{ flex: 1 }}
                    />
                    <button type="submit" className="primary-btn">
                      Launch
                    </button>
                  </form>
                  <div style={{ marginTop: '0.75rem' }}>
                    {!hintOpen ? (
                      <button onClick={() => setHintOpen(true)} className="secondary-btn">
                        Consult Navigator’s Clue (-10 pts)
                      </button>
                    ) : (
                      <p style={{ background: '#ebd5a7', border: '1px solid #8c5e32', padding: '0.6rem 0.85rem', borderRadius: '6px', fontStyle: 'italic' }}>
                        Clue: {q.hint}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  {revealed.matchedAnswer ? (
                    <div style={{ background: '#e5d5ad', border: '2px solid #5c3a1e', borderRadius: '8px', padding: '1rem', marginBottom: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '1.25rem' }}>
                          {revealed.matchedAnswer.canonical}
                          {revealed.autoCorrected && (
                            <span style={{ fontSize: '0.78rem', marginLeft: '0.5rem', color: '#7a2318' }}>
                              (Auto-corrected from "{revealed.userAnswer}")
                            </span>
                          )}
                        </strong>
                        <strong style={{ color: '#6b1d14', fontSize: '1.15rem' }}>+{revealed.finalRarity} pts</strong>
                      </div>
                      <p style={{ fontSize: '0.85rem', fontWeight: 700, color: '#7a2318', margin: '0.2rem 0' }}>{revealed.rankTitle}</p>
                      <p>{revealed.matchedAnswer.fact}</p>
                    </div>
                  ) : (
                    <div style={{ background: '#e8c6b8', border: '2px solid #7a2318', borderRadius: '8px', padding: '1rem', marginBottom: '1rem', color: '#5c160d', fontWeight: 700 }}>
                      {revealed.userAnswer ? `"${revealed.userAnswer}" was not found on our charts.` : 'The hourglass ran out!'}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
                    {[...q.answers].sort((a, b) => a.rarity - b.rarity).filter((_, i) => i === 0 || i === 2 || i === 4 || i === 6).map((ans) => (
                      <div key={ans.canonical} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.45rem 0.75rem', background: '#efe0be', border: '1px solid #9c723e', borderRadius: '6px', fontSize: '0.9rem' }}>
                        <span>{ans.canonical}</span>
                        <strong style={{ color: '#6b1d14' }}>{ans.rarity}</strong>
                      </div>
                    ))}
                  </div>

                                  <button onClick={nextPrompt} className="primary-btn" style={{ width: '100%', background: '#3b2514' }}>
                    {currentIndex + 1 < deck.length ? 'Next Leg of Voyage' : 'Open Captain’s Log'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}



                {view === 'summary' && (
          <div className="parchment-card" style={{ maxWidth: '680px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '2rem', textAlign: 'center', marginBottom: '1.25rem' }}>
              Captain’s Voyage Report
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', textAlign: 'center', marginBottom: '1.5rem' }}>
              <div style={{ background: '#ebd5a7', border: '1.5px solid #8c5e32', borderRadius: '8px', padding: '1rem' }}>
                <p className="font-display" style={{ fontSize: '0.8rem', textTransform: 'uppercase' }}>Total Rarity</p>
                <p className="font-display" style={{ fontSize: '2.25rem', fontWeight: 900, color: '#6b1d14' }}>{totalScore}</p>
              </div>
              <div style={{ background: '#ebd5a7', border: '1.5px solid #8c5e32', borderRadius: '8px', padding: '1rem' }}>
                <p className="font-display" style={{ fontSize: '0.8rem', textTransform: 'uppercase' }}>Avg AP Rating</p>
                <p className="font-display" style={{ fontSize: '2.25rem', fontWeight: 900, color: '#3b2514' }}>{avgAP} / 5</p>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '1.5rem' }}>
              {history.map((item, i) => (
                <div
                  key={i}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 1rem', background: '#efe0be', border: '1px solid #9c723e', borderRadius: '6px' }}
                >
                  <div>
                    <span style={{ fontWeight: 700 }}>
                      {item.matchedAnswer ? item.matchedAnswer.canonical : 'Lost at Sea'}
                    </span>
                    <span style={{ display: 'block', fontSize: '0.8rem', color: '#5a3920' }}>
                      {item.question.subject}
                    </span>
                  </div>
                  <strong className="font-display" style={{ color: item.crashed ? '#7a2318' : '#2b5434' }}>
                    {item.crashed ? '💥' : '⛵'} AP {item.apScore} (+{item.finalRarity})
                  </strong>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={copyShare} className="primary-btn" style={{ flex: 1 }}>
                {copied ? 'Copied Dispatch!' : 'Share Voyage'}
              </button>
              <button
                onClick={() => (mode === 'normal' ? setView('expedition-setup') : startGame(mode))}
                className="primary-btn"
                style={{ flex: 1, background: '#3b2514' }}
              >
                Sail Again
              </button>
            </div>
          </div>
        )}

        {view === 'logbook' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #7c5028', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
              <h1 style={{ fontSize: '2.1rem' }}>The Scholar’s Atlas</h1>
              <strong className="font-display" style={{ color: '#6b1d14' }}>
                {totalUnlocked}/{totalDiscoverable} Charted
              </strong>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search AP course..."
                style={{ flex: 1, minWidth: '220px' }}
              />
              {(['all', 'unlocked', 'locked', 'rare5'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setLogFilter(f)}
                  className={logFilter === f ? 'primary-btn' : 'secondary-btn'}
                  style={{ textTransform: 'uppercase', fontSize: '0.8rem' }}
                >
                  {f}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {allSubjects
                .filter((sub) => sub.toLowerCase().includes(logSearch.toLowerCase()))
                .map((sub) => {
                  const subQs = INITIAL_QUESTIONS.filter((item) => item.subject === sub);
                  const total = subQs.reduce((a, item) => a + item.answers.length, 0);
                  const count = subQs.reduce(
                    (a, item) =>
                      a + item.answers.filter((ans) => !!unlocked[`${item.id}::${ans.canonical}`]).length,
                    0
                  );
                  const open = expandedSub === sub;
                  return (
                    <div key={sub} className="parchment-card" style={{ padding: 0, overflow: 'hidden' }}>
                      <button
                        onClick={() => setExpandedSub(open ? null : sub)}
                        style={{
                          width: '100%',
                          padding: '1rem 1.25rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <div>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#7a2318', textTransform: 'uppercase' }}>
                            {AP_SUBJECT_CATEGORIES[sub]}
                          </span>
                          <h3 style={{ fontSize: '1.15rem', color: '#2b1608' }}>{sub}</h3>
                        </div>
                        <span style={{ fontWeight: 700, fontSize: '0.85rem', color: '#4e311a' }}>
                          {total > 0 ? `${count}/${total}` : 'Uncharted'}
                        </span>
                      </button>

                      {open && (
                        <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid rgba(124, 80, 40, 0.45)' }}>
                          {subQs.length === 0 ? (
                            <p style={{ fontStyle: 'italic', color: '#5a3920' }}>
                              Add prompts for {sub} in src/questionData.ts.
                            </p>
                          ) : (
                            subQs.map((item) => (
                              <div key={item.id} style={{ marginBottom: '1rem' }}>
                                <p style={{ fontWeight: 700, marginBottom: '0.5rem' }}>{item.prompt}</p>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.5rem' }}>
                                  {item.answers
                                    .slice()
                                    .sort((a, b) => a.rarity - b.rarity)
                                    .filter((ans) => {
                                      const isUnl = !!unlocked[`${item.id}::${ans.canonical}`];
                                      if (logFilter === 'unlocked') return isUnl;
                                      if (logFilter === 'locked') return !isUnl;
                                      if (logFilter === 'rare5') return ans.rarity >= 81;
                                      return true;
                                    })
                                    .map((ans) => {
                                      const isUnl = !!unlocked[`${item.id}::${ans.canonical}`];
                                      return isUnl ? (
                                        <div key={ans.canonical} style={{ padding: '0.75rem', background: '#efe0be', border: '1px solid #7c5028', borderRadius: '6px' }}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                                            <span>{ans.canonical}</span>
                                            <span style={{ color: '#6b1d14' }}>{ans.rarity}</span>
                                          </div>
                                          <p style={{ fontSize: '0.85rem', color: '#3b1f0e', marginTop: '0.25rem' }}>{ans.fact}</p>
                                        </div>
                                      ) : (
                                        <div key={ans.canonical} style={{ padding: '0.75rem', background: '#e3cfa2', border: '1px solid #9c723e', borderRadius: '6px', fontStyle: 'italic', color: '#5a3920', fontSize: '0.9rem' }}>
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

      <footer>
        APillion is an unofficial student-made study game and is not affiliated with the College Board. AP® is a registered trademark of the College Board.
      </footer>
    </div>
  );
}
