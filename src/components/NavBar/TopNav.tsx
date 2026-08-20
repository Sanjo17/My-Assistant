"use client";

import { useFinance } from "@/context/financeContext";


export const TopNav = () => {
  const {
    user,
    currentBalance,
    loading,
  } = useFinance();

  return (
    <div className="fixed! top-0! left-0 right-0 z-50 w-full bg-surface-2 p-3!">
      <div className="flex items-center justify-between">
        <span className="font-semibold">
          My Assistant
        </span>

        {user && !loading && (
          <div className="text-right">
            <p className="font-semibold">
              {user.currency}{" "}
              {currentBalance.toLocaleString()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};