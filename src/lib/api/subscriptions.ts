import { apiClient } from './client';

export interface SubscriptionPlan {
  code: number;
  code_formule: string;
  libelle: string;
  description?: string | null;
  duree_jours: number;
  montant: number;
  devise: string;
  ordre: number;
  actif: boolean;
}

export type PlanInput = Omit<SubscriptionPlan, 'code'>;

export interface Subscription {
  code: number;
  code_unite_ecclesiale: number;
  code_utilisateur: number;
  code_formule: number | null;
  statut: 'GRATUIT' | 'ACTIF' | 'EXPIRE' | 'ANNULE';
  actif: boolean;
  jours_restants: number;
  date_debut: string | null;
  date_fin: string | null;
  date_creation: string;
  formule?: SubscriptionPlan | null;
  unite?: { code: number; libelle: string };
  utilisateur?: { code: number; username: string; email?: string; noms?: string; prenoms?: string; contact_1?: string };
}

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface Payment {
  code: number;
  reference: string;
  objet: 'ABONNEMENT' | 'INTENTION';
  montant: number;
  devise: string;
  operateur: 'MTN' | 'ORANGE';
  telephone?: string;
  statut: 'EN_ATTENTE' | 'REUSSI' | 'ECHOUE';
  reference_operateur?: string;
  message?: string;
  date_creation: string;
  formule?: SubscriptionPlan | null;
  unite?: { code: number; libelle: string } | null;
  utilisateur?: { code: number; username: string; email?: string; noms?: string; prenoms?: string } | null;
}

export interface PaymentsResponse extends Paginated<Payment> {
  summary: { total_encaisse: number; en_attente: number };
  simulation: boolean;
}

export async function getAllPlans() {
  const { data } = await apiClient.get<SubscriptionPlan[]>('/subscriptions/plans/all');
  return data;
}

export async function createPlan(plan: PlanInput) {
  const { data } = await apiClient.post<SubscriptionPlan>('/subscriptions/plans', plan);
  return data;
}

export async function updatePlan(code: number, plan: Partial<PlanInput>) {
  const { data } = await apiClient.patch<SubscriptionPlan>(`/subscriptions/plans/${code}`, plan);
  return data;
}

export async function getSubscriptions(params: {
  code_unite_ecclesiale?: number;
  statut?: string;
  page?: number;
  limit?: number;
}) {
  const { data } = await apiClient.get<Paginated<Subscription>>('/subscriptions', { params });
  return data;
}

export async function getSubscriptionStats() {
  const { data } = await apiClient.get<{ actifs: number; expires: number; gratuits: number }>(
    '/subscriptions/stats',
  );
  return data;
}

export async function getPayments(params: {
  statut?: string;
  objet?: string;
  operateur?: string;
  page?: number;
  limit?: number;
}) {
  const { data } = await apiClient.get<PaymentsResponse>('/payments', { params });
  return data;
}
