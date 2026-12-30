import type { Difficulty } from '@/types/recipe';

const DIFFICULTY_KEY = 'olea-difficulty';
const FEATURED_KEY = 'olea-featured';

function readMap(key: string): Record<string, boolean | Difficulty> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, boolean | Difficulty>)
      : {};
  } catch {
    return {};
  }
}

function writeMap(key: string, value: Record<string, boolean | Difficulty>) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
}

export function getDifficulty(recipeId: string): Difficulty | undefined {
  return readMap(DIFFICULTY_KEY)[recipeId] as Difficulty | undefined;
}

export function setDifficulty(recipeId: string, difficulty: Difficulty) {
  writeMap(DIFFICULTY_KEY, { ...readMap(DIFFICULTY_KEY), [recipeId]: difficulty });
}

export function getFeatured(): string | null {
  const entry = Object.entries(readMap(FEATURED_KEY)).find(([, value]) => value === true);
  return entry ? entry[0] : null;
}

export function setFeatured(recipeId: string) {
  writeMap(FEATURED_KEY, { [recipeId]: true });
}
