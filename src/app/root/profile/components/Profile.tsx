"use client";

import { useEffect, useState } from "react";
import { Mail, Pencil, User as UserIcon, Wallet } from "lucide-react";
import { createUser, getUser, updateUser, User, UserInput } from "@/services/user";
import { useFinance } from "@/context/financeContext";
import { ProfileModal } from "./ProfileModal";

export const Profile = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const { currentBalance, refreshFinance } = useFinance();

  const loadUser = async () => {
    try {
      setLoading(true);

      const data = await getUser();

      setUser(data);
    } catch (error) {
      console.error("Failed to load user:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const handleSubmit = async (data: UserInput) => {
    try {
      setSaving(true);

      const savedUser = user ? await updateUser(data) : await createUser(data);

      if (savedUser) {
        setUser(savedUser);
      }

      refreshFinance();
      setOpen(false);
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
      <div className="flex items-center justify-between">
        <h1 className="text-lg">Profile</h1>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-sm font-medium text-secondary transition hover:text-primary"
        >
          <Pencil size={14} />
          Edit
        </button>
      </div>

      {/* Avatar */}
      <div className="mt-6 flex flex-col items-center">
        <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-accent-soft text-3xl font-bold text-accent ring-4 ring-accent/20">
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
            <UserIcon size={32} />
          )}
        </div>

        <h2 className="mt-3 text-lg font-semibold">
          {user?.name || "Set up your profile"}
        </h2>

        {user?.email && (
          <p className="mt-1 flex items-center gap-1 text-sm text-secondary">
            <Mail size={14} />
            {user.email}
          </p>
        )}

        {!user && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-4 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-hover"
          >
            Create Profile
          </button>
        )}
      </div>

      {/* Balance summary */}
      {user && (
        <div className="mt-6 flex items-center justify-between rounded-2xl bg-surface-2 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Wallet size={18} />
            </div>

            <p className="text-sm text-secondary">Current Balance</p>
          </div>

          <p className="text-xl font-bold">
            {user.currency} {currentBalance.toLocaleString()}
          </p>
        </div>
      )}

      <ProfileModal
        open={open}
        close={() => setOpen(false)}
        data={user}
        onSubmit={handleSubmit}
        saving={saving}
      />
    </div>
  );
};
