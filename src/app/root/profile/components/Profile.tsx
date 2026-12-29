"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CircleCheck, Download, Mail, Pencil, User as UserIcon, Wallet } from "lucide-react";
import {
  getInstallState,
  getServerInstallState,
  promptInstall,
  subscribeInstallPrompt,
} from "@/lib/installPrompt";
import { createUser, getUser, updateUser, User, UserInput } from "@/services/user";
import { useFinance } from "@/context/financeContext";
import { ProfileModal } from "./ProfileModal";

export const Profile = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const { currentBalance, refreshFinance } = useFinance();
  const installState = useSyncExternalStore(
    subscribeInstallPrompt,
    getInstallState,
    getServerInstallState,
  );

  useEffect(() => {
    getUser()
      .then(setUser)
      .catch((error) => console.error("Failed to load user:", error))
      .finally(() => setLoading(false));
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
      <div className="flex h-60 items-center justify-center text-sm text-muted">Loading…</div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Profile</h1>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 rounded-xl bg-surface-2 px-3 py-2 text-sm font-medium text-secondary transition hover:bg-surface-3 hover:text-primary"
        >
          <Pencil size={14} />
          Edit
        </button>
      </div>

      {/* Avatar */}
      <div className="flex flex-col items-center rounded-2xl bg-surface py-8">
        <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-accent-soft text-3xl font-semibold text-accent">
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
            className="mt-4 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-on-accent transition hover:bg-accent-hover"
          >
            Create Profile
          </button>
        )}
      </div>

      {/* Balance summary */}
      {user && (
        <div className="flex items-center justify-between rounded-2xl bg-surface-2 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Wallet size={18} />
            </div>

            <p className="text-sm text-secondary">Current Balance</p>
          </div>

          <p className="text-xl font-semibold tabular-nums">
            {user.currency} {currentBalance.toLocaleString()}
          </p>
        </div>
      )}

      {/* Install as an app (browser only - hidden inside the Android app,
          where the install prompt never fires) */}
      {installState === "available" && (
        <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Download size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-primary">Install Memora</p>
            <p className="text-xs text-muted">
              Add it to your home screen - opens full screen and works offline
            </p>
          </div>
          <button
            type="button"
            onClick={() => promptInstall()}
            className="shrink-0 rounded-xl bg-accent px-3 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover"
          >
            Install
          </button>
        </div>
      )}
      {installState === "installed" && (
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
          <CircleCheck size={13} className="text-success" />
          Installed as an app
        </p>
      )}

      {open && (
        <ProfileModal
          close={() => setOpen(false)}
          data={user}
          onSubmit={handleSubmit}
          saving={saving}
        />
      )}
    </div>
  );
};
