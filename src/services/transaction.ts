import { Preferences } from "@capacitor/preferences";
import { TransactionCategory } from "./category";

const STORAGE_KEY = "transactions";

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
  const { value } = await Preferences.get({
    key: STORAGE_KEY,
  });

  return value
    ? (JSON.parse(value) as Transaction[])
    : [];
}

async function writeAll(
  transactions: Transaction[],
): Promise<void> {
  await Preferences.set({
    key: STORAGE_KEY,
    value: JSON.stringify(transactions),
  });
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
  const transactions = await readAll();

  return transactions.find(
    (transaction) => transaction.id === id,
  );
}

export async function addTransaction(
  input: TransactionInput,
): Promise<Transaction> {
  const transactions = await readAll();

  const now = new Date().toISOString();

  const transaction: Transaction = {
    id: crypto.randomUUID(),
    ...input,
    createdAt: now,
    updatedAt: now,
  };

  await writeAll([
    ...transactions,
    transaction,
  ]);

  return transaction;
}

export async function updateTransaction(
  id: string,
  input: Partial<TransactionInput>,
): Promise<Transaction | undefined> {
  const transactions = await readAll();

  const index = transactions.findIndex(
    (transaction) => transaction.id === id,
  );

  if (index === -1) {
    return undefined;
  }

  const updated: Transaction = {
    ...transactions[index],
    ...input,
    updatedAt: new Date().toISOString(),
  };

  transactions[index] = updated;

  await writeAll(transactions);

  return updated;
}

export async function deleteTransaction(
  id: string,
): Promise<{
  result: boolean;
  id: string;
}> {
  const transactions = await readAll();

  const filtered = transactions.filter(
    (transaction) => transaction.id !== id,
  );

  if (filtered.length === transactions.length) {
    return {
      result: false,
      id,
    };
  }

  await writeAll(filtered);

  return {
    result: true,
    id,
  };
}

export async function clearTransactions(): Promise<void> {
  await Preferences.remove({
    key: STORAGE_KEY,
  });
}