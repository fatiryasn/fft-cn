"use client";

import { useEffect, useState, useCallback, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  FaEdit,
  FaTrashAlt,
  FaCheckCircle,
  FaSave,
  FaTimes,
  FaMoneyBillWave,
  FaWallet,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";
import Swal from "sweetalert2";
import { enqueueSnackbar } from "notistack";
import {
  getAccountById,
  getAccountTransactions,
  updateAccount,
  deleteAccount,
} from "@/services/account.service";
import Spinner from "@/components/shared/Spinner";
import { getAccountTypeBadge } from "@/lib/utils/account.util";
import { validateUpdateAccount } from "@/lib/validations/account.validation";
import { formatDate, formatRupiah } from "@/lib/utils/common.util";
import type {
  Account,
  AccountFormErrors,
  AccountType,
  AccountTransaction,
} from "@/lib/types/account.type";
import { useTitle } from "@/context/TitleContext";
import LoadingState from "@/components/shared/LoadingState";
import FieldError from "@/components/shared/FieldError";
import { getTransactionPurposeBadge } from "@/lib/utils/transaction.util";

const ACTIVITY_ITEMS_PER_PAGE = 10;

const AkunDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { setTitle } = useTitle();

  //STATES — account
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  //STATES — edit
  const [isEditing, setIsEditing] = useState(false);
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState<AccountType>("cash");
  const [editErrors, setEditErrors] = useState<AccountFormErrors>({});

  const [isSaving, startSaving] = useTransition();
  const [isDeleting, startDeleting] = useTransition();

  //STATES — activity
  const [activityPage, setActivityPage] = useState(1);
  const [transactions, setTransactions] = useState<AccountTransaction[]>([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [isLoadingActivity, startLoadingActivity] = useTransition();

  //DETECT CHANGES
  const hasChanges = useCallback(() => {
    if (!account) return false;
    return formName !== account.name || formType !== account.type;
  }, [formName, formType, account]);

  //get account by id
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const result = await getAccountById(id);
      if ("error" in result) {
        setFetchError(result.error || "Terjadi Kesalahan");
      } else {
        setAccount(result.account);
        setFormName(result.account.name);
        setFormType(result.account.type);
        setTitle(`Akun Keuangan | ${result.account.name}`);
      }
      setLoading(false);
    };
    fetchData();

    return () => {
      setTitle("Akun Keuangan");
    };
  }, [id, setTitle]);

  //get account transactions
  const fetchActivity = useCallback(
    (pageNum: number) => {
      startLoadingActivity(async () => {
        const result = await getAccountTransactions({
          accountId: id,
          page: pageNum,
          itemsPerPage: ACTIVITY_ITEMS_PER_PAGE,
        });

        if ("error" in result && result.error) {
          setActivityError(result.error);
          return;
        }

        setTransactions(result.transactions ?? []);
        setActivityTotal(result.totalCount ?? 0);
        setActivityError(null);
      });
    },
    [id],
  );

  useEffect(() => {
    if (!account?.id) return;
    fetchActivity(activityPage);
  }, [account?.id, activityPage, fetchActivity]);

  //edit mode
  const handleEdit = () => {
    if (account) {
      setFormName(account.name);
      setFormType(account.type);
      setEditErrors({});
      setIsEditing(true);
    }
  };

  //cancel edit
  const handleCancel = () => {
    setIsEditing(false);
    setEditErrors({});
    if (account) {
      setFormName(account.name);
      setFormType(account.type);
    }
  };

  //save
  const handleSave = () => {
    const { valid, errors } = validateUpdateAccount({
      name: formName,
      type: formType,
    });

    setEditErrors(errors);
    if (!valid) return;

    startSaving(async () => {
      const result = await updateAccount(id, {
        name: formName.trim(),
        type: formType,
      });

      if (result.error) {
        enqueueSnackbar(result.error, { variant: "error" });
        return;
      }

      enqueueSnackbar("Akun berhasil diperbarui", { variant: "success" });
      setAccount((prev) =>
        prev
          ? {
              ...prev,
              name: formName.trim(),
              type: formType,
              updated_at: new Date().toISOString(),
            }
          : null,
      );
      setIsEditing(false);
    });
  };

  //delete
  const handleDelete = () => {
    Swal.fire({
      title: "Hapus akun?",
      text: "Semua transaksi yang terkait dengan akun ini akan ikut terhapus. Tindakan ini tidak dapat dibatalkan.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Ya, hapus",
      cancelButtonText: "Batal",
    }).then((result) => {
      if (result.isConfirmed) {
        startDeleting(async () => {
          const res = await deleteAccount(id);
          if (res.error) {
            enqueueSnackbar(res.error, { variant: "error" });
            return;
          }
          enqueueSnackbar("Akun berhasil dihapus", { variant: "success" });
          router.push("/app/settings/akun-keuangan");
        });
      }
    });
  };

  //LOADING / ERROR
  if (loading) {
    return <LoadingState />;
  }
  if (fetchError || !account) {
    return (
      <div className="text-center py-20 text-red-500">
        {fetchError || "Akun tidak ditemukan."}
        <br />
        <button
          onClick={() => router.back()}
          className="mt-4 text-blue-600 underline"
        >
          Kembali
        </button>
      </div>
    );
  }

  const totalPages = Math.max(
    1,
    Math.ceil(activityTotal / ACTIVITY_ITEMS_PER_PAGE),
  );

  return (
    <div className="mx-auto space-y-6">
      {/* BASIC INFO */}
      <div className="bg-surface border border-gray-200 shadow rounded-xl p-4 sm:p-6 space-y-6">
        <h3 className="md:text-lg font-semibold text-gray-800">
          {isEditing ? "Edit Akun" : "Detail Akun"}
        </h3>

        {/* name */}
        <div>
          <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">
            Nama Akun
          </label>
          {isEditing ? (
            <>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                minLength={3}
                maxLength={100}
                className={`w-full px-3 md:px-4 py-2 border shadow rounded-lg focus:outline-none text-sm md:text-base ${
                  editErrors.name ? "border-red-400" : "border-gray-200"
                }`}
              />
              {editErrors.name && (
                <FieldError message={editErrors.name} className="pt-1" />
              )}
            </>
          ) : (
            <p className="text-base md:text-lg font-semibold text-gray-900 font-lexend">
              {account.name}
            </p>
          )}
        </div>

        {/* tipe */}
        <div>
          <span className="block text-xs md:text-sm font-medium text-gray-700 mb-1 md:mb-2">
            Tipe Akun
          </span>
          {isEditing ? (
            <>
              <div className="flex gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setFormType("cash")}
                  className={`relative flex items-center justify-center gap-2 flex-1 px-3 sm:px-4 py-2 rounded-lg border shadow text-xs sm:text-sm font-medium transition ${
                    formType === "cash"
                      ? "bg-secondary text-white border-secondary"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <FaCheckCircle
                    className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${
                      formType === "cash" ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  <FaMoneyBillWave className="text-xs sm:text-base" />
                  Cash
                </button>
                <button
                  type="button"
                  onClick={() => setFormType("cashless")}
                  className={`relative flex items-center justify-center gap-2 flex-1 px-3 sm:px-4 py-2 rounded-lg border text-xs sm:text-sm font-medium transition ${
                    formType === "cashless"
                      ? "bg-secondary text-white border-secondary"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <FaCheckCircle
                    className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${
                      formType === "cashless" ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  <FaWallet className="text-xs sm:text-base" />
                  Cashless
                </button>
              </div>
              {editErrors.type && (
                <FieldError message={editErrors.type} className="pt-1" />
              )}
            </>
          ) : (
            <div className="inline-block">
              {getAccountTypeBadge(account.type, "text-xs md:text-sm")}
            </div>
          )}
        </div>

        {/* init balance */}
        <div>
          <span className="block text-xs md:text-sm font-medium text-gray-700 mb-1">
            Saldo Awal
          </span>
          <p className="text-sm md:text-base font-medium text-gray-900 font-lexend">
            {formatRupiah(account.initial_balance)}
          </p>
        </div>

        {/* current balance */}
        <div>
          <span className="block text-xs md:text-sm font-medium text-gray-700 mb-1">
            Saldo Saat Ini
          </span>
          <p className="text-sm md:text-base font-semibold font-lexend">
            {formatRupiah(account.current_balance)}
          </p>
        </div>

        {/* system timestamps */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="block text-xs md:text-sm font-medium text-gray-700 mb-1">
              Tanggal Dibuat
            </span>
            <p className="text-sm text-gray-900 font-lexend">
              {formatDate(account.created_at)}
            </p>
          </div>
          {account.updated_at && (
            <div>
              <span className="block text-xs md:text-sm font-medium text-gray-700 mb-1">
                Terakhir diperbarui
              </span>
              <p className="text-sm text-gray-900 font-lexend">
                {formatDate(account.updated_at)}
              </p>
            </div>
          )}
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex justify-end gap-2 sm:gap-3 mt-6">
          {!isEditing ? (
            <button
              onClick={handleEdit}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium text-xs md:text-sm"
            >
              <FaEdit /> Edit Akun
            </button>
          ) : (
            <>
              <button
                onClick={handleCancel}
                disabled={isSaving}
                className="flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 text-xs md:text-sm"
              >
                <FaTimes /> Batal
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving || !hasChanges()}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-secondary text-white rounded-lg hover:bg-secondary/90 disabled:opacity-50 text-xs md:text-sm"
              >
                {isSaving ? (
                  <>
                    <Spinner className="text-white" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <FaSave /> Simpan Perubahan
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* ACCOUNT ACTIVITY */}
      <div className="bg-surface border border-gray-200 shadow rounded-xl p-4 sm:p-6 space-y-4">
        <h3 className="md:text-lg font-semibold text-gray-800">
          Aktivitas Transaksi
        </h3>

        {activityError && (
          <div className="text-sm text-red-500">{activityError}</div>
        )}

        {transactions.length === 0 && !isLoadingActivity ? (
          <p className="text-sm text-gray-500 py-6 text-center">
            Belum ada transaksi untuk akun ini.
          </p>
        ) : (
          <>
            <div
              className={`overflow-x-auto transition-opacity ${
                isLoadingActivity ? "opacity-50" : ""
              }`}
            >
              <table className="w-full text-xs md:text-sm">
                <thead>
                  <tr className="px-4 text-left text-secondary border-b border-gray-200 bg-secondary/5 font-medium">
                    <th className="px-3 py-2">Tanggal</th>
                    <th className="px-3 py-2">Kode</th>
                    <th className="px-3 py-2">Tipe</th>
                    <th className="px-3 py-2">Keterangan</th>
                    <th className="px-3 py-2">Nominal</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => {
                    const isNegative = tx.signed_amount < 0;
                    return (
                      <tr
                        key={tx.transaction_id}
                        onClick={() =>
                          router.push(`/app/transaksi/${tx.transaction_id}`)
                        }
                        className="border-b border-gray-100 hover:bg-secondary/5 cursor-pointer transition"
                      >
                        <td className="p-3 whitespace-nowrap">
                          {formatDate(tx.transaction_date, false)}{" "}
                          {tx.transaction_time &&
                            ` - ${tx.transaction_time?.slice(0, 5)}`}
                        </td>
                        <td className="p-3 font-lexend text-gray-700 whitespace-nowrap">
                          {tx.code}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {getTransactionPurposeBadge(
                            tx.purpose,
                            "text-xs",
                          )}
                        </td>
                        <td className="p-3 text-gray-700 max-w-xs truncate">
                          {tx.note || <span className="text-gray-400">-</span>}
                        </td>
                        <td
                          className={`p-3 font-lexend font-semibold whitespace-nowrap ${
                            isNegative ? "text-red-600" : "text-green-600"
                          }`}
                        >
                          {isNegative ? "-" : "+"}
                          {formatRupiah(Math.abs(tx.signed_amount))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {isLoadingActivity && transactions.length === 0 && (
              <div className="py-10 flex justify-center">
                <Spinner className="text-gray-500" />
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-gray-600">
                  Halaman {activityPage} dari {totalPages} · {activityTotal}{" "}
                  transaksi
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                    disabled={activityPage <= 1 || isLoadingActivity}
                    className="p-2 rounded border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                    aria-label="Halaman sebelumnya"
                  >
                    <FaChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() =>
                      setActivityPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={activityPage >= totalPages || isLoadingActivity}
                    className="p-2 rounded border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                    aria-label="Halaman berikutnya"
                  >
                    <FaChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* DANGER ZONE */}
      <div className="bg-surface border border-red-200 shadow rounded-xl p-4 sm:p-6">
        <h3 className="text-red-600 font-semibold mb-2 flex items-center gap-2 text-sm md:text-base">
          <FaTrashAlt /> Danger Zone
        </h3>
        <p className="text-xs sm:text-sm text-gray-600 mb-4">
          Menghapus akun ini akan menghapus semua transaksi yang terkait.
          Tindakan ini tidak dapat dibatalkan.
        </p>
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="px-4 sm:px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50 flex items-center justify-center gap-2 text-xs md:text-sm"
        >
          {isDeleting ? (
            <>
              <Spinner className="text-white" /> Menghapus...
            </>
          ) : (
            <>
              <FaTrashAlt /> Hapus Akun
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default AkunDetailPage;
