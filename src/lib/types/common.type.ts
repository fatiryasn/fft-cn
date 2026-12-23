/**
 * Shared type primitives used across domains.
 */

/** Base fields every persisted entity row has. */
export interface BaseEntity {
  id: string;
  user_id: string;
  created_at: string;
  updated_at?: string;
}

