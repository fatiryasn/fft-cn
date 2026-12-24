import type { BaseEntity } from "./common.type";
import type { TransactionPurpose } from "./transaction.type";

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

/** Account transaction history */
export interface AccountTransaction {
  transaction_id: string;
  code: string;
  purpose: TransactionPurpose;
  note: string | null;
  signed_amount: number;
  transaction_date: string;
  transaction_time: string | null;
  created_at: string;
}
export interface GetAccountTransactionsParams {
  accountId: string;
  page?: number;
  itemsPerPage?: number;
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
