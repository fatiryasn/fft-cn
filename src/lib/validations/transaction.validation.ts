import type {
  TransactionPurpose,
  CreateTransactionInput,
  UpdateTransactionInput,
  TransactionEntryInput,
  TransactionFormErrors,
} from "@/lib/types/transaction.type";

export const TRANSACTION_NOTE_MAX_LENGTH = 300;
export const TRANSACTION_PURPOSES: readonly TransactionPurpose[] = [
  "income",
  "expense",
  "account_transfer",
];

/*
    FIELD VALIDATORS   
*/
//purpose
export function validateTransactionPurpose(
  purpose: TransactionPurpose | string | null | undefined,
): string | undefined {
  if (!purpose) return "Tipe transaksi harus dipilih";
  if (!(TRANSACTION_PURPOSES as readonly string[]).includes(purpose)) {
    return "Tipe transaksi tidak valid";
  }
  return undefined;
}

//note
export function validateTransactionNote(
  note: string | null | undefined,
): string | undefined {
  if (note == null) return undefined;
  if (note.length > TRANSACTION_NOTE_MAX_LENGTH) {
    return `Keterangan maksimal ${TRANSACTION_NOTE_MAX_LENGTH} karakter`;
  }
  return undefined;
}

//date
export function validateTransactionDate(
  date: string | null | undefined,
): string | undefined {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return "Format tanggal tidak valid";
  }
  if (isNaN(Date.parse(date))) {
    return "Tanggal transaksi tidak valid";
  }
  return undefined;
}

//time
export function validateTransactionTime(
  time: string | null | undefined,
): string | undefined {
  if (time == null) return undefined;
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(time)) {
    return "Format waktu tidak valid";
  }
  return undefined;
}

//entries
export function validateTransactionEntriesShape(
  entries: TransactionEntryInput[] | null | undefined,
): string | undefined {
  if (!Array.isArray(entries) || entries.length === 0) {
    return "Minimal satu akun harus diisi";
  }
  for (const entry of entries) {
    if (!entry.account_id) return "Akun harus dipilih";
    if (
      typeof entry.amount !== "number" ||
      isNaN(entry.amount) ||
      entry.amount <= 0
    ) {
      return "Nominal harus lebih dari 0";
    }
  }
  return undefined;
}

//entries (purpose-specific)
export function validateTransactionEntriesForPurpose(
  purpose: TransactionPurpose,
  entries: TransactionEntryInput[],
  categoryId: string | null | undefined,
): Partial<TransactionFormErrors> {
  const errors: Partial<TransactionFormErrors> = {};

  if (purpose === "account_transfer") {
    if (entries.length !== 2) {
      errors.entries = "Relokasi membutuhkan akun sumber dan tujuan";
    } else if (entries[0].account_id === entries[1].account_id) {
      errors.entries = "Akun sumber dan tujuan harus berbeda";
    }
    if (categoryId) {
      errors.category_id = "Relokasi tidak memerlukan kategori";
    }
  } else {
    const accountIds = entries.map((e) => e.account_id);
    if (new Set(accountIds).size !== accountIds.length) {
      errors.entries = "Akun tidak boleh duplikat dalam satu transaksi";
    }
    if (!categoryId) {
      errors.category_id = "Kategori harus dipilih";
    }
  }

  return errors;
}

/*
    ACTION VALIDATORS
*/
export interface ValidatedTransactionCreate {
  purpose: TransactionPurpose;
  category_id: string | null;
  note: string | null;
  transaction_date: string;
  transaction_time: string | null;
  entries: TransactionEntryInput[];
  attachments: File[];
}

//create transaction
export function validateCreateTransaction(
  input: CreateTransactionInput,
):
  | { valid: true; data: ValidatedTransactionCreate }
  | { valid: false; errors: TransactionFormErrors } {
  const errors: TransactionFormErrors = {};

  const purposeError = validateTransactionPurpose(input.purpose);
  if (purposeError) errors.purpose = purposeError;

  const noteError = validateTransactionNote(input.note);
  if (noteError) errors.note = noteError;

  const dateError = validateTransactionDate(input.transaction_date);
  if (dateError) errors.transaction_date = dateError;

  const timeError = validateTransactionTime(input.transaction_time);
  if (timeError) errors.transaction_time = timeError;

  const entriesShapeError = validateTransactionEntriesShape(input.entries);
  if (entriesShapeError) errors.entries = entriesShapeError;

  if (!purposeError && !entriesShapeError && input.purpose) {
    const purposeErrors = validateTransactionEntriesForPurpose(
      input.purpose as TransactionPurpose,
      input.entries,
      input.category_id,
    );
    Object.assign(errors, purposeErrors);
  }

  if (Object.keys(errors).length > 0) return { valid: false, errors };

  const purpose = input.purpose as TransactionPurpose;
  const isTransfer = purpose === "account_transfer";

  return {
    valid: true,
    data: {
      purpose,
      category_id: isTransfer ? null : (input.category_id ?? null),
      note: input.note ?? null,
      transaction_date: input.transaction_date,
      transaction_time: input.transaction_time ?? null,
      entries: input.entries,
      attachments: input.attachments ?? [],
    },
  };
}

export interface ValidatedTransactionUpdate {
  note?: string;
  transaction_date?: string;
  transaction_time?: string | null;
  category_id?: string | null;
}

//update transaction
export function validateUpdateTransaction(
  input: UpdateTransactionInput,
):
  | { valid: true; data: ValidatedTransactionUpdate }
  | { valid: false; errors: TransactionFormErrors; reason?: "no_changes" } {
  const errors: TransactionFormErrors = {};

  const hasChanges =
    input.note !== undefined ||
    input.transaction_date !== undefined ||
    input.transaction_time !== undefined ||
    input.category_id !== undefined;

  if (!hasChanges) return { valid: false, errors, reason: "no_changes" };

  if (input.note !== undefined) {
    const e = validateTransactionNote(input.note);
    if (e) errors.note = e;
  }
  if (input.transaction_date !== undefined) {
    const e = validateTransactionDate(input.transaction_date);
    if (e) errors.transaction_date = e;
  }
  if (input.transaction_time !== undefined) {
    const e = validateTransactionTime(input.transaction_time);
    if (e) errors.transaction_time = e;
  }

  if (Object.keys(errors).length > 0) return { valid: false, errors };

  const data: ValidatedTransactionUpdate = {};
  if (input.note !== undefined) data.note = input.note;
  if (input.transaction_date !== undefined)
    data.transaction_date = input.transaction_date;
  if (input.transaction_time !== undefined)
    data.transaction_time = input.transaction_time;
  if (input.category_id !== undefined) data.category_id = input.category_id;

  return { valid: true, data };
}

//RETURN ERROR
export function getFirstTransactionError(
  errors: TransactionFormErrors,
): string | undefined {
  return (
    errors.purpose ??
    errors.note ??
    errors.transaction_date ??
    errors.transaction_time ??
    errors.entries ??
    errors.category_id
  );
}
