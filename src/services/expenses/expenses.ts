import { Preferences } from "@capacitor/preferences";

const STORAGE_KEY = "expenses";

export type Expense = {
  id: string;
  title: string;
  amount: number;
  category: string;
  note?: string;
  date: string;
  createdAt: string;
  updatedAt: string;
};

export type ExpenseInput = {
  title: string;
  amount: number;
  category: string;
  note?: string;
  date: string;
};

async function readAll(): Promise<Expense[]> {
  const { value } = await Preferences.get({ key: STORAGE_KEY });
  return value ? (JSON.parse(value) as Expense[]) : [];
}

async function writeAll(expenses: Expense[]): Promise<void> {
  await Preferences.set({ key: STORAGE_KEY, value: JSON.stringify(expenses) });
}

export async function getExpenses(): Promise<Expense[]> {
  return readAll();
}

export async function getExpenseById(id: string): Promise<Expense | undefined> {
  const expenses = await readAll();
  return expenses.find((expense) => expense.id === id);
}

export async function addExpense(input: ExpenseInput): Promise<Expense> {
  const expenses = await readAll();
  const now = new Date().toISOString();
  const expense: Expense = {
    id: crypto.randomUUID(),
    ...input,
    createdAt: now,
    updatedAt: now,
  };

  await writeAll([...expenses, expense]);
  return expense;
}

export async function updateExpense(
  id: string,
  input: Partial<ExpenseInput>,
): Promise<Expense | undefined> {
  const expenses = await readAll();
  const index = expenses.findIndex((expense) => expense.id === id);
  if (index === -1) return undefined;

  const updated: Expense = {
    ...expenses[index],
    ...input,
    updatedAt: new Date().toISOString(),
  };

  expenses[index] = updated;
  await writeAll(expenses);
  return updated;
}

export async function deleteExpense(
  id: string,
): Promise<{ result: boolean; id: string }> {
  const expenses = await readAll();
  const filtered = expenses.filter((expense) => expense.id !== id);
  if (filtered.length === expenses.length) return { result: false, id: id };

  await writeAll(filtered);
  return { result: true, id: id };
}

export async function clearExpenses(): Promise<void> {
  await Preferences.remove({ key: STORAGE_KEY });
}
