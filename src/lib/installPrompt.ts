// Chrome/Edge/Android fire `beforeinstallprompt` once, early - often before
// the screen with an "Install" button has mounted. Capture it globally at
// startup and let any component subscribe to it.

export type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferred: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

export function captureInstallPrompt(): () => void {
  const onPrompt = (event: Event) => {
    event.preventDefault(); // we show our own button instead of the mini-bar
    deferred = event as InstallPromptEvent;
    notify();
  };
  const onInstalled = () => {
    deferred = null;
    installed = true;
    notify();
  };

  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);

  return () => {
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

export function subscribeInstallPrompt(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export type InstallState = "available" | "installed" | "unavailable";

export function getInstallState(): InstallState {
  if (typeof window === "undefined") return "unavailable";

  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  if (installed || standalone) return "installed";
  return deferred ? "available" : "unavailable";
}

export const getServerInstallState = (): InstallState => "unavailable";

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;

  const event = deferred;
  deferred = null; // the event can only be used once
  notify();

  await event.prompt();
  const { outcome } = await event.userChoice;

  return outcome === "accepted";
}
