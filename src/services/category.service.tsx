"use server";

import { redirect } from "next/navigation";
import { requireUser } from "./auth.service";
import { createClient } from "@/lib/supabase/server";
import { RECOMMENDED_CATEGORIES } from "@/lib/constants/recommended-categories";
import {
  validateCreateCategory,
  validateUpdateCategory,
  getFirstCategoryError,
} from "@/lib/validations/category.validation";
import type {
  Category,
  CreateCategoryInput,
  GetCategoryParams,
  UpdateCategoryInput,
} from "@/lib/types/category.type";

//GET CATEGORIES
export async function getCategories(params: GetCategoryParams) {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  const { search = "", type = "semua", page = 1, itemsPerPage = 5 } = params;

  let query = supabase
    .from("categories")
    .select("*", { count: "exact" })
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (search) query = query.ilike("name", `%${search}%`);
  if (type !== "semua") query = query.eq("type", type);

  const from = (page - 1) * itemsPerPage;
  const to = from + itemsPerPage - 1;
  const { data: categories, count, error } = await query.range(from, to);

  if (error) return { error: error.message };

  return {
    categories: categories ?? [],
    totalCount: count ?? 0,
  };
}

//GET CATEGORY SUMMARY
export async function getCategorySummary() {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  const [incomeResult, expenseResult] = await Promise.all([
    supabase
      .from("categories")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("type", "income"),
    supabase
      .from("categories")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("type", "expense"),
  ]);

  return {
    incomeCount: incomeResult.count ?? 0,
    expenseCount: expenseResult.count ?? 0,
  };
}

//CREATE CATEGORY
export async function createCategory(input: CreateCategoryInput) {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  const { valid, errors } = validateCreateCategory(input);
  if (!valid) return { error: getFirstCategoryError(errors) };

  const trimmedName = input.name.trim();
  const trimmedDescription = input.description?.trim() || null;

  const { error } = await supabase.from("categories").insert({
    name: trimmedName,
    type: input.type,
    description: trimmedDescription,
    user_id: user.id,
  });

  if (error) return { error: error.message };

  return { success: true, name: trimmedName };
}

//CREATE RECOMMENDED CATEGORIES
export async function createRecommendedCategories() {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  // Count existing categories for this user
  const { count, error: countError } = await supabase
    .from("categories")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  if (countError) return { error: countError.message };

  // Only allowed when the user has zero categories.
  if ((count ?? 0) > 0) {
    return {
      error:
        "Rekomendasi kategori hanya bisa ditambahkan saat belum ada kategori",
    };
  }

  // Defensive: validate the constant catalogue too, so bad data in
  // recommended-categories.ts doesn't slip into the DB.
  const invalid = RECOMMENDED_CATEGORIES.find((c) => {
    const { valid } = validateCreateCategory(c);
    return !valid;
  });
  if (invalid) {
    return { error: `Data kategori rekomendasi tidak valid: ${invalid.name}` };
  }

  const payload = RECOMMENDED_CATEGORIES.map((c) => ({
    user_id: user.id,
    name: c.name.trim(),
    type: c.type,
    description: c.description?.trim() || null,
  }));

  const { error: insertError } = await supabase
    .from("categories")
    .insert(payload);

  if (insertError) return { error: insertError.message };

  return { success: true, created: payload.length };
}

//GET CATEGORY BY ID
export async function getCategoryById(id: string) {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error) return { error: error.message };
  return { category: data as Category };
}

//UPDATE CATEGORY
export async function updateCategory(id: string, input: UpdateCategoryInput) {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  const { valid, errors, hasChanges } = validateUpdateCategory(input);
  if (!hasChanges) return { error: "Tidak ada perubahan yang dikirim" };
  if (!valid) return { error: getFirstCategoryError(errors) };

  // Build the update payload with trimmed strings.
  const payload: Record<string, unknown> = {};
  if (input.name !== undefined) payload.name = input.name.trim();
  if (input.type !== undefined) payload.type = input.type;
  if (input.description !== undefined) {
    payload.description = input.description.trim() || null;
  }

  const { error } = await supabase
    .from("categories")
    .update(payload)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  return { success: true };
}

//DELETE CATEGORY
export async function deleteCategory(id: string) {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  return { success: true };
}
