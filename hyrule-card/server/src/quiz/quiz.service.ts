import { Injectable } from '@nestjs/common';
import { BANK } from './questions.data';
import type { BankQuestion, QuizQuestion, QuizSet } from './quiz.types';

export const DAILY_SIZE = 10;
export const CARD_SIZE = 3;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(list: readonly T[], rand: () => number): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function toQuiz(q: BankQuestion, rand: () => number): QuizQuestion {
  const order = shuffle(q.options.map((_, i) => i), rand);
  return {
    id: q.id,
    game: q.game,
    q: q.q,
    options: order.map((i) => q.options[i]),
    answer: order.indexOf(q.answer),
    explain: q.explain,
  };
}

export function beijingDate(now = Date.now()): string {
  return new Date(now + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

@Injectable()
export class QuizService {
  normalizeDate(date?: string): string {
    const today = beijingDate();
    if (!date || !DATE_RE.test(date)) return today;
    const diff = Math.abs(Date.parse(date + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z'));
    return diff <= 86400000 ? date : today;
  }

  daily(date?: string): QuizSet {
    const day = this.normalizeDate(date);
    const rand = rng(hash('daily|' + day));
    const picked = shuffle(BANK, rand).slice(0, DAILY_SIZE);
    return { date: day, questions: picked.map((q) => toQuiz(q, rand)) };
  }

  practice(seed?: string): QuizSet {
    const key = seed && /^[a-z0-9]{1,16}$/.test(seed) ? seed : String(Date.now());
    const rand = rng(hash('practice|' + key));
    const picked = shuffle(BANK, rand).slice(0, DAILY_SIZE);
    return { date: beijingDate(), questions: picked.map((q) => toQuiz(q, rand)) };
  }

  bankSize(): number {
    return BANK.length;
  }
}
