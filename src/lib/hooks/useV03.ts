import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getReadingsCacheStatus,
  getReadingsRange,
  getReadingByDate,
  prefetchReadings,
  deleteCachedReading,
  type ReadingLang,
} from '../api/readings';
import {
  getAllPlans,
  createPlan,
  updatePlan,
  getSubscriptions,
  getSubscriptionStats,
  getPayments,
  type PlanInput,
} from '../api/subscriptions';

// ----- Readings (AELF cache)
export function useReadingsCacheStatus() {
  return useQuery({
    queryKey: ['readings', 'status'],
    queryFn: getReadingsCacheStatus,
    refetchInterval: (q) => (q.state.data?.prefetching ? 3000 : false),
  });
}

export function useReadingsRange(from: string, to: string, lang: ReadingLang = 'fr') {
  return useQuery({
    queryKey: ['readings', 'range', lang, from, to],
    queryFn: () => getReadingsRange(from, to, lang),
  });
}

export function useReading(date: string | null, lang: ReadingLang) {
  return useQuery({
    queryKey: ['readings', 'day', lang, date],
    queryFn: () => getReadingByDate(date!, lang),
    enabled: !!date,
  });
}

export function usePrefetchReadings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: prefetchReadings,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['readings'] }),
  });
}

export function useDeleteCachedReading() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ date, lang }: { date: string; lang?: ReadingLang }) => deleteCachedReading(date, lang),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['readings'] }),
  });
}

// ----- Subscriptions & payments
export function usePlans() {
  return useQuery({ queryKey: ['plans'], queryFn: getAllPlans });
}

export function useSavePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ code, data }: { code?: number; data: PlanInput }) =>
      code ? updatePlan(code, data) : createPlan(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['plans'] }),
  });
}

export function useTogglePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ code, actif }: { code: number; actif: boolean }) => updatePlan(code, { actif }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['plans'] }),
  });
}

export function useSubscriptions(params: Parameters<typeof getSubscriptions>[0]) {
  return useQuery({ queryKey: ['subscriptions', params], queryFn: () => getSubscriptions(params) });
}

export function useSubscriptionStats() {
  return useQuery({ queryKey: ['subscriptions', 'stats'], queryFn: getSubscriptionStats });
}

export function usePayments(params: Parameters<typeof getPayments>[0]) {
  return useQuery({ queryKey: ['payments', params], queryFn: () => getPayments(params) });
}
