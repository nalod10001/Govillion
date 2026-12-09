import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  BookOpen,
  Clock,
  Lightbulb,
  Play,
  Share2,
  Sparkles,
  Trophy,
  Search,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Flame,
  GraduationCap,
  Layers,
  Calendar,
  Filter,
} from 'lucide-react';
import {
  INITIAL_QUESTIONS,
  subjectRanks,
  AP_SUBJECT_CATEGORIES,
  QuestionPrompt,
  ValidAnswer,
  APCategory,
  EraTag,
} from './questionsData';

type GameMode = 'normal' | 'era' | 'subject' | 'daily';
type ViewState = 'home' | 'playing' | 'summary' | 'logbook';

interface RoundResult {
  question: QuestionPrompt;
  userAnswer: string;
  matchedAnswer: ValidAnswer | null;
  finalRarity: number;
  apScore: number;
  rankTitle: string;
  usedHint: boolean;
  isNewDiscovery: boolean;
}

const ROUND_LENGTH = 7;
const TIMER_SECONDS = 25;
const STORAGE_UNLOCKED_KEY = 'apillion_unlocked_v1';
const STORAGE_DAILY_KEY = 'apillion_daily_v1';

// Fuzzy string normalization & Levenshtein distance for typo tolerance
function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const matrix: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

function findMatchingAnswer(
  input: string,
  answers: ValidAnswer[]
): ValidAnswer | null {
  const clean = normalizeText(input);
  if (!clean) return null;

  // Exact match on canonical or alias
  for (const ans of answers) {
    const candidates = [ans.canonical, ...ans.aliases].map(normalizeText);
    if (candidates.includes(clean)) return ans;
  }

  // Fuzzy match (allow up to 2 typos for longer words, 1 for medium words)
  for (const ans of answers) {
    const candidates = [ans.canonical, ...ans.aliases].map(normalizeText);
    for (const cand of candidates) {
      if (cand.length < 4) continue;
      const maxEdits = cand.length >= 8 ? 2 : 1;
      if (levenshtein(clean, cand) <= maxEdits) return ans;
    }
  }
  return null;
}

function getRankAndAPScore(subject: string, rarity: number) {
  const tiers = subjectRanks[subject] || [
    { tier: 1, min: 1, max: 20, title: 'Syllabus Intro' },
    { tier: 2, min: 21, max: 45, title: 'Unit Review' },
    { tier: 3, min: 46, max: 70, title: 'FRQ Analysis' },
    { tier: 4, min: 71, max: 90, title: 'Synthesis Point' },
    { tier: 5, min: 91, max: 100, title: 'One in a Chief Reader!' },
  ];
  const matchedTier =
    tiers.find((t) => rarity >= t.min && rarity <= t.max) || tiers[0];
  return {
    apScore: matchedTier.tier,
    rankTitle: matchedTier.title,
  };
}

// Seeded PRNG for Daily Exam Mode
function seededShuffle<T>(items: T[], seedStr: string): T[] {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function App() {
  const [view, setView] = useState<ViewState>('home');
  const [mode, setMode] = useState<GameMode>('normal');
  const [selectedEra, setSelectedEra] = useState<EraTag>('1750–1900');
  const [selectedCategory, setSelectedCategory] = useState<APCategory | 'ALL'>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');

  // Active Game State
  const [deck, setDeck] = useState<QuestionPrompt[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS);
  const [inputVal, setInputVal] = useState('');
  const [hintOpen, setHintOpen] = useState(false);
  const [revealedResult, setRevealedResult] = useState<RoundResult | null>(null);
  const [roundHistory, setRoundHistory] = useState<RoundResult[]>([]);
  const [copiedShare, setCopiedShare] = useState(false);

  // Persistent Logbook & Daily Streak State
  const [unlockedMap, setUnlockedMap] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_UNLOCKED_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const [dailyStats, setDailyStats] = useState<{
    lastDate: string;
    streak: number;
    completedToday: boolean;
  }>(() => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_DAILY_KEY) || '{}');
      return {
        lastDate: saved.lastDate || '',
        streak: saved.streak || 0,
        completedToday: saved.lastDate === today,
      };
    } catch {
      return { lastDate: '', streak: 0, completedToday: false };
    }
  });

  // Logbook Filters
  const [logSearch, setLogSearch] = useState('');
  const [logFilter, setLogFilter] = useState<'all' | 'unlocked' | 'locked' | 'rare5'>('all');
  const [expandedSubject, setExpandedSubject] = useState<string | null>(
    'AP United States History'
  );

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_UNLOCKED_KEY, JSON.stringify(unlockedMap));
  }, [unlockedMap]);

  // Countdown Timer
  useEffect(() => {
    if (view !== 'playing' || revealedResult !== null) return;
    if (timeLeft <= 0) {
      handleSubmitAnswer(true);
      return;
    }
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [view, revealedResult, timeLeft]);

  const startGame = (chosenMode: GameMode) => {
    setMode(chosenMode);
    let pool = [...INITIAL_QUESTIONS];

    if (chosenMode === 'era') {
      const filtered = pool.filter((q) => q.era === selectedEra);
      if (filtered.length > 0) pool = filtered;
    } else if (chosenMode === 'subject') {
      if (selectedSubject !== 'ALL') {
        const bySub = pool.filter((q) => q.subject === selectedSubject);
        if (bySub.length > 0) pool = bySub;
      } else if (selectedCategory !== 'ALL') {
        const byCat = pool.filter((q) => q.category === selectedCategory);
        if (byCat.length > 0) pool = byCat;
      }
    }

    let chosenDeck: QuestionPrompt[] = [];
    if (chosenMode === 'daily') {
      const today = new Date().toISOString().slice(0, 10);
      chosenDeck = seededShuffle(INITIAL_QUESTIONS, today).slice(0, ROUND_LENGTH);
    } else {
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      while (chosenDeck.length < Math.min(ROUND_LENGTH, pool.length)) {
        chosenDeck.push(shuffled[chosenDeck.length]);
      }
    }

    setDeck(chosenDeck);
    setCurrentIndex(0);
    setTimeLeft(TIMER_SECONDS);
    setInputVal('');
    setHintOpen(false);
    setRevealedResult(null);
    setRoundHistory([]);
    setCopiedShare(false);
    setView('playing');
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const handleSubmitAnswer = (timedOut = false) => {
    if (revealedResult) return;
    const currentQ = deck[currentIndex];
    const submittedText = timedOut && !inputVal.trim() ? '' : inputVal.trim();
    const matched = findMatchingAnswer(submittedText, currentQ.answers);

    let finalRarity = 0;
    let apScore = 0;
    let rankTitle = 'No Credit (0)';
    let isNewDiscovery = false;

    if (matched) {
      finalRarity = hintOpen ? Math.max(1, matched.rarity - 10) : matched.rarity;
      const rankInfo = getRankAndAPScore(currentQ.subject, finalRarity);
      apScore = rankInfo.apScore;
      rankTitle = rankInfo.rankTitle;

      const discoveryKey = `${currentQ.id}::${matched.canonical}`;
      if (!unlockedMap[discoveryKey]) {
        isNewDiscovery = true;
        setUnlockedMap((prev) => ({ ...prev, [discoveryKey]: true }));
      }
    }

    const res: RoundResult = {
      question: currentQ,
      userAnswer: submittedText,
      matchedAnswer: matched,
      finalRarity,
      apScore,
      rankTitle,
      usedHint: hintOpen,
      isNewDiscovery,
    };

    setRevealedResult(res);
    setRoundHistory((prev) => [...prev, res]);
  };

  const handleNextPrompt = () => {
    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((i) => i + 1);
      setTimeLeft(TIMER_SECONDS);
      setInputVal('');
      setHintOpen(false);
      setRevealedResult(null);
      setTimeout(() => inputRef.current?.focus(), 80);
    } else {
      if (mode === 'daily') {
        const today = new Date().toISOString().slice(0, 10);
        const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        const nextStreak =
          dailyStats.lastDate === today
            ? dailyStats.streak
            : dailyStats.lastDate === yesterday
            ? dailyStats.streak + 1
            : 1;
        const updated = { lastDate: today, streak: nextStreak, completedToday: true };
        setDailyStats(updated);
        localStorage.setItem(STORAGE_DAILY_KEY, JSON.stringify(updated));
      }
      setView('summary');
    }
  };


 const totalRarityScore = roundHistory.reduce((acc, r) => acc + r.finalRarity, 0);
  const avgAPScore =
    roundHistory.length > 0
      ? (
          roundHistory.reduce((acc, r) => acc + r.apScore, 0) / roundHistory.length
        ).toFixed(1)
      : '0.0';

  const handleCopyShare = () => {
    const today = new Date().toISOString().slice(0, 10);
    const modeLabel =
      mode === 'daily'
        ? `Daily Exam (${today})`
        : mode === 'era'
        ? `Era: ${selectedEra}`
        : mode === 'subject'
        ? selectedSubject !== 'ALL'
          ? selectedSubject
          : selectedCategory
        : 'All-Subject Mix';

    const grid = roundHistory
      .map((r) => {
        if (!r.matchedAnswer) return '⬛';
        if (r.apScore === 5) return '🟨';
        if (r.apScore === 4) return '🟦';
        if (r.apScore === 3) return '🟩';
        if (r.apScore === 2) return '🟪';
        return '⬜';
      })
      .join('');

    const shareText = `🎓 APillion — ${modeLabel}\nScore: ${totalRarityScore} pts | Avg AP: ${avgAPScore}/5\n${grid}\nPlay at apillion.vercel.app`;
    navigator.clipboard.writeText(shareText);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  // Logbook Stats
  const totalDiscoverable = useMemo(
    () => INITIAL_QUESTIONS.reduce((sum, q) => sum + q.answers.length, 0),
    []
  );
  const totalUnlocked = useMemo(
    () => Object.values(unlockedMap).filter(Boolean).length,
    [unlockedMap]
  );

  const allSubjectsList = useMemo(() => Object.keys(subjectRanks), []);

  const currentQuestion = deck[currentIndex];

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col selection:bg-amber-400 selection:text-slate-950">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-[#0a101f]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <button
            onClick={() => setView('home')}
            className="flex items-center gap-2.5 group text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20 group-hover:scale-105 transition">
              AP
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-amber-300 via-yellow-200 to-blue-400 bg-clip-text text-transparent">
                APillion
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
                38 Courses
              </span>
            </div>
          </button>

          <nav className="flex items-center gap-2">
            <button
              onClick={() => setView('home')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-1.5 ${
                view === 'home' || view === 'playing' || view === 'summary'
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Play className="w-4 h-4" />
              Play
            </button>
            <button
              onClick={() => setView('logbook')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2 ${
                view === 'logbook'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>The Syllabus Archive</span>
              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                {totalUnlocked}/{totalDiscoverable}
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        {/* HOME VIEW */}
        {view === 'home' && (
          <div className="space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-3 pt-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                Hunt Deep Cuts Across the AP Curriculum
              </div>
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
                How obscure is your{' '}
                <span className="text-amber-400">AP knowledge?</span>
              </h1>
              <p className="text-slate-400 text-base sm:text-lg">
                7 prompts per round. Obvious textbook answers earn low points; deep-cut
                footnotes earn up to <span className="text-amber-300 font-semibold">100 Rarity</span>{' '}
                and unlock custom subject ranks.
              </p>
            </div>

            {/* Game Modes Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. Normal Mode */}
              <div className="rounded-2xl bg-[#0d1526] border border-slate-800 hover:border-blue-500/50 p-6 flex flex-col justify-between transition group">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="p-2.5 rounded-xl bg-blue-500/15 text-blue-400">
                      <Layers className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-mono text-slate-400">7 PROMPTS • 25S</span>
                  </div>
                  <h2 className="text-xl font-bold text-white pt-1">
                    Normal Mode (All-Subject Mix)
                  </h2>
                  <p className="text-sm text-slate-400">
                    A randomized 7-question gauntlet pulling across STEM, History,
                    Languages, and the Arts.
                  </p>
                </div>
                <button
                  onClick={() => startGame('normal')}
                  className="mt-6 w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-2 transition shadow-lg shadow-blue-600/20"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start All-Subject Gauntlet
                </button>
              </div>

              {/* 2. Daily Exam Mode */}
              <div className="rounded-2xl bg-[#0d1526] border border-amber-500/30 hover:border-amber-400/70 p-6 flex flex-col justify-between transition">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400">
                      <Calendar className="w-5 h-5" />
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-mono px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300">
                      <Flame className="w-3.5 h-3.5" />
                      Streak: {dailyStats.streak}d
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white pt-1">Daily Exam Mode</h2>
                  <p className="text-sm text-slate-400">
                    Same seeded 7-question set for every student today. Compare your
                    rarity grid with friends.
                  </p>
                </div>
                <button
                  onClick={() => startGame('daily')}
                  className="mt-6 w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-extrabold flex items-center justify-center gap-2 transition shadow-lg shadow-amber-500/20"
                >
                  <Trophy className="w-4 h-4" />
                  {dailyStats.completedToday ? 'Replay Today’s Daily Exam' : 'Play Today’s Daily Exam'}
                </button>
              </div>

              {/* 3. Subject Cram Mode */}
              <div className="rounded-2xl bg-[#0d1526] border border-slate-800 hover:border-blue-500/50 p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-400">
                      <GraduationCap className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-mono text-slate-400">TARGETED STUDY</span>
                  </div>
                  <h2 className="text-xl font-bold text-white pt-1">Subject Cram Mode</h2>
                  <p className="text-sm text-slate-400">
                    Focus on an AP category or drill down into a specific course.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                    <select
                      value={selectedCategory}
                      onChange={(e) => {
                        setSelectedCategory(e.target.value as APCategory | 'ALL');
                        setSelectedSubject('ALL');
                      }}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                    >
                      <option value="ALL">All Categories</option>
Use code with caution.
STEM
History & Social Sciences
English & Languages
Arts

<select
value={selectedSubject}
onChange={(e) => setSelectedSubject(e.target.value)}
className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
>
Any Subject in Category
{Array.from(new Set(INITIAL_QUESTIONS.map((q) => q.subject))).map(
(sub) => (

{sub}

)
)}



<button
onClick={() => startGame('subject')}
className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-300 border border-blue-500/30 font-bold text-sm transition"
>
Launch Cram Session

{/* 4. Era / Exam Year Mode */}






TIMELINE FILTER


Era / Exam Year Mode
Filter prompts by historical period or the original 1955 founding AP
exams.
<select
value={selectedEra}
onChange={(e) => setSelectedEra(e.target.value as EraTag)}
className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
>
Pre-1750 (Early Modern & Classical)
1750–1900 (Revolutions & Industrial Age)
1900–Present (Modern Era)
1955 Founding AP Subjects



<button
onClick={() => startGame('era')}
className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 font-bold text-sm transition"
>
Start Era Challenge




)}
{/* PLAYING VIEW /}
{view === 'playing' && currentQuestion && (

{/ Progress & Timer Bar */}



Prompt


{currentIndex + 1}/{deck.length}

{deck.map((_, idx) => (
<div
key={idx}
className={h-2 w-6 rounded-full transition-all ${ idx < currentIndex ? 'bg-blue-500' : idx === currentIndex ? 'bg-amber-400 w-8' : 'bg-slate-800' }}
/>
))}
<div
className={flex items-center gap-1.5 font-mono font-bold text-lg px-3 py-1 rounded-lg ${ timeLeft <= 6 ? 'bg-rose-500/20 text-rose-400 animate-pulse' : 'bg-slate-900 text-blue-300' }}
>

{timeLeft}s

{/* Prompt Card */}



{currentQuestion.subject}


{currentQuestion.era}

{currentQuestion.prompt}
{!revealedResult ? (

<form
onSubmit={(e) => {
e.preventDefault();
handleSubmitAnswer(false);
}}
className="flex flex-col sm:flex-row gap-3"
>
<input
ref={inputRef}
type="text"
value={inputVal}
onChange={(e) => setInputVal(e.target.value)}
placeholder="Type an answer (aim for an obscure deep cut)..."
className="flex-1 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-4 py-3.5 text-white placeholder-slate-500 focus:outline-none text-base"
/>

Submit

{/* Hint Toggle /}

{!hintOpen ? (
<button
type="button"
onClick={() => setHintOpen(true)}
className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-amber-300 transition"
>

💡 Hint (-10 Rarity Score penalty)

) : (



Hint (-10 pts): {currentQuestion.hint}


)}


) : (
/ Answer Reveal Panel */

{revealedResult.matchedAnswer ? (





{revealedResult.matchedAnswer.canonical}

{revealedResult.isNewDiscovery && (

NEW DISCOVERY!

)}



AP Score: {revealedResult.apScore}/5


Rarity: {revealedResult.finalRarity}/100


Rank: {revealedResult.rankTitle}
{revealedResult.usedHint && ' (Hint -10 applied)'}
{revealedResult.matchedAnswer.fact}
) : (


{revealedResult.userAnswer
? "${revealedResult.userAnswer}" didn't match an accepted syllabus answer.
: 'Time expired!'}
0 Rarity Points • AP Score: No Credit
)}
{/* Other Valid Answers (Common -> Rarest) */}
Sample Valid Answers (Common → Deep Cut)
{[...currentQuestion.answers]
.sort((a, b) => a.rarity - b.rarity)
.filter((_, idx) => idx === 0 || idx === 2 || idx === 5 || idx === 7)
.map((ans) => {
const isUnlocked =
!!unlockedMap[${currentQuestion.id}::${ans.canonical}];
return (

<span
className={
isUnlocked ? 'text-slate-200 font-medium' : 'text-slate-400'
}
>
{ans.canonical}


{ans.rarity}


);
})}

{currentIndex + 1 < deck.length ? (
<>
Next Prompt

</>
) : (
<>
View Final Exam Report

</>
)}


)}


)}
{/* SUMMARY VIEW */}
{view === 'summary' && (




Exam Score Report

Round Complete!
Total Rarity Score


{totalRarityScore}




Avg AP Rating


{avgAPScore} / 5


{/* Prompt-by-Prompt Breakdown */}

{roundHistory.map((item, idx) => (


{item.question.subject}

{item.matchedAnswer ? item.matchedAnswer.canonical : 'Missed / Timed Out'}




AP {item.apScore}


+{item.finalRarity}



))}
{/* Action Buttons */}



{copiedShare ? 'Copied Emoji Grid!' : 'Share Results'}

<button
onClick={() => startGame(mode)}
className="flex-1 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-2 transition"
>

Play Another Round




)}
{/* LOGBOOK ("THE SYLLABUS ARCHIVE") */}
{view === 'logbook' && (





The Syllabus Archive
Track your discovered terms, custom 5-tier rank ladders, and Rarity 5
deep cuts across all 38 AP courses.
Discovered:{' '}

{totalUnlocked} / {totalDiscoverable}
{' '}
({Math.round((totalUnlocked / Math.max(1, totalDiscoverable)) * 100)}%)

{/* Search & Filter Controls */}



<input
type="text"
value={logSearch}
onChange={(e) => setLogSearch(e.target.value)}
placeholder="Search AP class or unlocked term..."
className="w-full bg-[#0d1526] border border-slate-800 focus:border-amber-400 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
/>



{(
[
['all', 'All'],
['unlocked', 'Unlocked Only'],
['locked', 'Locked Only'],
['rare5', 'Rarity 5 Deep Cuts'],
] as const
).map(([key, label]) => (
<button
key={key}
onClick={() => setLogFilter(key)}
className={px-3 py-2 rounded-lg text-xs font-bold transition ${ logFilter === key ? 'bg-amber-400 text-slate-950' : 'bg-[#0d1526] text-slate-400 hover:text-white border border-slate-800' }}
>
{label}

))}

{/* Subject Accordion List */}

{allSubjectsList
.filter((sub) =>
sub.toLowerCase().includes(logSearch.toLowerCase()) ||
INITIAL_QUESTIONS.some(
(q) =>
q.subject === sub &&
q.answers.some(
(a) =>
unlockedMap[${q.id}::${a.canonical}] &&
a.canonical.toLowerCase().includes(logSearch.toLowerCase())
)
)
)
.map((subject) => {
const subQuestions = INITIAL_QUESTIONS.filter(
(q) => q.subject === subject
);
const subTotal = subQuestions.reduce(
(acc, q) => acc + q.answers.length,
0
);
const subUnlocked = subQuestions.reduce(
(acc, q) =>
acc +
q.answers.filter(
(a) => !!unlockedMap[${q.id}::${a.canonical}]
).length,
0
);
const pct =
subTotal > 0 ? Math.round((subUnlocked / subTotal) * 100) : 0;
const ranks = subjectRanks[subject] || [];
const isOpen = expandedSubject === subject;
return (

<button
onClick={() =>
setExpandedSubject(isOpen ? null : subject)
}
className="w-full px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-slate-800/40 transition"
>


{AP_SUBJECT_CATEGORIES[subject]}


{subject}

<div
className="h-full bg-gradient-to-r from-blue-500 to-amber-400"
style={{ width: ${pct}% }}
/>


{subTotal > 0
? ${subUnlocked}/${subTotal} (${pct}%)
: 'Expanding'}


{isOpen && (

{/* Custom 5-Tier Subject Rank Ladder */}


Custom 5-Tier Subject Rank Ladder


{ranks.map((r) => (


AP {r.tier} ({r.min}–{r.max})


{r.title}


))}

{/* Prompts & Answer Silhouettes */}
{subQuestions.length === 0 ? (
Prompts for {subject} are ready to be added to{' '}
!
) : (
subQuestions.map((q) => {
const filteredAnswers = q.answers
.slice()
.sort((a, b) => a.rarity - b.rarity)
.filter((ans) => {
const isUnl =
!!unlockedMap[${q.id}::${ans.canonical}];
if (logFilter === 'unlocked') return isUnl;
if (logFilter === 'locked') return !isUnl;
if (logFilter === 'rare5') return ans.rarity >= 91;
return true;
});
if (filteredAnswers.length === 0) return null;
return (


Prompt: {q.prompt}


{filteredAnswers.map((ans) => {
const isUnl =
!!unlockedMap[${q.id}::${ans.canonical}];
const { apScore, rankTitle } = getRankAndAPScore(
subject,
ans.rarity
);
return isUnl ? (



{ans.canonical}



AP {apScore}


{ans.rarity}




{rankTitle}
{ans.fact}
) : (


??? — Rarity {ans.rarity}


AP {apScore} • Locked


);
})}


);
})
)}

)}

);
})}


)}
{/* Footer Disclaimer */}
is an unofficial
student-made study game and is not affiliated with, endorsed by, or
sponsored by the College Board. AP® is a registered trademark of the
College Board.
);
}
