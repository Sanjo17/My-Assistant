"use client";

import { useFinance } from "@/context/financeContext";
import { TRANSACTION_CATEGORIES } from "@/services/category";
import { Transaction } from "@/services/transaction";
import {
  BookOpen,
  Briefcase,
  Bus,
  Clapperboard,
  Ellipsis,
  Gift,
  HeartPulse,
  House,
  Laptop,
  LucideIcon,
  Pen,
  Plane,
  Receipt,
  Repeat,
  ShoppingBag,
  Trash,
  TrendingUp,
  User,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";

const CATEGORY_ICON: Record<string, LucideIcon> = {
  salary: Wallet,
  freelance: Laptop,
  business: Briefcase,
  investment: TrendingUp,
  gift: Gift,
  food: UtensilsCrossed,
  transport: Bus,
  shopping: ShoppingBag,
  "bills-utilities": Receipt,
  housing: House,
  healthcare: HeartPulse,
  entertainment: Clapperboard,
  education: BookOpen,
  travel: Plane,
  subscriptions: Repeat,
  personal: User,
};

export const TransactionTile = ({
  data,
  onOpen,
}: {
  data: Transaction;
  onOpen: (type: "edit" | "delete", data: Transaction | string) => void;
}) => {
  const { user } = useFinance();
  const category = TRANSACTION_CATEGORIES.find(
    (category) => category.id === data.categoryId,
  );
  const isIncome = data.type === "income";
  const Icon = CATEGORY_ICON[data.categoryId] ?? Ellipsis;

  return (
    <div
      className="flex w-full min-w-0 items-center gap-3 rounded-2xl bg-surface-2 py-2.5 pl-3 pr-1.5"
      id={data.id}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          isIncome ? "bg-success/12 text-success" : "bg-surface-3 text-secondary"
        }`}
      >
        <Icon size={18} />
      </span>

      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-primary">{data.title}</span>
        <span className="truncate text-xs text-muted">
          {category?.name}
          {data.note ? ` · ${data.note}` : ""}
        </span>
      </div>

      <span
        className={`shrink-0 font-semibold tabular-nums ${
          isIncome ? "text-success" : "text-primary"
        }`}
      >
        {isIncome ? "+" : "−"}
        {user?.currency === "INR" || !user ? "₹" : `${user.currency} `}
        {data.amount.toLocaleString()}
      </span>

      <div className="flex shrink-0 items-center">
        <button
          type="button"
          aria-label={`Edit ${data.title}`}
          onClick={() => onOpen("edit", data)}
          className="rounded-full p-2 text-muted hover:bg-surface-3 hover:text-primary"
        >
          <Pen size={15} />
        </button>
        <button
          type="button"
          aria-label={`Delete ${data.title}`}
          onClick={() => onOpen("delete", data.id)}
          className="rounded-full p-2 text-muted hover:bg-surface-3 hover:text-danger"
        >
          <Trash size={15} />
        </button>
      </div>
    </div>
  );
};
