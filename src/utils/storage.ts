import type {DensityLevel, FlowerItem, SavedGarden} from '../types/garden';

const GARDENS_KEY = 'kkotjari_gardens_v1';
const DRAFT_KEY = 'kkotjari_draft_v1';

export interface GardenDraft {
  date: string;
  flowers: FlowerItem[];
  note: string;
  density: DensityLevel;
  updatedAt: number;
}

export function loadSavedGardens(): Record<string, SavedGarden> {
  try {
    const raw = localStorage.getItem(GARDENS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, SavedGarden>;
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveGardenForDate(garden: SavedGarden): Record<string, SavedGarden> {
  const existing = loadSavedGardens();
  const next: Record<string, SavedGarden> = {
    ...existing,
    [garden.date]: {
      ...garden,
      updatedAt: Date.now(),
    },
  };
  try {
    localStorage.setItem(GARDENS_KEY, JSON.stringify(next));
  } catch {
    // Handle storage full gracefully
  }
  return next;
}

export function deleteGardenForDate(date: string): Record<string, SavedGarden> {
  const existing = loadSavedGardens();
  const next = {...existing};
  delete next[date];
  try {
    localStorage.setItem(GARDENS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function loadDraft(): GardenDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GardenDraft;
    if (parsed && Array.isArray(parsed.flowers)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: GardenDraft): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore
  }
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(GARDENS_KEY);
    localStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem('kkotjari_daily_message_v1');
  } catch {
    // Ignore
  }
}

export function formatKoreanDate(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  return `${y}년 ${m}월 ${d}일 (${weekdays[dt.getDay()]})`;
}

export function formatShortKoreanDate(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  const [, m, d] = parts;
  return `${m}월 ${d}일`;
}
