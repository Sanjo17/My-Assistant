"use client";

import { useEffect, useState } from "react";
import { createUser, getUser, updateUser, User } from "@/services/user";
import { useFinance } from "@/context/financeContext";

export const Profile = () => {
  const [user, setUser] = useState<User | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [openingBalance, setOpeningBalance] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { refreshFinance } = useFinance();

  const loadUser = async () => {
    try {
      setLoading(true);

      const data = await getUser();

      if (data) {
        setUser(data);
        setName(data.name);
        setEmail(data.email ?? "");
        setCurrency(data.currency);
        setOpeningBalance(String(data.openingBalance));
      }
    } catch (error) {
      console.error("Failed to load user:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const handleSubmit = async () => {
    if (!name.trim()) {
      return;
    }

    try {
      setSaving(true);

      if (!user) {
        const newUser = await createUser({
          name: name.trim(),
          email: email.trim() || undefined,
          currency,
          openingBalance: Number(openingBalance) || 0,
        });

        refreshFinance();
        setUser(newUser);
      } else {
        const updatedUser = await updateUser({
          name: name.trim(),
          email: email.trim() || undefined,
          currency,
          openingBalance: Number(openingBalance) || 0,
        });

        if (updatedUser) {
          setUser(updatedUser);
        }
        refreshFinance();
      }
    } catch (error) {
      console.error("Failed to save user:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">Loading...</div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-4 pb-24">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">
          {user ? "Profile" : "Create Profile"}
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          {user
            ? "Manage your personal information"
            : "Set up your profile to get started"}
        </p>
      </div>

      {/* Avatar */}
      <div className="mb-8 flex flex-col items-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gray-100 text-3xl font-semibold text-gray-600">
          {name?.charAt(0).toUpperCase() || "U"}
        </div>

        {user && (
          <>
            <h2 className="mt-3 text-lg font-semibold">{user.name}</h2>

            {user.email && (
              <p className="text-sm text-gray-500">{user.email}</p>
            )}
          </>
        )}
      </div>

      {/* Form */}
      <div className="space-y-5">
        {/* Name */}
        <div>
          <label className="mb-2 block text-sm font-medium">Name</label>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-gray-400"
          />
        </div>

        {/* Email */}
        <div>
          <label className="mb-2 block text-sm font-medium">Email</label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-gray-400"
          />
        </div>

        {/* Currency */}
        <div>
          <label className="mb-2 block text-sm font-medium">Currency</label>

          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className=" rounded-xl border border-gray-200  px-4 py-3 outline-none focus:border-gray-400"
          >
            <option value="INR">INR - Indian Rupee</option>

            <option value="USD">USD - US Dollar</option>

            <option value="EUR">EUR - Euro</option>

            <option value="GBP">GBP - British Pound</option>
          </select>
        </div>

        {/* Balance */}
        <div>
          <label className="mb-2 block text-sm font-medium">
            Starting Balance
          </label>

          <input
            type="number"
            min="0"
            value={openingBalance}
            onChange={(e) => setOpeningBalance(e.target.value)}
            placeholder="Enter your balance"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-gray-400"
          />
        </div>

        {/* Submit */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={saving || !name.trim()}
          className="w-full rounded-xl bg-black px-4 py-3 font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : user ? "Save Changes" : "Create Profile"}
        </button>
      </div>
    </div>
  );
};
