"use client";
import { House, IndianRupee, User } from "lucide-react";
import { useRouter } from "next/navigation";

export const BottomNav = () => {
  const router = useRouter();
  const handleRoute = (path: string) => {
    router.replace(path);
  };
  return (
    <div className="fixed bottom-0 left-0 right-0 w-full">
      <div className="w-full flex gap-2 justify-evenly border py-2! bg-surface-2">
        {/* Home */}
        <div
          className="flex cursor-pointer border p-2!"
          onClick={() => handleRoute("/root/home")}
        >
          <div className=""><House/></div>
        </div>
        {/* Transactions */}
        <div className="flex cursor-pointer border p-2!" onClick={() => handleRoute("/root/transaction")}>
          <div className=""><IndianRupee/></div>
        </div>
        {/* Profile */}
        <div className="flex cursor-pointer border p-2!" onClick={() => handleRoute("/root/profile")}>
          <div className=""><User/></div>
        </div>
      </div>
    </div>
  );
};
