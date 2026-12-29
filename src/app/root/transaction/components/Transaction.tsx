"use client";
import dayjs from "dayjs";
import { Wallet } from "lucide-react";
import { PageHeader } from "@/components/Ui/PageHeader";
import { TransactionModal } from "./TransactionModal";
import { useEffect, useMemo, useState } from "react";

import { DeleteModal } from "@/components/Modals/DeleteModal";
import {
  addTransaction,
  deleteTransaction,
  getTransactions,
  Transaction,
  TransactionInput,
  updateTransaction,
} from "@/services/transaction";
import { useFinance } from "@/context/financeContext";
import { TransactionTile } from "./TransactionTile";

interface TransactionDataType {
  add: boolean;
  delete: string | false;
  edit: Transaction | false;
}

const ModalData: TransactionDataType = {
  add: false,
  delete: false,
  edit: false,
};

// Newest first, matching getTransactions()' default order - keeps the
// list consistent after an add/edit without re-reading the database.
const byDateDesc = (a: Transaction, b: Transaction) =>
  b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

export const Transactions = () => {
  const [open, setOpen] = useState<TransactionDataType>(ModalData);
  const [transactionData, setTransactionData] = useState<Transaction[]>([]);
  const { refreshFinance } = useFinance();

  useEffect(() => {
    getTransactions()
      .then(setTransactionData)
      .catch((e: unknown) => console.error(e));
  }, []);

  const onClose = (type: "add" | "edit" | "delete") => {
    setOpen({ ...open, [type]: false });
  };

  const onOpen = (
    type: "edit" | "delete",
    data: Transaction | string,
  ) => {
    setOpen({ ...open, [type]: data });
  };

  const onSubmit = (data: TransactionInput) => {
    addTransaction(data)
      .then((res: Transaction) => {
        setTransactionData((prev) => [...prev, res].sort(byDateDesc));
        refreshFinance();
      })
      .catch((e: unknown) => console.error(e));
  };

  const onDelete = () => {
    const id = open.delete;
    if (!id) return;

    deleteTransaction(id)
      .then(() => {
        setTransactionData((prev) => prev.filter((t) => t.id !== id));
        refreshFinance();
      })
      .catch((e: unknown) => console.error(e));
  };

  const onEdit = (data: TransactionInput) => {
    if (!open.edit) return;

    updateTransaction(open.edit.id, data)
      .then((res) => {
        if (!res) return;

        setTransactionData((prev) =>
          prev.map((t) => (t.id === res.id ? res : t)).sort(byDateDesc),
        );
        refreshFinance();
      })
      .catch((e: unknown) => console.error(e));
  };

  const modalOpen = open.add || open.edit !== false;

  // Already sorted newest first, so consecutive runs share a date.
  const groups = useMemo(() => {
    const result: { date: string; items: Transaction[] }[] = [];

    for (const transaction of transactionData) {
      const last = result[result.length - 1];

      if (last && last.date === transaction.date) {
        last.items.push(transaction);
      } else {
        result.push({ date: transaction.date, items: [transaction] });
      }
    }

    return result;
  }, [transactionData]);

  const dayLabel = (date: string) => {
    const today = dayjs();

    if (date === today.format("YYYY-MM-DD")) return "Today";
    if (date === today.subtract(1, "day").format("YYYY-MM-DD")) return "Yesterday";

    return dayjs(date).format(
      dayjs(date).year() === today.year() ? "ddd, D MMM" : "D MMM YYYY",
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        subtitle={`${transactionData.length} ${transactionData.length === 1 ? "entry" : "entries"}`}
        actionLabel="Add"
        onAction={() => setOpen({ ...open, add: true })}
      />

      {transactionData.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Wallet size={22} />
          </span>
          <div>
            <p className="text-primary">No transactions yet</p>
            <p className="text-sm text-muted">Tap Add to log your first one</p>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.date} className="space-y-2">
              <h2 className="px-1 text-xs font-medium uppercase tracking-wider text-muted">
                {dayLabel(group.date)}
              </h2>
              {group.items.map((transaction) => (
                <TransactionTile
                  key={transaction.id}
                  data={transaction}
                  onOpen={onOpen}
                />
              ))}
            </section>
          ))}
        </div>
      )}
      {/* Mounted only while open so its form state is seeded fresh each time */}
      {modalOpen && (
        <TransactionModal
          data={open.edit}
          close={() => (open.edit !== false ? onClose("edit") : onClose("add"))}
          onSubmit={open.edit !== false ? onEdit : onSubmit}
        />
      )}
      <DeleteModal
        onSubmit={onDelete}
        open={open.delete !== false}
        close={() => onClose("delete")}
      />
    </div>
  );
};
