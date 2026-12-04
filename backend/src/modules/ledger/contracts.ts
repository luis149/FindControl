import type { AuthIdentity } from '../../auth/repository.js';
import type { MovementType, NewMovement } from './values.js';

export interface Category { id: string; name: string; type: MovementType; active: boolean; is_global: boolean }
export interface Movement extends NewMovement { id: string; created_at: string; updated_at: string }
export interface Page<T> { data: T[]; page: { next_cursor: string | null } }
export interface CategoryFilter { type?: MovementType; active?: boolean; limit: number; cursor?: string }
export interface MovementFilter {
  from?: string; to?: string; type?: MovementType; category_id?: string; q?: string; limit: number; cursor?: string;
}
export interface WriteResult { status: 200 | 201 | 204; body: { data: Movement } | null }
export interface LedgerBalance { income: string; expense: string; balance: string; currency: 'USD' }
export interface LedgerRepository {
  categories(identity: AuthIdentity, filter: CategoryFilter): Promise<Page<Category>>;
  createCategory(identity: AuthIdentity, input: { name: string; type: MovementType }): Promise<Category>;
  updateCategory(identity: AuthIdentity, id: string, patch: { name?: string; active?: boolean }): Promise<Category>;
  deleteCategory(identity: AuthIdentity, id: string): Promise<void>;
  reassignCategory(identity: AuthIdentity, key: string, hash: string, id: string, replacementId: string): Promise<void>;
  balance(identity: AuthIdentity): Promise<LedgerBalance>;
  movements(identity: AuthIdentity, filter: MovementFilter): Promise<Page<Movement>>;
  movement(identity: AuthIdentity, id: string): Promise<Movement>;
  writeMovement(identity: AuthIdentity, key: string, hash: string,
    operation: { method: 'POST'; input: NewMovement } | { method: 'PATCH'; id: string; patch: Partial<NewMovement> }
      | { method: 'DELETE'; id: string }): Promise<WriteResult>;
}
