import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  INITIAL_QUESTIONS,
  AP_SUBJECT_CATEGORIES,
  REGION_AP_CATALOGS,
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
  { tier: 5, min: 81, max: 100, title: '5-Score Grand Admiral', port: 'Home Harbor' },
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

// 7-leg full-circle world voyage loop starting & ending at America (x=110, y=110)
const CIRCUIT_WAYPOINTS = [
  { x: 110, y: 112, label: '⚓ America' },
  { x: 245, y: 52, label: '🇪🇸 Spain' },
  { x: 395, y: 40, label: '🇫🇷 France' },
  { x: 545, y: 52, label: '🇩🇪 Germany' },
  { x: 685, y: 105, label: '🏛️ Constantinople' },
  { x: 530, y: 158, label: '🧭 Cape Horn' },
  { x: 310, y: 156, label: '🏝️ Pacific Isles' },
  { x: 110, y: 112, label: '⚓ Home Port' },
];

function getCircuitPoint(progress: number) {
  const clamped = Math.max(0, Math.min(7, progress));
  const idx = Math.min(6, Math.floor(clamped));
  const frac = clamped - idx;
  const p0 = CIRCUIT_WAYPOINTS[idx];
  const p1 = CIRCUIT_WAYPOINTS[idx + 1];
  const x = p0.x + (p1.x - p0.x) * frac;
  const y = p0.y + (p1.y - p0.y) * frac;
  return { leftPct: (x / 800) * 100, topPct: (y / 195) * 100 };
}

function PirateGalleonSVG() {
  return (
    <svg width="86" height="80" viewBox="0 0 180 165" fill="none" xmlns="http://w3.org">
      {/* Cyan Ocean Waves */}
      <ellipse cx="90" cy="146" rx="76" ry="12" fill="#29c5e8" />
      <path d="M16 142 Q38 130 60 142 T104 142 T148 142 T170 140 L166 152 L16 152 Z" fill="#18a6cc" />
      {/* Wooden Hull */}
      <path d="M36 108 L142 108 L156 96 L140 132 C110 138, 65 138, 42 132 L32 108 Z" fill="#7a4b24" stroke="#3d220d" strokeWidth="2.5" />
      <rect x="34" y="103" width="112" height="7" rx="3" fill="#9c6334" stroke="#3d220d" strokeWidth="2" />
      {[54, 72, 90, 108, 126].map((cx) => (
        <circle key={cx} cx={cx} cy="120" r="4" fill="#2b1708" />
      ))}
      {/* Masts */}
      <line x1="56" y1="30" x2="56" y2="104" stroke="#5c3618" strokeWidth="3.5" />
      <line x1="94" y1="16" x2="94" y2="104" stroke="#5c3618" strokeWidth="4" />
      <line x1="128" y1="34" x2="128" y2="104" stroke="#5c3618" strokeWidth="3" />
      {/* White Pennants */}
      <path d="M56 30 Q42 26 30 31 Q42 35 56 34 Z" fill="#f7f4eb" stroke="#8a7f6d" strokeWidth="1.2" />
      <path d="M94 16 Q76 11 60 17 Q76 22 94 21 Z" fill="#f7f4eb" stroke="#8a7f6d" strokeWidth="1.2" />
      <path d="M128 34 Q142 30 154 35 Q142 39 128 38 Z" fill="#f7f4eb" stroke="#8a7f6d" strokeWidth="1.2" />
      {/* White Sails */}
      <path d="M40 46 Q56 50 72 46 L70 72 Q56 76 42 72 Z" fill="#f5f1e6" stroke="#8a7f6d" strokeWidth="1.5" />
      <path d="M42 76 Q56 80 70 76 L68 98 Q56 101 44 98 Z" fill="#ebe5d5" stroke="#8a7f6d" strokeWidth="1.5" />
      <path d="M74 34 Q94 39 114 34 L111 66 Q94 71 77 66 Z" fill="#f5f1e6" stroke="#8a7f6d" strokeWidth="1.5" />
      <path d="M114 36 Q146 58 156 96 Q134 90 116 86 Z" fill="#f7f4eb" stroke="#8a7f6d" strokeWidth="1.5" />
      {/* Yellow Captain Emoji with Black Pirate Hat & Salute */}
      <circle cx="114" cy="96" r="24" fill="#f7d32d" stroke="#8a6c08" strokeWidth="2" />
      {/* Eyes & Smile */}
      <ellipse cx="107" cy="91" rx="4" ry="5.5" fill="#ffffff" stroke="#222" strokeWidth="1.2" />
      <ellipse cx="119" cy="91" rx="4" ry="5.5" fill="#ffffff" stroke="#222" strokeWidth="1.2" />
      <circle cx="108" cy="92" r="2.2" fill="#173847" />
      <circle cx="120" cy="92" r="2.2" fill="#173847" />
      <path d="M104 103 Q114 112 124 103" stroke="#5c4204" strokeWidth="2" strokeLinecap="round" fill="none" />
      {/* Black Pirate Bicorne Hat */}
      <path d="M84 82 Q114 58 144 82 Q128 88 114 85 Q98 88 84 82 Z" fill="#2b2b2b" stroke="#111" strokeWidth="2" />
      <path d="M92 78 Q114 52 136 78 Z" fill="#3a3a3a" />
      {/* Saluting Hand */}
      <path d="M124 85 L140 80 L142 86 L125 90 Z" fill="#f7d32d" stroke="#8a6c08" strokeWidth="1.5" />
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
  const [selectedRegion, setSelectedRegion] = useState<string>('john-adams-in');
  const [apCount, setApCount] = useState<number>(4);
  const [myAPClasses, setMyAPClasses] = useState<string[]>([
    'AP Seminar',
    'AP Microeconomics',
    'AP United States Government & Politics',
    'AP Biology',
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
  const [voyageLeg, setVoyageLeg] = useState<number>(0);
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

  const animateLegProgress = (fromLeg: number, toLeg: number) => {
    const duration = 1250;
    const startTime = performance.now();
    const step = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - elapsed, 3);
      setVoyageLeg(fromLeg + (toLeg - fromLeg) * ease);
      if (elapsed < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const handleRegionChange = (regionKey: string) => {
    setSelectedRegion(regionKey);
    const catalog = REGION_AP_CATALOGS[regionKey]?.courses || Object.keys(AP_SUBJECT_CATEGORIES);
    setMyAPClasses((prev) =>
      prev.map((cls, idx) => (catalog.includes(cls) ? cls : catalog[idx % catalog.length]))
    );
  };

  const handleCountChange = (count: number) => {
    const clamped = Math.max(1, Math.min(10, count));
    setApCount(clamped);
    const available = REGION_AP_CATALOGS[selectedRegion]?.courses || Object.keys(AP_SUBJECT_CATEGORIES);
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
    setVoyageLeg(0);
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
    let rankTitle = 'Reef Wreck';
    let crashed = true;
    const startLeg = currentIndex;
    let endLeg = currentIndex + 0.45; // Crashes partway between current waypoint and next circle!

    if (matched) {
      const raw = matched.rarity - (hintOpen ? 10 : 0);
      finalRarity = Math.max(10, Math.round(raw / 10) * 10);
      const r = getRank(finalRarity);
      apScore = r.apScore;
      rankTitle = r.rankTitle;

      if (finalRarity <= 10) {
        crashed = true;
        endLeg = currentIndex + 0.55; // Stops short of the next waypoint circle and crashes
      } else {
        crashed = false;
        endLeg = currentIndex + 1; // Reaches the next waypoint circle cleanly!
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
    setRevealed(res);
    setHistory((prev) => [...prev, res]);
    animateLegProgress(startLeg, endLeg);
  };

  const nextPrompt = () => {
    if (currentIndex + 1 < deck.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setVoyageLeg(nextIdx); // Ship stays docked at the next circle ready for the next leg!
      setTimeLeft(25);
      setInputVal('');
      setHintOpen(false);
      setRevealed(null);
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
  const regionSubjects = useMemo(
    () => REGION_AP_CATALOGS[selectedRegion]?.courses || allSubjects,
    [selectedRegion, allSubjects]
  );
  const q = deck[currentIndex];
  const shipPos = getCircuitPoint(voyageLeg);
  const activeDest = CIRCUIT_WAYPOINTS[Math.min(7, currentIndex + 1)];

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
                Full-Circle AP Cartography
              </p>
              <h1 style={{ marginTop: '0.35rem' }}>Chart Your AP Voyage</h1>
              <p style={{ maxWidth: '640px', margin: '0.6rem auto 0', color: '#b4d6e4' }}>
                Sail from port to port across 7 prompts until you come full circle back to home harbor. Answers worth 20+ points reach the next port; 10-point answers hit the reef!
              </p>
            </div>

            <div className="card-grid">
              <div className="nautical-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <h2>Grand Expedition</h2>
                  <p style={{ marginTop: '0.5rem', color: '#9ec4d4' }}>
                    Select your school or region (including John Adams High School, South Bend IN), set your AP count, and pick your exact classes.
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
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, padding: '0.2rem 0.6rem', background: '#183d4f', color: '#7cd0ec', borderRadius: '999px' }}>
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
                      <option value="AP Capstone">AP Capstone (Seminar & Research)</option>
                      <option value="STEM">STEM</option>
                      <option value="History & Social Sciences">History & Social Sciences</option>
                      <option value="English & Languages">English & Languages</option>
                      <option value="Arts">Arts</option>
                    </select>
                    <select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)} style={{ width: '100%' }}>
                      <option value="ALL">Any AP Course (All 40)</option>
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
          <div className="nautical-card" style={{ maxWidth: '700px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '1.65rem', marginBottom: '0.4rem' }}>Grand Expedition Roster</h2>
            <p style={{ color: '#9ec4d4', marginBottom: '1.25rem' }}>
              Select your school or region to load its AP catalog, set how many AP classes you take, and choose your exact courses.
            </p>

            <div style={{ marginBottom: '1.1rem' }}>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem', color: '#7cd0ec' }}>
                School / Region AP Catalog:
              </label>
              <select
                value={selectedRegion}
                onChange={(e) => handleRegionChange(e.target.value)}
                style={{ width: '100%' }}
              >
                {Object.entries(REGION_AP_CATALOGS).map(([key, info]) => (
                  <option key={key} value={key}>{info.label}</option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem', color: '#7cd0ec' }}>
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
                  <span style={{ fontWeight: 600, minWidth: '85px', color: '#9ec4d4' }}>Class #{idx + 1}:</span>
                  <select
                    value={myAPClasses[idx] || regionSubjects[0]}
                    onChange={(e) => {
                      const updated = [...myAPClasses];
                      updated[idx] = e.target.value;
                      setMyAPClasses(updated);
                    }}
                    style={{ flex: 1 }}
                  >
                    {regionSubjects.map((sub) => (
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
                Leg {currentIndex + 1} of {deck.length} • Heading to {activeDest.label}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <HourglassSVG secondsLeft={timeLeft} />
                <span className="font-display" style={{ fontWeight: 700, color: timeLeft <= 5 ? '#f87171' : '#e6f4fa' }}>
                  {timeLeft}s
                </span>
              </div>
            </div>

            <div className="nautical-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
              <div
                style={{
                  position: 'relative',
                  height: '195px',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  border: '1px solid #356c87',
                  background: 'radial-gradient(circle at 22% 55%, #1d4a5e 0%, #102a38 55%, #091821 100%)',
                }}
              >
                <svg viewBox="0 0 800 195" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                  {/* Compass Rose Watermark */}
                  <g opacity="0.2" stroke="#8fd4ec" strokeWidth="1">
                    <circle cx="400" cy="98" r="64" fill="none" />
                    <circle cx="400" cy="98" r="46" fill="none" />
                    <line x1="0" y1="98" x2="800" y2="98" />
                    <line x1="400" y1="0" x2="400" y2="195" />
                  </g>

                  {/* Completed Legs (Solid Glowing Cyan) & Upcoming Legs (Dashed) */}
                  {CIRCUIT_WAYPOINTS.slice(0, 7).map((wp, idx) => {
                    const nextWp = CIRCUIT_WAYPOINTS[idx + 1];
                    const isCompleted = idx < currentIndex || (idx === currentIndex && revealed && !revealed.crashed);
                    const isCurrent = idx === currentIndex;
                    return (
                      <line
                        key={idx}
                        x1={wp.x}
                        y1={wp.y}
                        x2={nextWp.x}
                        y2={nextWp.y}
                        stroke={isCompleted ? '#38bdf8' : isCurrent ? '#7cd0ec' : 'rgba(143, 198, 219, 0.28)'}
                        strokeWidth={isCompleted || isCurrent ? 3.5 : 2}
                        strokeDasharray={isCompleted ? undefined : '6 6'}
                      />
                    );
                  })}

                  {/* Port Waypoint Circles */}
                  {CIRCUIT_WAYPOINTS.slice(0, 7).map((wp, idx) => {
                    const isVisited = idx <= currentIndex;
                    const isNext = idx === currentIndex + 1;
                    return (
                      <g key={idx}>
                        <circle
                          cx={wp.x}
                          cy={wp.y}
                          r={isNext ? 7 : 5.5}
                          fill={isVisited ? '#38bdf8' : isNext ? '#facc15' : '#163749'}
                          stroke="#091821"
                          strokeWidth="2"
                        />
                        <text
                          x={wp.x}
                          y={wp.y > 130 ? wp.y + 18 : wp.y - 12}
                          textAnchor="middle"
                          fill={isVisited || isNext ? '#e6f4fa' : '#8ab4c7'}
                          fontSize="11"
                          fontWeight="700"
                        >
                          {wp.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* Custom Pirate Captain Galleon Mascot */}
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
                  <PirateGalleonSVG />
                  {revealed && (
                    <div
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        background: revealed.crashed ? '#991b1b' : '#0b1922',
                        color: '#f0f8fc',
                        border: '1px solid #63c5e6',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        whiteSpace: 'nowrap',
                        marginTop: '-6px',
                      }}
                    >
                      {revealed.crashed ? '💥 Reef Crash!' : `${revealed.matchedAnswer?.canonical} (+${revealed.finalRarity})`}
                    </div>
                  )}
                </div>
              </div>

              {revealed && (
                <p style={{ textAlign: 'center', fontSize: '0.92rem', fontWeight: 600, marginTop: '0.65rem', color: revealed.crashed ? '#fca5a5' : '#7cd0ec' }}>
                  {revealed.matchedAnswer
                    ? revealed.crashed
                      ? `Common 10-pt answer! Your ship hit the reef before ${activeDest.label} (+10 pts • AP 1/5).`
                      : currentIndex === 6
                      ? `Full-circle voyage complete! You returned to America’s Home Harbor (+${revealed.finalRarity} pts • AP ${revealed.apScore}/5)!`
                      : `Smooth sailing! Your galleon docked at ${activeDest.label} (+${revealed.finalRarity} pts • AP ${revealed.apScore}/5).`
                    : `Shipwrecked before ${activeDest.label}! No matching chart found (0 pts).`}
                </p>
              )}
            </div>

            <div className="nautical-card">
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <span style={{ background: '#183d4f', color: '#7cd0ec', border: '1px solid #356c87', padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 600 }}>
                  {q.subject}
                </span>
                <span style={{ background: '#143040', color: '#b4d6e4', padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 600 }}>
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
                      placeholder="Type an answer to sail to the next port..."
                      style={{ flex: 1 }}
                    />
                    <button type="submit" className="primary-btn">Sail</button>
                  </form>
                  <div style={{ marginTop: '0.75rem' }}>
                    {!hintOpen ? (
                      <button onClick={() => setHintOpen(true)} className="secondary-btn">
                        Consult Navigator’s Clue (-10 pts)
                      </button>
                    ) : (
                      <p style={{ background: '#143040', border: '1px solid #356c87', padding: '0.6rem 0.85rem', borderRadius: '8px', color: '#bce0ee', fontSize: '0.92rem' }}>
                        Clue: {q.hint}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  {revealed.matchedAnswer ? (
                    <div style={{ background: '#143848', border: '1px solid #63c5e6', borderRadius: '10px', padding: '1rem', marginBottom: '1rem' }}>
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
                    <div style={{ background: '#451a1a', border: '1px solid #f87171', borderRadius: '10px', padding: '1rem', marginBottom: '1rem', color: '#fecaca', fontWeight: 600 }}>
                      {revealed.userAnswer ? `"${revealed.userAnswer}" was not found on our charts.` : 'The hourglass ran out!'}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
                                        {[...q.answers].sort((a, b) => a.rarity - b.rarity).filter((_, i) => i === 0 || i === 2 || i === 4 || i === 6).map((ans) => (
                      <div key={ans.canonical} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.45rem 0.75rem', background: '#0a1821', border: '1px solid #2b5c73', borderRadius: '8px', fontSize: '0.88rem' }}>
                        <span>{ans.canonical}</span>
                        <strong style={{ color: '#7cd0ec' }}>{ans.rarity}</strong>
                      </div>
                    ))}
                  </div>

                  <button onClick={nextPrompt} className="primary-btn" style={{ width: '100%' }}>
                    {currentIndex + 1 < deck.length ? `Continue to ${CIRCUIT_WAYPOINTS[currentIndex + 1].label}` : 'Open Captain’s Log'}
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
              <div style={{ background: '#0a1821', border: '1px solid #2b5c73', borderRadius: '12px', padding: '1rem' }}>
                <p style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8fd4ec' }}>Total Rarity</p>
                <p className="font-display" style={{ fontSize: '2.2rem', fontWeight: 800, color: '#63c5e6' }}>{totalScore}</p>
              </div>
              <div style={{ background: '#0a1821', border: '1px solid #2b5c73', borderRadius: '12px', padding: '1rem' }}>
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
                    style={{ background: '#0a1821', border: '1px solid #2b5c73', borderRadius: '10px', overflow: 'hidden' }}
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
                      <div style={{ padding: '0.85rem 1rem', borderTop: '1px solid #224a5e', background: '#071219' }}>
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
                                    background: isPicked ? '#183d4f' : '#0d222e',
                                    border: isPicked ? '1px solid #63c5e6' : '1px solid #224a5e',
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #2b5c73', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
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
                        <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid #224a5e' }}>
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
                                      <div key={ans.canonical} style={{ padding: '0.75rem', background: '#0a1821', border: '1px solid #3da4c7', borderRadius: '8px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                                          <span style={{ color: '#e6f4fa' }}>{ans.canonical}</span>
                                          <span style={{ color: '#7cd0ec' }}>{ans.rarity}</span>
                                        </div>
                                        <p style={{ fontSize: '0.82rem', color: '#9ec4d4', marginTop: '0.25rem' }}>{ans.fact}</p>
                                      </div>
                                    ) : (
                                      <div key={ans.canonical} style={{ padding: '0.75rem', background: '#08131b', border: '1px solid #1d3f52', borderRadius: '8px', color: '#6b93a6', fontSize: '0.88rem' }}>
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
      <div
        style={{
          position: 'fixed',
          bottom: '14px',
          right: '16px',
          background: '#0d222e',
          border: '1px solid #356c87',
          color: '#7cd0ec',
          padding: '6px 14px',
          borderRadius: '999px',
          fontSize: '0.8rem',
          fontWeight: 600,
          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
          zIndex: 50,
        }}
      >
        Website Idea by Scarlet
      </div>
    </div>
  );
}
