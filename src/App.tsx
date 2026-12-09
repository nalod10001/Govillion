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
