"use client";

import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { useRouter } from "next/navigation";
import { ArrowDownRight, ArrowUpRight, CarFront, ChevronRight } from "lucide-react";
import { formatDaysLeft, GarageAlert, getGarageAlerts } from "@/services/garage";
import { vehicleHref } from "../../garage/components/Garage";
import { DashboardData, getDashboardData } from "@/services/dashboard";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { ReminderCalendar } from "./ReminderCalendar";
import { TRANSACTION_CATEGORIES } from "@/services/category";
import { useFinance } from "@/context/financeContext";

// Transactions store a category id ("bills-utilities"); show its name.
const categoryName = (id: string) =>
  TRANSACTION_CATEGORIES.find((category) => category.id === id)?.name ?? id;

// Muted, mid-lightness hues: distinguishable from each other on the dark
// background without the neon glare of fully saturated colours.
const COLORS = [
  "#7cc0ae",
  "#8fb0dc",
  "#dbb66e",
  "#c79ad6",
  "#e3a08d",
  "#9cc58a",
  "#d68fa8",
  "#93a3b5",
];

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

export const Home = () => {
  const { user } = useFinance();
  const router = useRouter();
  const [garageAlerts, setGarageAlerts] = useState<GarageAlert[]>([]);
  const [dashboard, setDashboard] =
    useState<DashboardData | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getGarageAlerts()
      .then(setGarageAlerts)
      .catch((error) => console.error("Failed to load garage alerts:", error));
  }, []);

  useEffect(() => {
    getDashboardData()
      .then((data) =>
        setDashboard({
          ...data,
          categoryExpenses: data.categoryExpenses.map((entry) => ({
            ...entry,
            category: categoryName(entry.category),
          })),
          mostSpentCategory: data.mostSpentCategory && {
            ...data.mostSpentCategory,
            category: categoryName(data.mostSpentCategory.category),
          },
        }),
      )
      .catch((error) => console.error("Failed to load dashboard:", error))
      .finally(() => setLoading(false));
  }, []);

  const symbol = !user || user.currency === "INR" ? "₹" : `${user.currency} `;
  const money = (value: number) =>
    `${symbol}${Math.round(value).toLocaleString()}`;

  if (loading) {
    return (
      <div className="flex h-60 items-center justify-center text-sm text-muted">
        Loading…
      </div>
    );
  }

  const categories = dashboard?.categoryExpenses ?? [];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-muted">{dayjs().format("dddd, D MMMM")}</p>
        <h1 className="text-xl font-semibold tracking-tight">
          {greeting()}
          {user?.name ? `, ${user.name.split(" ")[0]}` : ""}
        </h1>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-surface-2 p-4">
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <ArrowDownRight size={14} className="text-success" />
            Income
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums">
            {money(dashboard?.totalIncome ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl bg-surface-2 p-4">
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <ArrowUpRight size={14} className="text-danger" />
            Spent
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums">
            {money(dashboard?.totalExpense ?? 0)}
          </p>
        </div>
      </div>

      {/* Garage: papers expiring / service due */}
      {garageAlerts.length > 0 && (
        <div className="rounded-2xl bg-surface-2 p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold">
              <CarFront size={18} className="text-accent" />
              Garage
            </h2>
            <button
              type="button"
              onClick={() => router.push("/root/garage")}
              className="text-xs font-medium text-accent"
            >
              View all
            </button>
          </div>
          <div className="mt-2 divide-y divide-border">
            {garageAlerts.slice(0, 3).map((alert, i) => (
              <button
                key={`${alert.vehicleId}-${alert.label}-${i}`}
                type="button"
                onClick={() => router.push(vehicleHref(alert.vehicleId))}
                className="flex w-full items-center gap-3 py-2.5 text-left"
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    alert.daysLeft < 0 ? "bg-danger" : "bg-warning"
                  }`}
                />
                <span className="min-w-0 flex-1 truncate text-sm">
                  {alert.label}
                  <span className="text-muted"> · {alert.vehicleName}</span>
                </span>
                <span className="shrink-0 text-xs text-muted">
                  {alert.daysLeft < 0
                    ? alert.status === "service"
                      ? "overdue"
                      : "expired"
                    : formatDaysLeft(alert.daysLeft)}
                </span>
                <ChevronRight size={14} className="shrink-0 text-muted" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Reminder Calendar */}
      <ReminderCalendar />

      {/* Spending by category */}
      <div className="rounded-2xl bg-surface-2 p-4">
        <h2 className="font-semibold">Spending by category</h2>

        {categories.length ? (
          <>
            <div className="relative mt-2 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={categories.length > 1 ? 2 : 0}
                    stroke="none"
                  >
                    {categories.map((entry, index) => (
                      <Cell
                        key={`cell-${entry.category}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [money(Number(value)), "Spent"]}
                    contentStyle={{
                      background: "var(--surface-3)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      color: "var(--text-primary)",
                    }}
                    itemStyle={{ color: "var(--text-primary)" }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Total in the middle of the donut */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs text-muted">Total</span>
                <span className="text-lg font-semibold tabular-nums">
                  {money(dashboard?.totalExpense ?? 0)}
                </span>
              </div>
            </div>

            <ul className="mt-3 space-y-2">
              {categories.map((entry, index) => (
                <li
                  key={entry.category}
                  className="flex items-center gap-2.5 text-sm"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: COLORS[index % COLORS.length] }}
                  />
                  <span className="flex-1 truncate text-secondary">
                    {entry.category}
                  </span>
                  <span className="text-xs text-muted tabular-nums">
                    {entry.percentage.toFixed(0)}%
                  </span>
                  <span className="w-20 text-right tabular-nums">
                    {money(entry.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="py-10 text-center text-sm text-muted">
            No spending yet
          </p>
        )}
      </div>
    </div>
  );
};
