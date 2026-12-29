"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Capacitor } from "@capacitor/core";
import { Share, SquarePlus } from "lucide-react";
import { Modal } from "@/components/Modals/Modal";
import {
  getInstallState,
  getServerInstallState,
  promptInstall,
  subscribeInstallPrompt,
} from "@/lib/installPrompt";

const DISMISS_KEY = "memora.installPopupDismissedUntil";
const SNOOZE_DAYS = 7;
// Let the user look around for a few seconds before asking.
const SHOW_DELAY_MS = 5000;

function isSnoozed(): boolean {
  try {
    return Number(localStorage.getItem(DISMISS_KEY) ?? 0) > Date.now();
  } catch {
    return false;
  }
}

function snooze() {
  try {
    localStorage.setItem(
      DISMISS_KEY,
      String(Date.now() + SNOOZE_DAYS * 24 * 60 * 60 * 1000),
    );
  } catch {
    // storage unavailable (private mode) - the popup just shows again later
  }
}

// iPhone/iPad Safari never fires `beforeinstallprompt`; installing there
// is a manual Share -> Add to Home Screen, so we explain that instead.
function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  const iOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);

  return iOS && !otherBrowser;
}

type Variant = "prompt" | "ios";

export const InstallPopup = () => {
  const installState = useSyncExternalStore(
    subscribeInstallPrompt,
    getInstallState,
    getServerInstallState,
  );
  const [variant, setVariant] = useState<Variant | null>(null);

  useEffect(() => {
    if (Capacitor.isNativePlatform() || installState === "installed" || isSnoozed()) {
      return;
    }

    const next: Variant | null =
      installState === "available" ? "prompt" : isIosSafari() ? "ios" : null;
    if (!next) return;

    const timer = setTimeout(() => setVariant(next), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [installState]);

  if (!variant) return null;

  // The prompt event is single-use; if it was consumed elsewhere (e.g. the
  // Profile card) while this was waiting, there's nothing left to show.
  if (variant === "prompt" && installState !== "available") return null;

  const notNow = () => {
    snooze();
    setVariant(null);
  };

  // Runs after the drawer has slid away (dismissOnSubmit), so the
  // browser's own install dialog doesn't appear on top of ours.
  const install = async () => {
    setVariant(null);
    const accepted = await promptInstall();
    if (!accepted) snooze();
  };

  return (
    <Modal
      open
      title="Install Memora?"
      close={notNow}
      onCancel={notNow}
      cancelLabel="Not now"
      onSubmit={variant === "prompt" ? install : notNow}
      submitLabel={variant === "prompt" ? "Install" : "Got it"}
      submitLoading={false}
      dismissOnSubmit
    >
      <div className="flex flex-col items-center gap-4 px-2 pb-1 text-center">
        <Image
          src="/icons/icon-192.png"
          width={72}
          height={72}
          alt=""
          unoptimized
          className="rounded-2xl"
        />

        {variant === "prompt" ? (
          <p className="text-sm text-secondary">
            Add Memora to your home screen. It opens full screen like an app
            and keeps working without internet.
          </p>
        ) : (
          <div className="w-full space-y-3 text-left">
            <p className="text-center text-sm text-secondary">
              Add Memora to your home screen to use it like an app, even offline:
            </p>
            <ol className="space-y-2 text-sm">
              <li className="flex items-center gap-3 rounded-xl bg-surface px-3 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
                  1
                </span>
                <span className="flex flex-wrap items-center gap-1">
                  Tap <Share size={16} className="text-accent" /> Share in Safari&apos;s toolbar
                </span>
              </li>
              <li className="flex items-center gap-3 rounded-xl bg-surface px-3 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
                  2
                </span>
                <span className="flex flex-wrap items-center gap-1">
                  Choose <SquarePlus size={16} className="text-accent" /> Add to Home Screen
                </span>
              </li>
            </ol>
          </div>
        )}
      </div>
    </Modal>
  );
};
