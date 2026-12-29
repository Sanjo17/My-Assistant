"use client";

import Image from "next/image";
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
    <header className="fixed top-0 left-0 right-0 z-40 border-b border-border bg-background/90 backdrop-blur pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-2">
          <Image
            src="/memora-logo.png"
            width={28}
            height={28}
            alt=""
            unoptimized
            className="rounded-md"
          />
          <span className="font-semibold tracking-tight">Memora</span>
        </div>

        <div className="flex items-center gap-3">
          {user && !loading && (
            <div className="rounded-full bg-surface-2 px-3 py-1 text-sm">
              <span className="text-muted">{user.currency}</span>{" "}
              <span className="font-semibold tabular-nums">
                {currentBalance.toLocaleString()}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => router.replace("/root/profile")}
            aria-label="Profile"
            className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent-soft text-sm font-semibold text-accent"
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
    </header>
  );
};
