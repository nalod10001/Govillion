tsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Play,
  BookOpen,
  Calendar,
  Layers,
  GraduationCap,
  Filter,
  Flame,
  Trophy,
  Sparkles,
} from 'lucide-react';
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

interface RankTier {
  tier: number;
  min: number;
  max: number;
  title: string;
}

const DEFAULT_RANKS: RankTier[] = [
  { tier: 1, min: 1, max: 25, title: 'Freshman Auditor' },
  { tier: 2, min: 26, max: 50, title: 'Study Hall Regular' },
  { tier: 3, min: 51, max: 75, title: 'Syllabus Scholar' },
  { tier: 4, min: 76, max: 90, title: 'Chief Reader' },
  { tier: 5, min: 91, max: 100, title: '5-Score Legend' },
];

const SUBJECT_RANKS: Record<string, RankTier[]> = Object.keys(
  AP_SUBJECT_CATEGORIES
).reduce((acc, sub) => {
  acc[sub] = DEFAULT_RANKS;
  return acc;
}, {} as Record<string, RankTier[]>);

function getRankAndAPScore(subject: string, rarity: number) {
  const tiers = SUBJECT_RANKS[subject] || DEFAULT_RANKS;
  const found =
    tiers.find((t) => rarity >= t.min && rarity <= t.max) || tiers[0];
  return { apScore: found.tier, rankTitle: found.title };
}

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function App() {
  const [view, setView] = useState<ViewState>('home');
  const [mode, setMode] = useState<GameMode>('normal');
  const [selectedCategory, setSelectedCategory] = useState<APCategory | 'ALL'>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [selectedEra, setSelectedEra] = useState<EraTag>('Pre-1750');

  const [deck, setDeck] = useState<QuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);
  const [inputVal, setInputVal] = useState('');
  const [hintOpen, setHintOpen] = useState(false);
  const [revealedResult, setRevealedResult] = useState<RoundResult | null>(null);
  const [roundHistory, setRoundHistory] = useState<RoundResult[]>([]);
  const [copiedShare, setCopiedShare] = useState(false);

  const [unlockedMap, setUnlockedMap] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('apillion_unlocked') || '{}');
    } catch {
      return {};
    }
  });

  const [dailyStats, setDailyStats] = useState<{ lastDate: string; streak: number }>(() => {
    try {
      return JSON.parse(
        localStorage.getItem('apillion_daily') || '{"lastDate":"","streak":0}'
      );
    } catch {
      return { lastDate: '', streak: 0 };
    }
  });

  const [logSearch, setLogSearch] = useState('');
  const [logFilter, setLogFilter] = useState<'all' | 'unlocked' | 'locked' | 'rare5'>('all');
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('apillion_unlocked', JSON.stringify(unlockedMap));
  }, [unlockedMap]);

  useEffect(() => {
    localStorage.setItem('apillion_daily', JSON.stringify(dailyStats));
  }, [dailyStats]);

  useEffect(() => {
    if (view !== 'playing' || revealedResult) return;
    if (timeLeft <= 0) {
      handleSubmitAnswer(true);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [view, revealedResult, timeLeft]);

  const startGame = (chosenMode: GameMode) => {
    setMode(chosenMode);
    let pool = [...INITIAL_QUESTIONS];

    if (chosenMode === 'subject') {
      if (selectedSubject !== 'ALL') {
        pool = pool.filter((q) => q.subject === selectedSubject);
      } else if (selectedCategory !== 'ALL') {
        pool = pool.filter(
          (q) => AP_SUBJECT_CATEGORIES[q.subject] === selectedCategory
        );
      }
    } else if (chosenMode === 'era') {
      pool = pool.filter((q) => q.era === selectedEra);
    }

    if (pool.length === 0) pool = [...INITIAL_QUESTIONS];

    if (chosenMode === 'daily') {
      const todayStr = new Date().toISOString().slice(0, 10);
      let seed = todayStr
        .split('')
        .reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
      pool.sort((a, b) => {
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
    setRevealedResult(null);
    setRoundHistory([]);
    setView('playing');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleSubmitAnswer = (timedOut = false) => {
    if (revealedResult) return;
    const q = deck[currentIndex];
    if (!q) return;

    const cleaned = timedOut ? '' : normalizeText(inputVal);
    let matched: AnswerOption | null = null;

    if (cleaned) {
      for (const ans of q.answers) {
        const allTerms = [ans.canonical, ...(ans.aliases || [])].map(normalizeText);
        if (allTerms.includes(cleaned)) {
          matched = ans;
          break;
        }
      }
    }

    let finalRarity = 0;
    let apScore = 0;
    let rankTitle = 'Unscored';
    let isNewDiscovery = false;

    if (matched) {
      finalRarity = Math.max(1, matched.rarity - (hintOpen ? 10 : 0));
      const rankInfo = getRankAndAPScore(q.subject, finalRarity);
      apScore = rankInfo.apScore;
      rankTitle = rankInfo.rankTitle;

      const key = `${q.id}::${matched.canonical}`;
      if (!unlockedMap[key]) {
        isNewDiscovery = true;
        setUnlockedMap((prev) => ({ ...prev, [key]: true }));
      }
    }

    const result: RoundResult = {
      question: q,
      userAnswer: timedOut ? '' : inputVal.trim(),
      matchedAnswer: matched,
      finalRarity,
      apScore,
      rankTitle,
      usedHint: hintOpen,
      isNewDiscovery,
    };

    setRevealedResult(result);
    setRoundHistory((prev) => [...prev, result]);
  };

  const handleNextPrompt = () => {
    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((prev) => prev + 1);
      setTimeLeft(25);
      setInputVal('');
      setHintOpen(false);
      setRevealedResult(null);
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      if (mode === 'daily') {
        const today = new Date().toISOString().slice(0, 10);
        if (dailyStats.lastDate !== today) {
          setDailyStats({ lastDate: today, streak: dailyStats.streak + 1 });
        }
      }
      setView('summary');
    }
  };

  const totalRarityScore = roundHistory.reduce((acc, r) => acc + r.finalRarity, 0);
  const avgAPScore =
    roundHistory.length > 0
      ? (
          roundHistory.reduce((acc, r) => acc + r.apScore, 0) /
          roundHistory.length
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

    const shareText = `🎓 APillion — ${modeLabel}\nScore: ${totalRarityScore} pts | Avg AP: ${avgAPScore}/5\n${grid}`;
    navigator.clipboard.writeText(shareText);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const totalDiscoverable = useMemo(
    () => INITIAL_QUESTIONS.reduce((sum, q) => sum + q.answers.length, 0),
    []
  );
  const totalUnlocked = useMemo(
    () => Object.values(unlockedMap).filter(Boolean).length,
    [unlockedMap]
  );

  const allSubjectsList = useMemo(() => Object.keys(SUBJECT_RANKS), []);
  const currentQuestion = deck[currentIndex];

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-[#0a101f] sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <button
            onClick={() => setView('home')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-400 flex items-center justify-center text-slate-950 font-black">
              AP
            </div>
            <span className="font-extrabold text-xl text-amber-300">APillion</span>
          </button>

          <nav className="flex items-center gap-2">
            <button
              onClick={() => setView('home')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 ${
                view !== 'logbook'
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Play className="w-4 h-4" />
              <span>Play</span>
            </button>
            <button
              onClick={() => setView('logbook')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 ${
                view === 'logbook'
Use code with caution.
? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
: 'text-slate-400 hover:text-white'
}`}
>

The Syllabus Archive

{totalUnlocked}/{totalDiscoverable}




{view === 'home' && (




38 AP Courses • Rarity 1–100


How obscure is your AP knowledge?
7 prompts per round. Textbook answers earn low points; deep cuts earn up to 100 Rarity.
7 PROMPTS • 25S

Normal Mode (All-Subject Mix)
Randomized 7-question gauntlet across every AP subject.
<button
onClick={() => startGame('normal')}
className="mt-6 w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-2"
>

Start Gauntlet

Streak: {dailyStats.streak}d


Daily Exam Mode
Same seeded 7 questions for everyone today.
<button
onClick={() => startGame('daily')}
className="mt-6 w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold flex items-center justify-center gap-2"
>

Play Daily Exam

SUBJECT CRAM

Subject Cram Mode

<select
value={selectedCategory}
onChange={(e) => {
setSelectedCategory(e.target.value as APCategory | 'ALL');
setSelectedSubject('ALL');
}}
className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
>
All Categories
STEM
History & Social Sciences
English & Languages
Arts

<select
value={selectedSubject}
onChange={(e) => setSelectedSubject(e.target.value)}
className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
>
Any Subject
{Array.from(new Set(INITIAL_QUESTIONS.map((q) => q.subject))).map((sub) => (
{sub}
))}



<button
onClick={() => startGame('subject')}
className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-300 border border-blue-500/30 font-bold text-sm"
>
Launch Cram Session

TIMELINE FILTER

Era / Exam Year Mode
<select
value={selectedEra}
onChange={(e) => setSelectedEra(e.target.value as EraTag)}
className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 mt-2"
>
Pre-1750
1750–1900
1900–Present
1955 Founding APs


<button
onClick={() => startGame('era')}
className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 font-bold text-sm"
>
Start Era Challenge




)}
{view === 'playing' && currentQuestion && (



Prompt {currentIndex + 1}/{deck.length}


{timeLeft}s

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
placeholder="Type an answer (aim for a deep cut)..."
className="flex-1 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-4 py-3 text-white focus:outline-none"
/>

Submit

{!hintOpen ? (
<button
type="button"
onClick={() => setHintOpen(true)}
className="text-xs font-semibold text-slate-400 hover:text-amber-300"
>
💡 Hint (-10 Rarity penalty)

) : (
Hint: {currentQuestion.hint}
)}

) : (

{revealedResult.matchedAnswer ? (



{revealedResult.matchedAnswer.canonical}


AP {revealedResult.apScore}/5 • +{revealedResult.finalRarity}

Rank: {revealedResult.rankTitle}
{revealedResult.usedHint ? ' (-10 Hint penalty)' : ''}
{revealedResult.matchedAnswer.fact}
) : (
{revealedResult.userAnswer
? "${revealedResult.userAnswer}" didn't match an accepted answer.
: 'Time expired!'}
0 Rarity Points
)}
Sample Valid Answers (Common → Deep Cut)
{[...currentQuestion.answers]
.sort((a, b) => a.rarity - b.rarity)
.filter((_, idx) => idx === 0 || idx === 2 || idx === 5 || idx === 7)
.map((ans) => (

{ans.canonical}
{ans.rarity}

))}

{currentIndex + 1 < deck.length ? 'Next Prompt' : 'View Exam Score Report'}


)}


)}
{view === 'summary' && (


Exam Score Report
Round Complete!
Total Rarity Score
{totalRarityScore}
Average AP Rating
{avgAPScore} / 5
{roundHistory.map((item, idx) => (

{item.question.subject}
{item.matchedAnswer ? item.matchedAnswer.canonical : 'Missed / Timed Out'}
AP {item.apScore}
+{item.finalRarity}
))}
{copiedShare ? 'Copied Emoji Grid!' : 'Share Results'}

<button
onClick={() => startGame(mode)}
className="flex-1 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold"
>
Play Another Round




)}
{view === 'logbook' && (



The Syllabus Archive
Discover answers and climb custom 5-tier rank ladders across all 38 AP courses.
Discovered: {totalUnlocked}/{totalDiscoverable}

<input
type="text"
value={logSearch}
onChange={(e) => setLogSearch(e.target.value)}
placeholder="Search AP class..."
className="flex-1 bg-[#0d1526] border border-slate-800 rounded-xl px-4 py-2 text-sm text-white"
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
className={px-3 py-2 rounded-lg text-xs font-bold ${ logFilter === key ? 'bg-amber-400 text-slate-950' : 'bg-[#0d1526] text-slate-400 border border-slate-800' }}
>
{label}

))}

{allSubjectsList
.filter((sub) => sub.toLowerCase().includes(logSearch.toLowerCase()))
.map((subject) => {
const subQuestions = INITIAL_QUESTIONS.filter((q) => q.subject === subject);
const subTotal = subQuestions.reduce((acc, q) => acc + q.answers.length, 0);
const subUnlocked = subQuestions.reduce(
(acc, q) =>
acc +
q.answers.filter((a) => !!unlockedMap[${q.id}::${a.canonical}]).length,
0
);
const pct = subTotal > 0 ? Math.round((subUnlocked / subTotal) * 100) : 0;
const ranks = SUBJECT_RANKS[subject] || DEFAULT_RANKS;
const isOpen = expandedSubject === subject;
return (

<button
onClick={() => setExpandedSubject(isOpen ? null : subject)}
className="w-full px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-slate-800/40"
>
{AP_SUBJECT_CATEGORIES[subject]}
{subject}



<div
className="h-full bg-gradient-to-r from-blue-500 to-amber-400"
style={{ width: ${pct}% }}
/>


{subTotal > 0 ? ${subUnlocked}/${subTotal} (${pct}%) : 'Ready'}


{isOpen && (

Custom 5-Tier Subject Rank Ladder
{ranks.map((r) => (
AP {r.tier} ({r.min}–{r.max})
{r.title}
))}

{subQuestions.length === 0 ? (
Prompts for {subject} are ready to be added to src/questionsData.ts!
) : (
subQuestions.map((q) => {
const filteredAnswers = q.answers
.slice()
.sort((a, b) => a.rarity - b.rarity)
.filter((ans) => {
const isUnl = !!unlockedMap[${q.id}::${ans.canonical}];
if (logFilter === 'unlocked') return isUnl;
if (logFilter === 'locked') return !isUnl;
if (logFilter === 'rare5') return ans.rarity >= 91;
return true;
});
if (filteredAnswers.length === 0) return null;
return (
Prompt: {q.prompt}
{filteredAnswers.map((ans) => {
const isUnl = !!unlockedMap[${q.id}::${ans.canonical}];
const { apScore, rankTitle } = getRankAndAPScore(
subject,
ans.rarity
);
return isUnl ? (


{ans.canonical}

AP {apScore} • {ans.rarity}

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
APillion is an unofficial student-made study game and is not affiliated with, endorsed by, or
sponsored by the College Board. AP® is a registered trademark of the College Board.


);
}
