"use client";
import { Bell, CarFront, House, Wallet, Salad } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

const NAV_ITEMS = [
  { path: "/root/home", icon: House, label: "Home" },
  { path: "/root/transaction", icon: Wallet, label: "Money" },
  { path: "/root/reminder", icon: Bell, label: "Reminders" },
  { path: "/root/food", icon: Salad, label: "Meals" },
  { path: "/root/garage", icon: CarFront, label: "Garage" },
];

export const BottomNav = () => {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-lg justify-around px-2 py-1.5">
        {NAV_ITEMS.map(({ path, icon: Icon, label }) => {
          // Prefix match so /root/garage/vehicle keeps the Garage tab lit.
          const isActive = pathname === path || pathname.startsWith(`${path}/`);

          return (
            <button
              key={path}
              type="button"
              onClick={() => router.replace(path)}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-w-14 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1 text-[11px] transition-colors ${
                isActive ? "text-accent" : "text-muted hover:text-secondary"
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  isActive ? "bg-accent-soft" : ""
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
              </span>
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
