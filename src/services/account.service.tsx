"use server";

import { redirect } from "next/navigation";
import { requireUser } from "./auth.service";
import { createClient } from "@/lib/supabase/server";
import {
  getFirstError,
  validateCreateAccount,
  validateUpdateAccount,
} from "@/lib/validations/account.validation";
import type {
  Account,
  AccountTransaction,
  CreateAccountInput,
  GetAccountParams,
  GetAccountTransactionsParams,
  UpdateAccountInput,
} from "@/lib/types/account.type";

//CREATE ACCOUNTS
export async function createAccount(input: CreateAccountInput) {
  const supabase = await createClient();

  const user = await requireUser();
  if (!user) redirect("/login");

  const { valid, errors } = validateCreateAccount(input);
  if (!valid) {
    return { error: getFirstError(errors) };
  }

  const { error } = await supabase.from("accounts").insert({
    name: input.name.trim(),
    type: input.type,
    initial_balance: input.initial_balance,
    user_id: user.id,
  });

  if (error) return { error: error.message };

  return { success: true, name: input.name.trim() };
}

//GET ACCOUNTS
export async function getAccounts(params: GetAccountParams) {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  const { search = "", type = "semua", page = 1, itemsPerPage = 5 } = params;

  let query = supabase
    .from("accounts_with_balance")
    .select("*", { count: "exact" })
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (search) query = query.ilike("name", `%${search}%`);
  if (type !== "semua") query = query.eq("type", type);

  const from = (page - 1) * itemsPerPage;
  const to = from + itemsPerPage - 1;
  const { data: accounts, count, error } = await query.range(from, to);

  if (error) return { error: error.message };

  return {
    accounts: accounts ?? [],
    totalCount: count ?? 0,
  };
}

//GET SUMMARY
export async function getAccountSummary() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [cashResult, cashlessResult] = await Promise.all([
    supabase
      .from("accounts")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("type", "cash"),
    supabase
      .from("accounts")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("type", "cashless"),
  ]);

  return {
    cashCount: cashResult.count ?? 0,
    cashlessCount: cashlessResult.count ?? 0,
  };
}

//GET ACCOUNT BY ID
export async function getAccountById(id: string) {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("accounts_with_balance")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error) return { error: error.message };
  return { account: data as Account };
}

// GET ACCOUNT TRANSACTIONS
export async function getAccountTransactions(
  params: GetAccountTransactionsParams,
) {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  const { accountId, page = 1, itemsPerPage = 10 } = params;

  const from = (page - 1) * itemsPerPage;
  const to = from + itemsPerPage - 1;

  const { data, count, error } = await supabase
    .from("transactions")
    .select(
      `
        id, code, purpose, note, transaction_date, transaction_time, created_at,
        transaction_entries!inner ( id, signed_amount, account_id )
      `,
      { count: "exact" },
    )
    .eq("user_id", user.id)
    .eq("transaction_entries.account_id", accountId)
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) return { error: error.message };

  const transactions: AccountTransaction[] = (data || []).map((t: any) => ({
    transaction_id: t.id,
    code: t.code,
    purpose: t.purpose,
    note: t.note,
    signed_amount: (t.transaction_entries || []).reduce(
      (sum: number, e: any) => sum + (e.signed_amount || 0),
      0,
    ),
    transaction_date: t.transaction_date,
    transaction_time: t.transaction_time,
    created_at: t.created_at,
  }));

  return { transactions, totalCount: count ?? 0 };
}

//UPDATE ACCOUNT
export async function updateAccount(id: string, input: UpdateAccountInput) {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  const { valid, errors } = validateUpdateAccount(input);
  if (!valid) {
    return { error: getFirstError(errors) };
  }

  const { error } = await supabase
    .from("accounts")
    .update({ ...input, ...(input.name ? { name: input.name.trim() } : {}) })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  return { success: true };
}

//DELETE ACCOUNT
export async function deleteAccount(id: string) {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("accounts")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23503") {
      return {
        error: "Akun tidak bisa dihapus karena masih digunakan di transaksi.",
      };
    }
    return { error: error.message };
  }

  return { success: true };
}