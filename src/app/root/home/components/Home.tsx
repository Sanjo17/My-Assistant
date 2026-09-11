"use client";

import { useEffect, useState } from "react";
import {
  DashboardData,
  getDashboardData,
} from "@/services/dashboard";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { ReminderCalendar } from "./ReminderCalendar";

const COLORS = [
  "#6366f1",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
];

export const Home = () => {
  const [dashboard, setDashboard] =
    useState<DashboardData | null>(null);

  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      setLoading(true);

      const data = await getDashboardData();

      setDashboard(data);
    } catch (error) {
      console.error(
        "Failed to load dashboard:",
        error,
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        Loading...
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-4 pb-24">
      <h1 className="text-lg ">
        Dashboard
      </h1>

      {/* Summary */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        {/* Total Expense */}
        <div className="rounded-2xl bg-surface-2 p-4">
          <p className="text-sm text-muted-foreground">
            Total Expense
          </p>

          <p className="mt-2 text-2xl font-bold">
            {dashboard?.totalExpense ?? 0}
          </p>
        </div>

        {/* Total Income */}
        <div className="rounded-2xl bg-surface-2 p-4">
          <p className="text-sm text-muted-foreground">
            Total Income
          </p>

          <p className="mt-2 text-2xl font-bold">
            {dashboard?.totalIncome ?? 0}
          </p>
        </div>
      </div>

      {/* Most Spent Category */}
      <div className="mt-4 rounded-2xl bg-surface-2 p-4">
        <p className="text-sm text-muted-foreground">
          Most Spent Category
        </p>

        {dashboard?.mostSpentCategory ? (
          <div className="mt-2 flex items-center justify-between">
            <p className="font-semibold capitalize">
              {dashboard.mostSpentCategory.category}
            </p>

            <p className="font-semibold">
              {dashboard.mostSpentCategory.amount}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            No expenses
          </p>
        )}
      </div>

      {/* Reminder Calendar */}
      <div className="mt-6">
        <ReminderCalendar />
      </div>

      {/* Category Pie Chart */}
      <div className="mt-6 rounded-2xl bg-surface-2 p-4 capitalize">
        <h2 className="text-lg font-semibold">
          Expenses by Category
        </h2>

        {dashboard?.categoryExpenses?.length ? (
          <div className="mt-4 h-[300px] w-full">
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <PieChart>
                <Pie
                  data={dashboard.categoryExpenses}
                  dataKey="amount"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={({
                    category,
                    percentage,
                  }: any) =>
                    `${category} ${percentage.toFixed(
                      1,
                    )}%`
                  }
                >
                  {dashboard.categoryExpenses.map(
                    (entry, index) => (
                      <Cell
                        key={`cell-${entry.category}`}
                        fill={
                          COLORS[
                            index % COLORS.length
                          ]
                        }
                      />
                    ),
                  )}
                </Pie>

                <Tooltip
                  formatter={(value) => [
                    value,
                    "Expense",
                  ]}
                />

                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
            No expense data available
          </div>
        )}
      </div>
    </div>
  );
};