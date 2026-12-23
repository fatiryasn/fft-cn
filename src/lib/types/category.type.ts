import type { BaseEntity } from "./common.type";

export type CategoryType = "income" | "expense";

/** Persisted category row */
export interface Category extends BaseEntity {
  name: string;
  type: CategoryType;
  description: string | null;
}

/** Strict service inputs */
export interface CreateCategoryInput {
  name: string;
  type: CategoryType;
  description?: string;
}
export interface UpdateCategoryInput {
  name?: string;
  type?: CategoryType;
  description?: string;
}

/** Loose form-side inputs */
export interface CreateCategoryFormData {
  name: string;
  type: CategoryType | string | null | undefined;
  description?: string | null;
}
export interface UpdateCategoryFormData {
  name?: string;
  type?: CategoryType | string;
  description?: string | null;
}

/** Per-field error shape */
export interface CategoryFormErrors {
  name?: string;
  type?: string;
  description?: string;
}

/*
  PARAMS
*/
export interface GetCategoryParams {
  search?: string;
  type?: string;
  page?: number;
  itemsPerPage?: number;
}