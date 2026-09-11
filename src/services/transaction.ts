import { getDb, persist } from "@/lib/db";
import { TransactionCategory } from "./category";

export type TransactionType = "income" | "expense";

export type Transaction = {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  note?: string;
  date: string;
  createdAt: string;
  updatedAt: string;
};

export type TransactionInput = {
  title: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  note?: string;
  date: string;
};

export type TransactionSortField =
  | "date"
  | "amount"
  | "title"
  | "category"
  | "createdAt";

export type TransactionSortOrder = "asc" | "desc";

export type TransactionFilters = {
  fromDate?: string;
  toDate?: string;
  type?: TransactionType;
  categoryId?: string;
  search?: string;

  sortBy?: TransactionSortField;
  sortOrder?: TransactionSortOrder;
};

async function readAll(): Promise<Transaction[]> {
  const db = await getDb();

  const { values } = await db.query(
    "SELECT * FROM transactions",
  );

  return (values ?? []) as Transaction[];
}

export async function getTransactions(
  filters: TransactionFilters = {},
): Promise<Transaction[]> {
  let transactions = await readAll();

  // Date filter
  if (filters.fromDate) {
    transactions = transactions.filter(
      (transaction) =>
        transaction.date >= filters.fromDate!,
    );
  }

  if (filters.toDate) {
    transactions = transactions.filter(
      (transaction) =>
        transaction.date <= filters.toDate!,
    );
  }

  // Type filter
  if (filters.type) {
    transactions = transactions.filter(
      (transaction) =>
        transaction.type === filters.type,
    );
  }

  // Category filter
  if (filters.categoryId) {
    transactions = transactions.filter(
      (transaction) =>
        transaction.categoryId === filters.categoryId,
    );
  }

  // Search
  if (filters.search?.trim()) {
    const search = filters.search.trim().toLowerCase();

    transactions = transactions.filter(
      (transaction) => {
        return (
          transaction.title
            .toLowerCase()
            .includes(search) ||
          transaction.categoryId
            .toLowerCase()
            .includes(search) ||
          transaction.note
            ?.toLowerCase()
            .includes(search)
        );
      },
    );
  }

  // Sorting
  const sortBy = filters.sortBy ?? "date";
  const sortOrder = filters.sortOrder ?? "desc";

  transactions.sort((a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case "amount":
        comparison = a.amount - b.amount;
        break;

      case "title":
        comparison = a.title.localeCompare(b.title);
        break;

      case "category":
        comparison = a.categoryId?.localeCompare(b.categoryId);
        break;

      case "createdAt":
        comparison =
          new Date(a.createdAt).getTime() -
          new Date(b.createdAt).getTime();
        break;

      case "date":
      default:
        comparison =
          new Date(a.date).getTime() -
          new Date(b.date).getTime();
        break;
    }

    return sortOrder === "asc"
      ? comparison
      : -comparison;
  });

  return transactions;
}

export async function getTransactionById(
  id: string,
): Promise<Transaction | undefined> {
  const db = await getDb();

  const { values } = await db.query(
    "SELECT * FROM transactions WHERE id = ?",
    [id],
  );

  return (values ?? [])[0] as Transaction | undefined;
}

export async function addTransaction(
  input: TransactionInput,
): Promise<Transaction> {
  const db = await getDb();

  const now = new Date().toISOString();

  const transaction: Transaction = {
    id: crypto.randomUUID(),
    ...input,
    createdAt: now,
    updatedAt: now,
  };

  await db.run(
    `INSERT INTO transactions
      (id, title, amount, type, categoryId, note, date, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      transaction.id,
      transaction.title,
      transaction.amount,
      transaction.type,
      transaction.categoryId,
      transaction.note ?? null,
      transaction.date,
      transaction.createdAt,
      transaction.updatedAt,
    ],
  );

  await persist();

  return transaction;
}

export async function updateTransaction(
  id: string,
  input: Partial<TransactionInput>,
): Promise<Transaction | undefined> {
  const existing = await getTransactionById(id);

  if (!existing) {
    return undefined;
  }

  const updated: Transaction = {
    ...existing,
    ...input,
    updatedAt: new Date().toISOString(),
  };

  const db = await getDb();

  await db.run(
    `UPDATE transactions
     SET title = ?, amount = ?, type = ?, categoryId = ?, note = ?, date = ?, updatedAt = ?
     WHERE id = ?`,
    [
      updated.title,
      updated.amount,
      updated.type,
      updated.categoryId,
      updated.note ?? null,
      updated.date,
      updated.updatedAt,
      id,
    ],
  );

  await persist();

  return updated;
}

export async function deleteTransaction(
  id: string,
): Promise<{
  result: boolean;
  id: string;
}> {
  const db = await getDb();

  const { changes } = await db.run(
    "DELETE FROM transactions WHERE id = ?",
    [id],
  );

  await persist();

  return {
    result: (changes?.changes ?? 0) > 0,
    id,
  };
}

export async function clearTransactions(): Promise<void> {
  const db = await getDb();

  await db.execute("DELETE FROM transactions;");

  await persist();
}