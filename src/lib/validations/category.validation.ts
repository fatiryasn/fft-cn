import type {
  CategoryFormErrors,
  CreateCategoryFormData,
  UpdateCategoryFormData,
} from "@/lib/types/category.type";

export const CATEGORY_NAME_MIN_LENGTH = 3;
export const CATEGORY_NAME_MAX_LENGTH = 100;
export const CATEGORY_DESCRIPTION_MAX_LENGTH = 300;

/*
    FIELD VALIDATORS
*/
//category name
export function validateCategoryName(name: string): string | undefined {
  const trimmed = name.trim();
  if (
    !trimmed ||
    trimmed.length < CATEGORY_NAME_MIN_LENGTH ||
    trimmed.length > CATEGORY_NAME_MAX_LENGTH
  ) {
    return `Nama kategori harus ${CATEGORY_NAME_MIN_LENGTH} - ${CATEGORY_NAME_MAX_LENGTH} karakter`;
  }
  return undefined;
}

//category type
export function validateCategoryType(
  type: string | null | undefined,
): string | undefined {
  if (!type) return "Pilih tipe kategori";
  if (type !== "income" && type !== "expense")
    return "Tipe kategori tidak valid";
  return undefined;
}

//category description
export function validateCategoryDescription(
  description: string | null | undefined,
): string | undefined {
  if (description == null) return undefined;
  if (description.length > CATEGORY_DESCRIPTION_MAX_LENGTH) {
    return `Deskripsi maksimal ${CATEGORY_DESCRIPTION_MAX_LENGTH} karakter`;
  }
  return undefined;
}

/*
    ACTION VALIDATORS
*/
//create category
export function validateCreateCategory(input: CreateCategoryFormData): {
  errors: CategoryFormErrors;
  valid: boolean;
} {
  const errors: CategoryFormErrors = {};

  const nameError = validateCategoryName(input.name);
  if (nameError) errors.name = nameError;

  const typeError = validateCategoryType(input.type);
  if (typeError) errors.type = typeError;

  const descError = validateCategoryDescription(input.description);
  if (descError) errors.description = descError;

  return { errors, valid: Object.keys(errors).length === 0 };
}

//update category
export function validateUpdateCategory(input: UpdateCategoryFormData): {
  errors: CategoryFormErrors;
  valid: boolean;
  hasChanges: boolean;
} {
  const errors: CategoryFormErrors = {};

  const hasChanges =
    input.name !== undefined ||
    input.type !== undefined ||
    input.description !== undefined;

  if (input.name !== undefined) {
    const nameError = validateCategoryName(input.name);
    if (nameError) errors.name = nameError;
  }

  if (input.type !== undefined) {
    const typeError = validateCategoryType(input.type);
    if (typeError) errors.type = typeError;
  }

  if (input.description !== undefined) {
    const descError = validateCategoryDescription(input.description);
    if (descError) errors.description = descError;
  }

  return {
    errors,
    valid: hasChanges && Object.keys(errors).length === 0,
    hasChanges,
  };
}

//RETURN ERROR
export function getFirstCategoryError(
  errors: CategoryFormErrors,
): string | undefined {
  return errors.name ?? errors.type ?? errors.description;
}
