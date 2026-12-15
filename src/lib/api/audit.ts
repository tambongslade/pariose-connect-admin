import { apiClient } from './client';

export interface Paged<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

/** One HTTP request received by the API (table journal_operations). */
export interface AuditOperation {
  code: string;
  date_operation: string;
  adresse_ip: string | null;
  code_utilisateur: number | null;
  identifiant: string | null;
  methode: string;
  url: string;
  statut: number;
  duree_ms: number | null;
  taille_reponse: number | null;
  user_agent: string | null;
  id_requete: string | null;
  nb_modifications: number;
}

/** One row created / changed / deleted in the database (table journal_modifications). */
export interface AuditModification {
  code: string;
  date_modification: string;
  nom_table: string;
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  code_ligne: string | null;
  colonnes_modifiees: string[] | null;
  anciennes_valeurs: Record<string, unknown> | null;
  nouvelles_valeurs: Record<string, unknown> | null;
  code_utilisateur: number | null;
  identifiant: string | null;
  adresse_ip: string | null;
  id_requete: string | null;
  methode: string | null;
  url: string | null;
}

export interface AuditFilters {
  page?: number;
  limit?: number;
  du?: string;
  au?: string;
  utilisateur?: number;
  id_requete?: string;
  // operations
  methode?: string;
  statut?: string;
  recherche?: string;
  ecritures?: 'true';
  // modifications
  table?: string;
  operation?: string;
  code_ligne?: string;
}

const clean = (f: AuditFilters) =>
  Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== ''));

export async function getAuditOperations(filters: AuditFilters): Promise<Paged<AuditOperation>> {
  const { data } = await apiClient.get('/audit/operations', { params: clean(filters) });
  return data;
}

export async function getAuditModifications(filters: AuditFilters): Promise<Paged<AuditModification>> {
  const { data } = await apiClient.get('/audit/modifications', { params: clean(filters) });
  return data;
}

export async function getAuditTables(): Promise<string[]> {
  const { data } = await apiClient.get('/audit/tables');
  return data;
}
