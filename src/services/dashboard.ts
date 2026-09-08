import {
  TransactionFilters,
  getTransactions,
} from "@/services/transaction";

export type CategoryExpense = {
  category: string;
  amount: number;
  percentage: number;
};

export type DailyExpense = {
  date: string;
  amount: number;
};

export type DashboardData = {
  totalExpense: number;
  expenseCount: number;
  averageExpense: number;

  totalIncome: number;
  incomeCount: number;
  averageIncome: number;

  mostSpentCategory: CategoryExpense | null;
  categoryExpenses: CategoryExpense[];

  dailyExpenses: DailyExpense[];
};

export async function getDashboardData(
  filters: TransactionFilters = {},
): Promise<DashboardData> {
  const transactions = await getTransactions(filters);

  // -------------------------
  // Separate transactions
  // -------------------------

  const expenses = transactions.filter(
    (transaction) => transaction.type === "expense",
  );

  const income = transactions.filter(
    (transaction) => transaction.type === "income",
  );

  // -------------------------
  // Expense summary
  // -------------------------

  const totalExpense = expenses.reduce(
    (total, expense) => total + expense.amount,
    0,
  );

  const expenseCount = expenses.length;

  const averageExpense =
    expenseCount > 0
      ? totalExpense / expenseCount
      : 0;

  // -------------------------
  // Income summary
  // -------------------------

  const totalIncome = income.reduce(
    (total, transaction) => total + transaction.amount,
    0,
  );

  const incomeCount = income.length;

  const averageIncome =
    incomeCount > 0
      ? totalIncome / incomeCount
      : 0;

  // -------------------------
  // Expense category aggregation
  // -------------------------

  const categoryMap = new Map<string, number>();

  for (const expense of expenses) {
    const current =
      categoryMap.get(expense.categoryId) ?? 0;

    categoryMap.set(
      expense.categoryId,
      current + expense.amount,
    );
  }

  const categoryExpenses: CategoryExpense[] =
    Array.from(categoryMap.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        percentage:
          totalExpense > 0
            ? (amount / totalExpense) * 100
            : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

  const mostSpentCategory =
    categoryExpenses.length > 0
      ? categoryExpenses[0]
      : null;

  // -------------------------
  // Daily expense aggregation
  // -------------------------

  const dailyMap = new Map<string, number>();

  for (const expense of expenses) {
    const current =
      dailyMap.get(expense.date) ?? 0;

    dailyMap.set(
      expense.date,
      current + expense.amount,
    );
  }

  const dailyExpenses: DailyExpense[] =
    Array.from(dailyMap.entries())
      .map(([date, amount]) => ({
        date,
        amount,
      }))
      .sort(
        (a, b) =>
          new Date(a.date).getTime() -
          new Date(b.date).getTime(),
      );

  return {
    totalExpense,
    expenseCount,
    averageExpense,

    totalIncome,
    incomeCount,
    averageIncome,

    mostSpentCategory,
    categoryExpenses,

    dailyExpenses,
  };
}