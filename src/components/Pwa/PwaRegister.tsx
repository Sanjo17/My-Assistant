"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { captureInstallPrompt } from "@/lib/installPrompt";

// Registers the offline service worker (generated into out/sw.js by
// scripts/generate-sw.mjs) and starts listening for the install prompt.
//
// Skipped inside the Android app - Capacitor already serves every file
// from the APK, and a service worker there would only risk stale caches -
// and in `next dev`, where there is no generated sw.js.
export const PwaRegister = () => {
  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;

    const stopCapturing = captureInstallPrompt();

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch((error) => console.error("Service worker registration failed:", error));
    }

    return stopCapturing;
  }, []);

  return null;
};
