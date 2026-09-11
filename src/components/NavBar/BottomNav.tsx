"use client";
import { Bell, House, IndianRupee,Salad } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

const NAV_ITEMS = [
  { path: "/root/home", icon: House },
  { path: "/root/transaction", icon: IndianRupee },
  { path: "/root/reminder", icon: Bell },
  {path: "/root/food",icon : Salad}
];

export const BottomNav = () => {
  const router = useRouter();
  const pathname = usePathname();

  const handleRoute = (path: string) => {
    router.replace(path);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 w-full">
      <div className="w-full flex gap-2 justify-evenly border border-t! border-x-0 py-2! bg-surface-2">
        {NAV_ITEMS.map(({ path, icon: Icon }) => {
          const isActive = pathname === path;

          return (
            <div
              key={path}
              className={`flex cursor-pointer border p-2! ${
                isActive ? "bg-[#1c243b]" : ""
              }`}
              onClick={() => handleRoute(path)}
            >
              <div><Icon /></div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
