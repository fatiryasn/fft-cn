import type { BaseEntity } from "./common.type";

export type AccountType = "cash" | "cashless";

/** Persisted account row */
export interface Account extends BaseEntity {
  name: string;
  type: AccountType;
  initial_balance: number;
  current_balance: number;
}

/** Strict service inputs */
export interface CreateAccountInput {
  name: string;
  type: AccountType;
  initial_balance: number;
}
export interface UpdateAccountInput {
  name?: string;
  type?: AccountType;
}

/** Loose form-side inputs */
export interface CreateAccountFormData {
  name: string;
  type: AccountType | string | null | undefined;
  initial_balance: number | string;
}
export interface UpdateAccountFormData {
  name?: string;
  type?: AccountType | string;
}

/** Per-field error shape */
export interface AccountFormErrors {
  name?: string;
  type?: string;
  initial_balance?: string;
}

/*
  PARAMS
*/
export interface GetAccountParams {
  search?: string;
  type?: string;
  page?: number;
  itemsPerPage?: number;
}
