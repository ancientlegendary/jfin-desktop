// ============================================================
// JFin Desktop — Auto Update Checker
// Checks for updates on launch and shows a banner if available
// ============================================================

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

export function UpdateChecker() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [version, setVersion] = useState("");
  const [installing, setInstalling] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    checkForUpdate();
  }, []);

  async function checkForUpdate() {
    try {
      const { check } = await import("@tauri-apps/plugin-updater");
      const update = await check();
      if (update) {
        setUpdateAvailable(true);
        setVersion(update.version);
      }
    } catch (err) {
      // Silently fail — updater not configured yet or no internet
      console.log("[JFin] Update check skipped:", err);
    }
  }

  async function installUpdate() {
    setInstalling(true);
    try {
      const { check } = await import("@tauri-apps/plugin-updater");
      const update = await check();
      if (update) {
        await update.downloadAndInstall();
        // Relaunch after install
        const { relaunch } = await import("@tauri-apps/plugin-process");
        await relaunch();
      }
    } catch (err) {
      console.error("[JFin] Update failed:", err);
      setInstalling(false);
    }
  }

  if (!updateAvailable || dismissed) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-gold-500 text-black px-4 py-2 flex items-center justify-center gap-3">
      <Download size={16} />
      <span className="text-sm font-semibold">
        JFin {version} is available
      </span>
      <button
        onClick={installUpdate}
        disabled={installing}
        className="bg-black/20 hover:bg-black/30 text-black text-xs font-bold px-3 py-1 rounded-lg transition-colors"
      >
        {installing ? "Installing..." : "Update Now"}
      </button>
      <button
        onClick={() => setDismissed(true)}
        className="p-1 hover:bg-black/20 rounded transition-colors ml-2"
      >
        <X size={14} />
      </button>
    </div>
  );
}
