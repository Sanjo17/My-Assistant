export type TransactionType = "income" | "expense";

export interface TransactionCategory {
  id: string;
  name: string;
  type: TransactionType;
  icon?: string;
}

export const TRANSACTION_CATEGORIES: TransactionCategory[] = [
  // Income
  {
    id: "salary",
    name: "Salary",
    type: "income",
  },
  {
    id: "freelance",
    name: "Freelance",
    type: "income",
  },
  {
    id: "business",
    name: "Business",
    type: "income",
  },
  {
    id: "investment",
    name: "Investment",
    type: "income",
  },
  {
    id: "gift",
    name: "Gift",
    type: "income",
  },
  {
    id: "other-income",
    name: "Other Income",
    type: "income",
  },

  // Expenses
  {
    id: "food",
    name: "Food",
    type: "expense",
  },
  {
    id: "transport",
    name: "Transport",
    type: "expense",
  },
  {
    id: "shopping",
    name: "Shopping",
    type: "expense",
  },
  {
    id: "bills-utilities",
    name: "Bills & Utilities",
    type: "expense",
  },
  {
    id: "housing",
    name: "Housing",
    type: "expense",
  },
  {
    id: "healthcare",
    name: "Healthcare",
    type: "expense",
  },
  {
    id: "entertainment",
    name: "Entertainment",
    type: "expense",
  },
  {
    id: "education",
    name: "Education",
    type: "expense",
  },
  {
    id: "travel",
    name: "Travel",
    type: "expense",
  },
  {
    id: "subscriptions",
    name: "Subscriptions",
    type: "expense",
  },
  {
    id: "personal",
    name: "Personal",
    type: "expense",
  },
  {
    id: "other-expense",
    name: "Other Expense",
    type: "expense",
  },
];