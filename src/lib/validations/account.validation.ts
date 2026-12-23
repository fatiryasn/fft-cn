import {
  AccountFormErrors,
  CreateAccountFormData,
  UpdateAccountFormData,
} from "../types/account.type";

export const ACCOUNT_NAME_MIN_LENGTH = 3;
export const ACCOUNT_NAME_MAX_LENGTH = 100;

/*
    FIELD VALIDATORS
*/
//account name
export function validateAccountName(name: string): string | undefined {
  const trimmed = name.trim();
  if (
    !trimmed ||
    trimmed.length < ACCOUNT_NAME_MIN_LENGTH ||
    trimmed.length > ACCOUNT_NAME_MAX_LENGTH
  ) {
    return `Nama akun harus ${ACCOUNT_NAME_MIN_LENGTH} - ${ACCOUNT_NAME_MAX_LENGTH} karakter`;
  }
  return undefined;
}

//account type
export function validateAccountType(
  type: string | null | undefined,
): string | undefined {
  if (!type) return "Pilih tipe akun";
  if (type !== "cash" && type !== "cashless") return "Tipe akun tidak valid";
  return undefined;
}

//initial balance
export function validateInitialBalance(
  value: number | string,
): string | undefined {
  const amount = typeof value === "string" ? parseFloat(value) : value;
  if (typeof amount !== "number" || Number.isNaN(amount)) {
    return "Saldo awal tidak valid";
  }
  return undefined;
}

/* 
    ACTION VALIDATORS
*/
//create account
export function validateCreateAccount(input: CreateAccountFormData): {
  errors: AccountFormErrors;
  valid: boolean;
} {
  const errors: AccountFormErrors = {};

  const nameError = validateAccountName(input.name);
  if (nameError) errors.name = nameError;

  const typeError = validateAccountType(input.type);
  if (typeError) errors.type = typeError;

  const balanceError = validateInitialBalance(input.initial_balance);
  if (balanceError) errors.initial_balance = balanceError;

  return { errors, valid: Object.keys(errors).length === 0 };
}

//update account
export function validateUpdateAccount(input: UpdateAccountFormData): {
  errors: AccountFormErrors;
  valid: boolean;
} {
  const errors: AccountFormErrors = {};

  if (input.name !== undefined) {
    const nameError = validateAccountName(input.name);
    if (nameError) errors.name = nameError;
  }

  if (input.type !== undefined) {
    const typeError = validateAccountType(input.type);
    if (typeError) errors.type = typeError;
  }

  return { errors, valid: Object.keys(errors).length === 0 };
}

//RETURN ERROR
export function getFirstError(errors: AccountFormErrors): string | undefined {
  return errors.name ?? errors.type ?? errors.initial_balance;
}
