import { apiClient } from './client';

/** Languages the readings cache is stored in. */
export type ReadingLang = 'fr' | 'en';
export const READING_LANGS: ReadingLang[] = ['fr', 'en'];

export interface AelfReading {
  type: string;
  titre?: string | null;
  /** Reference in the day's language (e.g. "Luke 19:11-28" for English). */
  ref?: string | null;
  /** English days only: the original French lectionary reference (e.g. "Lc 19, 11-28"). */
  ref_fr?: string | null;
  contenu?: string | null;
  intro_lue?: string | null;
  refrain_psalmique?: string | null;
  ref_verset?: string | null;
  verset_evangile?: string | null;
  /** English days only: true when the English text could not be resolved for this reading. */
  texte_indisponible?: boolean;
}

export interface DailyReading {
  code: number;
  date_lecture: string;
  zone: string;
  langue?: ReadingLang;
  /** Number of readings whose text could not be resolved (English). */
  textes_manquants?: number;
  /** Text source, e.g. "AELF refs + WEBBE" for English. */
  source?: string;
  informations: Record<string, any> | null;
  messes: { nom: string; lectures: AelfReading[] }[];
  date_recuperation: string;
}

export interface ReadingsLanguageStatus {
  source: string;
  window: { from: string; to: string; cached: number; missing: number };
  total_days_cached: number;
  incomplete_days: number;
  first_date: string | null;
  last_date: string | null;
  last_fetch: string | null;
}

export interface ReadingsCacheStatus {
  zone: string;
  window_days: number;
  // Top-level fields = French (kept for backward compatibility).
  window: { from: string; to: string; cached: number; missing: number };
  total_days_cached: number;
  incomplete_days?: number;
  first_date: string | null;
  last_date: string | null;
  last_fetch: string | null;
  languages?: Partial<Record<ReadingLang, ReadingsLanguageStatus>>;
  prefetching: boolean;
}

export interface PrefetchLangResult {
  from?: string;
  to?: string;
  fetched: number;
  already_cached: number;
  failed: string[];
}

export type PrefetchResult = Partial<Record<ReadingLang, PrefetchLangResult>>;

export interface PrefetchBody {
  year: number;
  month: number;
  force?: boolean;
  langs?: ReadingLang[];
}

export async function getReadingsCacheStatus() {
  const { data } = await apiClient.get<ReadingsCacheStatus>('/readings/cache/status');
  return data;
}

export async function getReadingsRange(from: string, to: string, lang: ReadingLang = 'fr') {
  const { data } = await apiClient.get<DailyReading[]>('/readings', { params: { from, to, lang } });
  return data;
}

export async function getReadingByDate(date: string, lang: ReadingLang = 'fr') {
  const { data } = await apiClient.get<DailyReading>(`/readings/${date}`, { params: { lang } });
  return data;
}

export async function prefetchReadings(body?: PrefetchBody) {
  // AELF is fetched day by day (~30 s for a month); resolving the English texts can take
  // several minutes for a month, hence the very long timeout.
  const { data } = await apiClient.post<PrefetchResult>('/readings/cache/prefetch', body ?? {}, {
    timeout: 20 * 60_000,
  });
  return data;
}

/** Remove a cached day; without `lang` both languages are removed. */
export async function deleteCachedReading(date: string, lang?: ReadingLang) {
  const { data } = await apiClient.delete(`/readings/cache/${date}`, { params: lang ? { lang } : undefined });
  return data;
}
