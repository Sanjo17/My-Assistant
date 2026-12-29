"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  getUser,
  User,
} from "@/services/user";

import {
  getTransactions,
  Transaction,
} from "@/services/transaction";

interface FinanceContextType {
  user: User | null;
  transactions: Transaction[];

  totalIncome: number;
  totalExpense: number;
  currentBalance: number;

  loading: boolean;

  refreshFinance: () => Promise<void>;
}

const FinanceContext =
  createContext<FinanceContextType | undefined>(
    undefined,
  );

interface FinanceProviderProps {
  children: ReactNode;
}

export const FinanceProvider = ({
  children,
}: FinanceProviderProps) => {
  const [user, setUser] = useState<User | null>(
    null,
  );

  const [transactions, setTransactions] =
    useState<Transaction[]>([]);

  const [loading, setLoading] = useState(true);

  const loadFinance = useCallback(
    () =>
      Promise.all([getUser(), getTransactions()])
        .then(([userData, transactionData]) => {
          setUser(userData);
          setTransactions(transactionData);
        })
        .catch((error) =>
          console.error("Failed to load finance data:", error),
        ),
    [],
  );

  // `loading` only covers the first load - flipping it back to true on
  // every refresh made the balance in the top bar blink after each edit.
  useEffect(() => {
    loadFinance().finally(() => setLoading(false));
  }, [loadFinance]);

  const refreshFinance = loadFinance;

  const totalIncome = useMemo(() => {
    return transactions
      .filter(
        (transaction) =>
          transaction.type === "income",
      )
      .reduce(
        (total, transaction) =>
          total + transaction.amount,
        0,
      );
  }, [transactions]);

  const totalExpense = useMemo(() => {
    return transactions
      .filter(
        (transaction) =>
          transaction.type === "expense",
      )
      .reduce(
        (total, transaction) =>
          total + transaction.amount,
        0,
      );
  }, [transactions]);

  const currentBalance = useMemo(() => {
    return (
      (user?.openingBalance ?? 0) +
      totalIncome -
      totalExpense
    );
  }, [
    user?.openingBalance,
    totalIncome,
    totalExpense,
  ]);

  return (
    <FinanceContext.Provider
      value={{
        user,
        transactions,

        totalIncome,
        totalExpense,
        currentBalance,

        loading,

        refreshFinance,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const context = useContext(FinanceContext);

  if (!context) {
    throw new Error(
      "useFinance must be used inside FinanceProvider",
    );
  }

  return context;
};