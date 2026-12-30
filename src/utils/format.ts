import type { Recipe } from '@/types/recipe';

export function totalTime(recipe: Pick<Recipe, 'prepTimeMinutes' | 'cookTimeMinutes'>): number {
  return (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0);
}

export function formatAmount(value: number, lang: 'es' | 'pt' = 'es'): string {
  return new Intl.NumberFormat(lang === 'pt' ? 'pt-BR' : 'es', {
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(safe / 60).toString().padStart(2, '0')}:${(safe % 60).toString().padStart(2, '0')}`;
}

export function timerMinutes(seconds?: number | null): number {
  return Math.floor((seconds ?? 0) / 60);
}

export function timerSecondsPart(seconds?: number | null): number {
  return (seconds ?? 0) % 60;
}

export function normalizeText(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
