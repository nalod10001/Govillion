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

// Quadratic Bezier point along the curved sea route from (60,120) -> control (400,25) -> (740,105)
function getCurvedRoutePoint(t: number) {
  const p0 = { x: 60, y: 122 };
  const p1 = { x: 400, y: 22 };
  const p2 = { x: 740, y: 104 };
  const x = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x;
  const y = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y;
  return { leftPct: (x / 800) * 100, topPct: (y / 170) * 100 };
}

function TallShipSVG() {
  return (
    <svg width="74" height="66" viewBox="0 0 160 140" fill="none" xmlns="http://w3.org">
      <path d="M22 95 L132 92 L152 78 L134 96 L120 112 C90 116, 48 116, 28 110 L18 96 Z" fill="#183647" stroke="#8fd4ec" strokeWidth="2.5" />
      <line x1="132" y1="92" x2="156" y2="75" stroke="#8fd4ec" strokeWidth="2.5" />
      <line x1="48" y1="28" x2="48" y2="95" stroke="#8fd4ec" strokeWidth="2.5" />
      <line x1="82" y1="14" x2="82" y2="94" stroke="#8fd4ec" strokeWidth="3" />
      <line x1="112" y1="30" x2="112" y2="93" stroke="#8fd4ec" strokeWidth="2.5" />
      <path d="M48 32 Q64 43 48 56 Q36 44 48 32 Z" fill="#e6f4fa" stroke="#247291" strokeWidth="1.8" />
      <path d="M48 58 Q66 70 48 84 Q34 71 48 58 Z" fill="#cbe5f0" stroke="#247291" strokeWidth="1.8" />
      <path d="M82 18 Q104 33 82 50 Q66 34 82 18 Z" fill="#e6f4fa" stroke="#247291" strokeWidth="2" />
      <path d="M82 52 Q106 68 82 86 Q64 69 82 52 Z" fill="#cbe5f0" stroke="#247291" strokeWidth="2" />
      <path d="M112 34 Q130 46 112 60 Q100 47 112 34 Z" fill="#e6f4fa" stroke="#247291" strokeWidth="1.8" />
      <path d="M112 62 Q132 74 112 87 Q98 74 112 62 Z" fill="#cbe5f0" stroke="#247291" strokeWidth="1.8" />
      <path d="M116 36 L148 76 L116 74 Z" fill="#e6f4fa" stroke="#247291" strokeWidth="1.5" />
      <path d="M82 14 L64 18 L82 22 Z" fill="#3da4c7" />
    </svg>
  );
}

function HourglassSVG({ secondsLeft, totalSeconds = 25 }: { secondsLeft: number; totalSeconds?: number }) {
  const pct = Math.max(0, Math.min(1, secondsLeft / totalSeconds));
  const topH = 14 * pct;
  const botH = 14 * (1 - pct);
  return (
    <svg width="24" height="30" viewBox="0 0 32 40" fill="none" xmlns="http://w3.org">
      <rect x="4" y="2" width="24" height="3.5" rx="1.5" fill="#7cd0ec" />
      <rect x="4" y="34.5" width="24" height="3.5" rx="1.5" fill="#7cd0ec" />
      <path d="M7 5.5 L25 5.5 L18 20 L25 34.5 L7 34.5 L14 20 Z" fill="#0b1922" stroke="#7cd0ec" strokeWidth="2" />
      {pct > 0 && <rect x="9" y={19 - topH} width="14" height={topH} fill="#63c5e6" />}
      {pct > 0 && pct < 1 && <line x1="16" y1="20" x2="16" y2="34" stroke="#63c5e6" strokeWidth="1.5" strokeDasharray="2 2" />}
      <rect x="8" y={34 - botH} width="16" height={botH} fill="#63c5e6" />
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
  const [routeT, setRouteT] = useState(0);
  const [history, setHistory] = useState<RoundResult[]>([]);
  const [expandedReportIdx, setExpandedReportIdx] = useState<number | null>(null);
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

  const animateRouteTo = (targetT: number) => {
    const duration = 1400;
    const startTime = performance.now();
    const step = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - elapsed, 3);
      setRouteT(targetT * ease);
      if (elapsed < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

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
    setRouteT(0);
    setHistory([]);
    setExpandedReportIdx(null);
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
    let targetT = 0.14;

    if (matched) {
      const raw = matched.rarity - (hintOpen ? 10 : 0);
      finalRarity = Math.max(10, Math.round(raw / 10) * 10);
      const r = getRank(finalRarity);
      apScore = r.apScore;
      rankTitle = r.rankTitle;

      if (finalRarity <= 10) {
        crashed = true;
        targetT = 0.2;
      } else {
        crashed = false;
        targetT = Math.min(1, 0.22 + finalRarity * 0.0078);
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
    setRouteT(0);
    setRevealed(res);
    setHistory((prev) => [...prev, res]);
    animateRouteTo(targetT);
  };

  const nextPrompt = () => {
    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((i) => i + 1);
      setTimeLeft(25);
      setInputVal('');
      setHintOpen(false);
      setRevealed(null);
      setRouteT(0);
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
    const grid = history.map((r) => (r.crashed ? '💥' : r.apScore >= 4 ? '🧭' : '⛵')).join('');
    navigator.clipboard.writeText(`🧭 APillion Voyage\nScore: ${totalScore} pts | Avg AP: ${avgAP}/5\n${grid}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const totalDiscoverable = useMemo(() => INITIAL_QUESTIONS.reduce((s, q) => s + q.answers.length, 0), []);
  const totalUnlocked = useMemo(() => Object.values(unlocked).filter(Boolean).length, [unlocked]);
  const allSubjects = useMemo(() => Object.keys(AP_SUBJECT_CATEGORIES), []);
  const q = deck[currentIndex];
  const voyageInfo = revealed?.matchedAnswer ? getRank(revealed.finalRarity) : null;
  const shipPos = getCurvedRoutePoint(routeT);

  return (
    <div>
      <header>
        <div>
          <button onClick={() => setView('home')}>
            <span>🧭 APillion</span>
          </button>
          <nav style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={() => setView('home')} className={view !== 'logbook' ? 'active-nav' : ''}>
              Voyage
            </button>
            <button onClick={() => setView('logbook')} className={view === 'logbook' ? 'active-nav' : ''}>
              Atlas ({totalUnlocked}/{totalDiscoverable})
            </button>
          </nav>
        </div>
      </header>

      <main>
        {view === 'home' && (
          <div>
            <div className="hero-banner">
              <p style={{ fontSize: '0.8rem', letterSpacing: '0.22em', textTransform: 'uppercase', color: '#7cd0ec', fontWeight: 700 }}>
                Cartography of All 38 AP Courses
              </p>
              <h1 style={{ marginTop: '0.35rem' }}>Chart Your AP Voyage</h1>
              <p style={{ maxWidth: '640px', margin: '0.6rem auto 0', color: '#b4d6e4' }}>
                Launch your answer across the chart. Common 10-point answers hit the reef before Spain; deep cuts sail smoothly to Germany, Constantinople, and Terra Incognita.
              </p>
            </div>

            <div className="card-grid">
              <div className="nautical-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <h2>Grand Expedition</h2>
                  <p style={{ marginTop: '0.5rem', color: '#9ec4d4' }}>
                    Choose how many AP classes you take, pick your exact courses, and sail a custom 7-prompt voyage.
                  </p>
                </div>
                <button onClick={() => setView('expedition-setup')} className="primary-btn" style={{ width: '100%', marginTop: '1.25rem' }}>
                  Configure Grand Expedition
                </button>
              </div>

              <div className="nautical-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2>Daily Dispatch</h2>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, padding: '0.2rem 0.6rem', background: 'rgba(56, 152, 184, 0.25)', color: '#7cd0ec', borderRadius: '999px' }}>
                      Streak: {daily.streak}d
                    </span>
                  </div>
                  <p style={{ marginTop: '0.5rem', color: '#9ec4d4' }}>
                    A fresh 7-prompt voyage generated automatically every calendar day for all scholars.
                  </p>
                </div>
                <button onClick={() => startGame('daily')} className="primary-btn" style={{ width: '100%', marginTop: '1.25rem' }}>
                  Board Daily Ship
                </button>
              </div>

              <div className="nautical-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <h2>Course Expedition</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.75rem' }}>
                    <select
                      value={selectedCategory}
                      onChange={(e) => {
                        setSelectedCategory(e.target.value as APCategory | 'ALL');
                        setSelectedSubject('ALL');
                      }}
                      style={{ width: '100%' }}
                    >
                      <option value="ALL">All Disciplines</option>
                      <option value="STEM">STEM</option>
                      <option value="History & Social Sciences">History & Social Sciences</option>
                      <option value="English & Languages">English & Languages</option>
                      <option value="Arts">Arts</option>
                    </select>
                    <select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)} style={{ width: '100%' }}>
                      <option value="ALL">Any AP Course (All 38)</option>
                      {allSubjects.map((sub) => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <button onClick={() => startGame('subject')} className="secondary-btn" style={{ width: '100%', marginTop: '1rem' }}>
                  Chart Course
                </button>
              </div>

              <div className="nautical-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <h2>Chronological Era</h2>
                  <select value={selectedEra} onChange={(e) => setSelectedEra(e.target.value as EraTag)} style={{ width: '100%', marginTop: '0.75rem' }}>
                    <option value="Pre-1750">Pre-1750</option>
                    <option value="1750–1900">1750–1900</option>
                    <option value="1900–Present">1900–Present</option>
                    <option value="Founding 1955 APs">1955 Founding APs</option>
                  </select>
                </div>
                <button onClick={() => startGame('era')} className="secondary-btn" style={{ width: '100%', marginTop: '1rem' }}>
                  Sail Through Time
                </button>
              </div>
            </div>
          </div>
        )}

        {view === 'expedition-setup' && (
          <div className="nautical-card" style={{ maxWidth: '680px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '1.65rem', marginBottom: '0.4rem' }}>Grand Expedition Roster</h2>
            <p style={{ color: '#9ec4d4', marginBottom: '1.25rem' }}>
              Set how many AP classes you take (1–10), then pick each course below to build your custom 7-question voyage.
            </p>
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem', color: '#7cd0ec' }}>
                Number of AP Classes:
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
                  <span style={{ fontWeight: 600, minWidth: '85px', color: '#9ec4d4' }}>Class #{idx + 1}:</span>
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
              <button onClick={() => setView('home')} className="secondary-btn">Back</button>
              <button onClick={() => startGame('normal', myAPClasses)} className="primary-btn" style={{ flex: 1 }}>
                Set Sail With Selected Classes (7 Prompts)
              </button>
            </div>
          </div>
        )}


                {view === 'playing' && q && (
          <div style={{ maxWidth: '820px', margin: '0 auto' }}>
            <div className="nautical-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1.25rem', marginBottom: '1rem' }}>
              <span className="font-display" style={{ fontWeight: 700, color: '#8fd4ec' }}>
                Dispatch {currentIndex + 1} of {deck.length}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <HourglassSVG secondsLeft={timeLeft} />
                <span className="font-display" style={{ fontWeight: 700, color: timeLeft <= 5 ? '#f87171' : '#e6f4fa' }}>
                  {timeLeft}s
                </span>
              </div>
            </div>

            <div className="nautical-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 600, color: '#9ec4d4', marginBottom: '0.4rem' }}>
                <span>⚓ America</span>
                <span>🪨 Reef (10)</span>
                <span>🇪🇸 Spain (20)</span>
                <span>🇫🇷 France (40)</span>
                <span>🇩🇪 Germany (60+)</span>
                <span>🧭 Terra Incognita</span>
              </div>

              <div
                style={{
                  position: 'relative',
                  height: '170px',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  border: '1px solid rgba(143, 198, 219, 0.35)',
                  background: 'radial-gradient(circle at 22% 55%, #1d4a5e 0%, #102a38 55%, #091821 100%)',
                }}
              >
                <svg viewBox="0 0 800 170" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                  {/* Nautical Rhumb Lines & Compass Rose */}
                  <g opacity="0.22" stroke="#8fd4ec" strokeWidth="1">
                    <circle cx="135" cy="88" r="56" fill="none" />
                    <circle cx="135" cy="88" r="42" fill="none" />
                    <line x1="0" y1="88" x2="800" y2="88" />
                    <line x1="135" y1="0" x2="135" y2="170" />
                    <line x1="40" y1="0" x2="230" y2="170" />
                    <line x1="230" y1="0" x2="40" y2="170" />
                    <line x1="560" y1="0" x2="720" y2="170" />
                    <line x1="720" y1="0" x2="560" y2="170" />
                  </g>

                  {/* Full Planned Curved Arc */}
                  <path
                    d="M 60 122 Q 400 22 740 104"
                    fill="none"
                    stroke="rgba(143, 198, 219, 0.25)"
                    strokeWidth="2.5"
                    strokeDasharray="6 6"
                  />

                  {/* Glowing Progress Wake Path */}
                  <path
                    d="M 60 122 Q 400 22 740 104"
                    fill="none"
                    stroke={revealed?.crashed ? '#f87171' : '#63c5e6'}
                    strokeWidth="3.5"
                    pathLength="100"
                    strokeDasharray="100"
                    strokeDashoffset={100 - routeT * 100}
                  />

                  {/* Port Waypoint Dots along the Curve */}
                  {[0, 0.2, 0.38, 0.54, 0.72, 1].map((pt, idx) => {
                    const p = getCurvedRoutePoint(pt);
                    return (
                      <circle
                        key={idx}
                        cx={(p.leftPct / 100) * 800}
                        cy={(p.topPct / 100) * 170}
                        r={idx === 1 ? 6 : 4.5}
                        fill={idx === 1 ? '#f87171' : '#3da4c7'}
                        stroke="#091821"
                        strokeWidth="2"
                      />
                    );
                  })}
                </svg>

                {/* Animated Ship Following Curved Bezier Coordinates */}
                <div
                  className={revealed ? (revealed.crashed ? 'ship-sink' : 'ship-float') : 'ship-float'}
                  style={{
                    position: 'absolute',
                    left: `${shipPos.leftPct}%`,
                    top: `${shipPos.topPct}%`,
                    textAlign: 'center',
                    zIndex: 10,
                    pointerEvents: 'none',
                  }}
                >
                  <TallShipSVG />
                  {revealed && (
                    <div
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        background: revealed.crashed ? 'rgba(153, 27, 27, 0.92)' : 'rgba(11, 25, 34, 0.92)',
                        color: '#f0f8fc',
                        border: '1px solid rgba(143, 198, 219, 0.45)',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        whiteSpace: 'nowrap',
                        marginTop: '-6px',
                      }}
                    >
                      {revealed.crashed ? '💥 Reef Crash!' : revealed.matchedAnswer?.canonical}
                    </div>
                  )}
                </div>
              </div>

              {revealed && (
                <p style={{ textAlign: 'center', fontSize: '0.92rem', fontWeight: 600, marginTop: '0.65rem', color: revealed.crashed ? '#fca5a5' : '#7cd0ec' }}>
                  {revealed.matchedAnswer
                    ? revealed.crashed
                      ? `Common answer! Your ship hit the reef before Spain (+${revealed.finalRarity} pts • AP 1/5).`
                      : `Smooth sailing! Your galleon docked at ${voyageInfo?.port} (+${revealed.finalRarity} pts • AP ${revealed.apScore}/5).`
                    : 'Shipwrecked at harbor! No matching chart found (0 pts).'}
                </p>
              )}
            </div>

            <div className="nautical-card">
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <span style={{ background: 'rgba(56, 152, 184, 0.25)', color: '#7cd0ec', border: '1px solid rgba(124, 208, 236, 0.35)', padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 600 }}>
                  {q.subject}
                </span>
                <span style={{ background: 'rgba(24, 54, 71, 0.8)', color: '#b4d6e4', padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 600 }}>
                  {q.era}
                </span>
              </div>

              <h2 style={{ fontSize: '1.45rem', marginBottom: '1.1rem' }}>{q.prompt}</h2>

              {!revealed ? (
                <div>
                  <form onSubmit={(e) => { e.preventDefault(); submitAnswer(false); }} style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputVal}
                      onChange={(e) => setInputVal(e.target.value)}
                      placeholder="Type an answer to launch your ship..."
                      style={{ flex: 1 }}
                    />
                    <button type="submit" className="primary-btn">Launch</button>
                  </form>
                  <div style={{ marginTop: '0.75rem' }}>
                    {!hintOpen ? (
                      <button onClick={() => setHintOpen(true)} className="secondary-btn">
                        Consult Navigator’s Clue (-10 pts)
                      </button>
                    ) : (
                      <p style={{ background: 'rgba(24, 54, 71, 0.65)', border: '1px solid rgba(143, 198, 219, 0.3)', padding: '0.6rem 0.85rem', borderRadius: '8px', color: '#bce0ee', fontSize: '0.92rem' }}>
                        Clue: {q.hint}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  {revealed.matchedAnswer ? (
                    <div style={{ background: 'rgba(20, 56, 72, 0.8)', border: '1px solid #63c5e6', borderRadius: '10px', padding: '1rem', marginBottom: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '1.2rem', color: '#f0f8fc' }}>
                          {revealed.matchedAnswer.canonical}
                          {revealed.autoCorrected && (
                            <span style={{ fontSize: '0.78rem', marginLeft: '0.5rem', color: '#7cd0ec' }}>
                              (Auto-corrected from "{revealed.userAnswer}")
                            </span>
                          )}
                        </strong>
                        <strong style={{ color: '#7cd0ec', fontSize: '1.15rem' }}>+{revealed.finalRarity} pts</strong>
                      </div>
                      <p style={{ fontSize: '0.82rem', fontWeight: 700, color: '#63c5e6', margin: '0.2rem 0' }}>{revealed.rankTitle}</p>
                      <p style={{ color: '#cbe5f0', fontSize: '0.95rem' }}>{revealed.matchedAnswer.fact}</p>
                    </div>
                  ) : (
                    <div style={{ background: 'rgba(127, 29, 29, 0.45)', border: '1px solid #f87171', borderRadius: '10px', padding: '1rem', marginBottom: '1rem', color: '#fecaca', fontWeight: 600 }}>
                      {revealed.userAnswer ? `"${revealed.userAnswer}" was not found on our charts.` : 'The hourglass ran out!'}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
                                        {[...q.answers].sort((a, b) => a.rarity - b.rarity).filter((_, i) => i === 0 || i === 2 || i === 4 || i === 6).map((ans) => (
                      <div key={ans.canonical} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.45rem 0.75rem', background: 'rgba(10, 24, 33, 0.75)', border: '1px solid rgba(143, 198, 219, 0.22)', borderRadius: '8px', fontSize: '0.88rem' }}>
                        <span>{ans.canonical}</span>
                        <strong style={{ color: '#7cd0ec' }}>{ans.rarity}</strong>
                      </div>
                    ))}
                  </div>

                  <button onClick={nextPrompt} className="primary-btn" style={{ width: '100%' }}>
                    {currentIndex + 1 < deck.length ? 'Next Leg of Voyage' : 'Open Captain’s Log'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}


                {view === 'summary' && (
          <div className="nautical-card" style={{ maxWidth: '720px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '1.9rem', textAlign: 'center', marginBottom: '0.35rem' }}>
              Captain’s Voyage Report
            </h2>
            <p style={{ textAlign: 'center', color: '#9ec4d4', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
              Click any prompt below to inspect all charted answers and rarity scores.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', textAlign: 'center', marginBottom: '1.5rem' }}>
              <div style={{ background: 'rgba(10, 24, 33, 0.8)', border: '1px solid rgba(143, 198, 219, 0.25)', borderRadius: '12px', padding: '1rem' }}>
                <p style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8fd4ec' }}>Total Rarity</p>
                <p className="font-display" style={{ fontSize: '2.2rem', fontWeight: 800, color: '#63c5e6' }}>{totalScore}</p>
              </div>
              <div style={{ background: 'rgba(10, 24, 33, 0.8)', border: '1px solid rgba(143, 198, 219, 0.25)', borderRadius: '12px', padding: '1rem' }}>
                <p style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8fd4ec' }}>Avg AP Rating</p>
                <p className="font-display" style={{ fontSize: '2.2rem', fontWeight: 800, color: '#e6f4fa' }}>{avgAP} / 5</p>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '0.65rem', marginBottom: '1.5rem' }}>
              {history.map((item, i) => {
                const isOpen = expandedReportIdx === i;
                return (
                  <div
                    key={i}
                    style={{ background: 'rgba(10, 24, 33, 0.85)', border: '1px solid rgba(143, 198, 219, 0.25)', borderRadius: '10px', overflow: 'hidden' }}
                  >
                    <button
                      onClick={() => setExpandedReportIdx(isOpen ? null : i)}
                      style={{
                        width: '100%',
                        padding: '0.85rem 1rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#e6f4fa',
                        textAlign: 'left',
                      }}
                    >
                      <div>
                        <span style={{ fontWeight: 700, fontSize: '1rem' }}>
                          {item.matchedAnswer ? item.matchedAnswer.canonical : 'Lost at Sea'}
                        </span>
                        <span style={{ display: 'block', fontSize: '0.8rem', color: '#8ab4c7' }}>
                          {item.question.subject} • {isOpen ? 'Hide answers ▲' : 'Click to view all answers ▼'}
                        </span>
                      </div>
                      <strong style={{ color: item.crashed ? '#f87171' : '#7cd0ec', fontSize: '0.95rem' }}>
                        {item.crashed ? '💥' : '⛵'} AP {item.apScore} (+{item.finalRarity})
                      </strong>
                    </button>

                    {isOpen && (
                      <div style={{ padding: '0.85rem 1rem', borderTop: '1px solid rgba(143, 198, 219, 0.18)', background: 'rgba(7, 17, 24, 0.9)' }}>
                        <p style={{ fontSize: '0.85rem', color: '#b4d6e4', marginBottom: '0.65rem' }}>
                          <strong>Prompt:</strong> {item.question.prompt}
                        </p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.45rem' }}>
                          {item.question.answers
                            .slice()
                            .sort((a, b) => a.rarity - b.rarity)
                            .map((ans) => {
                              const isPicked = item.matchedAnswer?.canonical === ans.canonical;
                              return (
                                <div
                                  key={ans.canonical}
                                  style={{
                                    padding: '0.55rem 0.75rem',
                                    borderRadius: '8px',
                                    background: isPicked ? 'rgba(56, 152, 184, 0.25)' : 'rgba(15, 36, 48, 0.75)',
                                    border: isPicked ? '1px solid #63c5e6' : '1px solid rgba(143, 198, 219, 0.16)',
                                  }}
                                >
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.88rem' }}>
                                    <span style={{ color: isPicked ? '#7cd0ec' : '#e6f4fa' }}>{ans.canonical}</span>
                                    <span style={{ color: '#63c5e6' }}>{ans.rarity}</span>
                                  </div>
                                  <p style={{ fontSize: '0.78rem', color: '#9ec4d4', marginTop: '0.2rem' }}>{ans.fact}</p>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={copyShare} className="primary-btn" style={{ flex: 1 }}>
                {copied ? 'Copied Dispatch!' : 'Share Voyage'}
              </button>
              <button
                onClick={() => (mode === 'normal' ? setView('expedition-setup') : startGame(mode))}
                className="secondary-btn"
                style={{ flex: 1 }}
              >
                Sail Again
              </button>
            </div>
          </div>
        )}

        {view === 'logbook' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(143, 198, 219, 0.25)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
              <h1 style={{ fontSize: '2rem' }}>The Scholar’s Atlas</h1>
              <strong style={{ color: '#7cd0ec' }}>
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
                    <div key={sub} className="nautical-card" style={{ padding: 0, overflow: 'hidden' }}>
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
                          color: '#e6f4fa',
                        }}
                      >
                        <div>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#7cd0ec', textTransform: 'uppercase' }}>
                            {AP_SUBJECT_CATEGORIES[sub]}
                          </span>
                          <h3 style={{ fontSize: '1.1rem' }}>{sub}</h3>
                        </div>
                        <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#9ec4d4' }}>
                          {count}/{total}
                        </span>
                      </button>

                      {open && (
                        <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid rgba(143, 198, 219, 0.2)' }}>
                          {subQs.map((item) => (
                            <div key={item.id} style={{ marginBottom: '1rem' }}>
                              <p style={{ fontWeight: 600, marginBottom: '0.5rem', color: '#cbe5f0' }}>{item.prompt}</p>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.5rem' }}>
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
                                      <div key={ans.canonical} style={{ padding: '0.75rem', background: 'rgba(10, 24, 33, 0.85)', border: '1px solid #3da4c7', borderRadius: '8px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                                          <span style={{ color: '#e6f4fa' }}>{ans.canonical}</span>
                                          <span style={{ color: '#7cd0ec' }}>{ans.rarity}</span>
                                        </div>
                                        <p style={{ fontSize: '0.82rem', color: '#9ec4d4', marginTop: '0.25rem' }}>{ans.fact}</p>
                                      </div>
                                    ) : (
                                      <div key={ans.canonical} style={{ padding: '0.75rem', background: 'rgba(8, 19, 27, 0.6)', border: '1px solid rgba(143, 198, 219, 0.15)', borderRadius: '8px', color: '#6b93a6', fontSize: '0.88rem' }}>
                                        Uncharted Territory — Rarity {ans.rarity}
                                      </div>
                                    );
                                  })}
                              </div>
                            </div>
                          ))}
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

                                
                                

