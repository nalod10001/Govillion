import { supabase } from '@/lib/supabase';

export interface DailyQuestion {
  id: number;
  category: string;
  prompt: string;
  choices: string[];
  answer_index: number;
  explanation: string;
}

export interface DailyRun {
  date: string;
  elapsed_seconds: number;
  current_index: number;
  completed: boolean;
}

export function utcDateToday(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export async function fetchDailySet(date: string): Promise<DailyQuestion[]> {
  const { data, error } = await supabase.rpc('get_daily_set', { p_date: date });
  if (error) throw error;

  const rows = (data ?? []) as Array<{
    id: number;
    category: string;
    prompt: string;
    choices: unknown;
    answer_index: number;
    explanation: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    category: row.category,
    prompt: row.prompt,
    choices: Array.isArray(row.choices) ? row.choices.map(String) : [],
    answer_index: row.answer_index,
    explanation: row.explanation,
  }));
}

export async function fetchDailyRun(date: string): Promise<DailyRun | null> {
  const { data, error } = await supabase
    .from('daily_runs')
    .select('date, elapsed_seconds, current_index, completed')
    .eq('date', date)
    .maybeSingle();
  if (error) throw error;
  return (data as DailyRun | null) ?? null;
}

export async function saveDailyRun(run: DailyRun): Promise<void> {
  const { error } = await supabase
    .from('daily_runs')
    .upsert(run, { onConflict: 'date' });
  if (error) throw error;
}
