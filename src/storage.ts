import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'qrforge:history:v1';
const MAX_ITEMS = 50;

export type HistoryItem = {
  id: string;
  value: string;
  fg: string;
  bg: string;
  createdAt: number;
};

export async function loadHistory(): Promise<HistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HistoryItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export async function saveHistory(items: HistoryItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    // best-effort persistence
  }
}

export async function addHistoryItem(
  item: Omit<HistoryItem, 'id' | 'createdAt'>,
): Promise<HistoryItem[]> {
  const next: HistoryItem = {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
  };
  const current = await loadHistory();
  // Deduplicate: bump the same value+style to top instead of duplicating.
  const filtered = current.filter(
    (h) => !(h.value === next.value && h.fg === next.fg && h.bg === next.bg),
  );
  const updated = [next, ...filtered].slice(0, MAX_ITEMS);
  await saveHistory(updated);
  return updated;
}

export async function removeHistoryItem(id: string): Promise<HistoryItem[]> {
  const current = await loadHistory();
  const updated = current.filter((h) => h.id !== id);
  await saveHistory(updated);
  return updated;
}

export async function clearHistory(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
