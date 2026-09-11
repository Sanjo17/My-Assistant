"use client";

import { User as UserIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useFinance } from "@/context/financeContext";

export const TopNav = () => {
  const router = useRouter();
  const {
    user,
    currentBalance,
    loading,
  } = useFinance();

  return (
    <div className="fixed! top-0! left-0 right-0 z-50 w-full bg-surface-2 p-3!">
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold">
          My Assistant
        </span>

        <div className="flex items-center gap-3">
          {user && !loading && (
            <div className="text-right">
              <p className="font-semibold">
                {user.currency}{" "}
                {currentBalance.toLocaleString()}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => router.replace("/root/profile")}
            className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent-soft text-sm font-bold text-accent ring-2 ring-accent/20"
          >
            {user?.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.photo}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : user?.name ? (
              user.name.charAt(0).toUpperCase()
            ) : (
              <UserIcon size={18} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
