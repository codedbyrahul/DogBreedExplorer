import AsyncStorage from '@react-native-async-storage/async-storage';
import { Breed, BreedDataset, BreedGroup } from '../types/breed';

const API_URL = 'https://dogapi.dog/api/v2';
const CACHE_KEY = 'tripare.breeds.v1';

async function request<T>(url: string, retries = 3): Promise<T> {
  let failure: unknown;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }
      return (await response.json()) as T;
    } catch (error) {
      failure = error;
      if (attempt + 1 < retries) {
        await new Promise<void>(resolve =>
          setTimeout(resolve, 350 * 2 ** attempt),
        );
      }
    }
  }
  throw failure;
}

type PageResponse = { data: Breed[]; meta?: { pagination?: { last?: number } } };
type GroupsResponse = { data: BreedGroup[] };

export type DatasetSyncResult = {
  dataset: BreedDataset;
  failedPages: number[];
  groupsFailed: boolean;
};

/** Fetch one page at a time so page assembly stays bounded on mobile. */
export async function fetchBreedDataset(
  cached: BreedDataset | null = null,
): Promise<DatasetSyncResult> {
  const [firstPage, groupsResponse] = await Promise.all([
    request<PageResponse>(
      `${API_URL}/breeds?page[size]=48&page[number]=1`,
    ).catch(() => null),
    request<GroupsResponse>(`${API_URL}/groups`).catch(() => null),
  ]);
  const lastPage = firstPage?.meta?.pagination?.last ?? Math.ceil((cached?.breeds.length || 0) / 48);
  const pages = new Map<number, Breed[]>();
  const failedPages: number[] = [];
  if (firstPage?.data) pages.set(1, firstPage.data);
  else failedPages.push(1);
  // A small concurrency window avoids six simultaneous large JSON payloads.
  for (let start = 2; start <= lastPage; start += 2) {
    const numbers = [start, start + 1].filter(number => number <= lastPage);
    const results = await Promise.all(numbers.map(async number => ({
      number,
      page: await request<PageResponse>(`${API_URL}/breeds?page[size]=48&page[number]=${number}`).catch(() => null),
    })));
    results.forEach(({ number, page }) => {
      if (page?.data) pages.set(number, page.data);
      else failedPages.push(number);
    });
  }
  const byId = new Map((cached?.breeds ?? []).map(breed => [breed.id, breed]));
  pages.forEach(page => page.forEach(breed => byId.set(breed.id, breed)));
  if (byId.size === 0) throw new Error('Could not load the breed catalogue. Check your connection.');

  return {
    dataset: {
      breeds: Array.from(byId.values()),
      groups: groupsResponse?.data ?? cached?.groups ?? [],
      // Keep the last complete sync time when this refresh is partial.
      syncedAt: failedPages.length || !groupsResponse ? cached?.syncedAt ?? Date.now() : Date.now(),
    },
    failedPages,
    groupsFailed: !groupsResponse,
  };
}

export async function fetchBreedById(id: string): Promise<Breed> {
  const response = await request<{ data: Breed }>(
    `${API_URL}/breeds/${encodeURIComponent(id)}`,
  );
  return response.data;
}

export async function saveBreedDataset(dataset: BreedDataset): Promise<void> {
  const normalized = {
    breedsById: Object.fromEntries(dataset.breeds.map(breed => [breed.id, breed])),
    groupsById: Object.fromEntries(dataset.groups.map(group => [group.id, group])),
    syncedAt: dataset.syncedAt,
  };
  await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(normalized));
}

export async function readBreedDataset(): Promise<BreedDataset | null> {
  const cached = await AsyncStorage.getItem(CACHE_KEY);
  if (!cached) return null;
  try {
    const parsed: unknown = JSON.parse(cached);
    if (!parsed || typeof parsed !== 'object') return null;
    const value = parsed as {
      breedsById?: Record<string, Breed>;
      groupsById?: Record<string, BreedGroup>;
      breeds?: Breed[];
      groups?: BreedGroup[];
      syncedAt?: number;
    };
    // Accept the initial array snapshot as a one-time migration.
    const breeds = Array.isArray(value.breeds)
      ? value.breeds
      : Object.values(value.breedsById ?? {});
    const groups = Array.isArray(value.groups)
      ? value.groups
      : Object.values(value.groupsById ?? {});
    if (!Array.isArray(breeds) || !Array.isArray(groups) || typeof value.syncedAt !== 'number') return null;
    return { breeds, groups, syncedAt: value.syncedAt };
  } catch {
    return null;
  }
}
