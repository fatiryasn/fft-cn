import { BaseEntity } from "./common.type";

export type TransactionPurpose = "income" | "expense" | "account_transfer";
export type TransactionPurposeFilter = TransactionPurpose | "semua";

export interface TransactionFilters {
  purpose: TransactionPurposeFilter;
  categoryIds: string[];
  accountIds: string[];
  dateFrom: string | null;
  dateTo: string | null;
}
export const DEFAULT_TRANSACTION_FILTERS: TransactionFilters = {
  purpose: "semua",
  categoryIds: [],
  accountIds: [],
  dateFrom: null,
  dateTo: null,
};

/** Persisted category row */
export interface Transaction extends BaseEntity{
  purpose: TransactionPurpose;
  category_name: string | null;
  note: string | null;
  amount: number;
  transaction_date: string;
  transaction_time: string | null;
  code?: string;
}

export interface TransactionEntryInput {
  account_id: string;
  amount: number;
}

/** Shared filter fields */
export interface TransactionFilterParams {
  search?: string;
  purpose?: TransactionPurposeFilter;
  categoryIds?: string[];
  accountIds?: string[];
  dateFrom?: string | null;
  dateTo?: string | null;
}
export interface GetTransactionsParams extends TransactionFilterParams {
  page?: number;
  itemsPerPage?: number;
}
export interface GetPeriodicParams extends TransactionFilterParams {
  limit?: number;
  cursor?: string;
}

export interface CreateTransactionInput {
  purpose: TransactionPurpose | string | null | undefined;
  category_id?: string | null;
  note?: string | null;
  transaction_date: string;
  transaction_time?: string | null;
  entries: TransactionEntryInput[];
  attachments?: File[];
}
export interface UpdateTransactionInput {
  note?: string;
  transaction_date?: string;
  transaction_time?: string | null;
  category_id?: string | null;
}

/** Per-field error shape */
export interface TransactionFormErrors {
  purpose?: string;
  note?: string;
  transaction_date?: string;
  transaction_time?: string;
  entries?: string;
  category_id?: string;
}
