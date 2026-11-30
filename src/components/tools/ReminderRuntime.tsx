import { useEffect, useRef } from "react";
import { useToolReminders } from "@/hooks/use-tool-reminders";
import { deliveredKey } from "@/lib/pregnancy-tools";
import { useLang } from "@/lib/i18n";

// Optional foreground notifications only. No new controls or overlays on existing screens.
export function ReminderRuntime() {
  const { reminders, preferences, ready, space } = useToolReminders();
  const busy = useRef(false);
  const lang = useLang();
  useEffect(() => {
    if (!ready || !space || !preferences.browser || busy.current || !("Notification" in window) || Notification.permission !== "granted") return;
    busy.current = true;
    let cancelled = false;
    const key = deliveredKey(space.userId, space.ownerId);
    void (async () => {
      try {
        const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
        const sent = Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
        for (const reminder of reminders) {
          if (cancelled || sent.includes(reminder.id)) continue;
          // Keep personal appointments and medications off the phone's lock screen.
          const options: NotificationOptions = { body: lang === "fr" ? "Un rappel vous attend dans vos outils de grossesse." : "A reminder is waiting in your pregnancy tools.", tag: reminder.id };
          const registration = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
          if (cancelled) return;
          if (registration?.active) await registration.showNotification("F&B", options);
          else { const notification = new Notification("F&B", options); notification.onclick = () => { window.focus(); window.location.assign("/pregnancy-tools"); notification.close(); }; }
          sent.push(reminder.id);
          localStorage.setItem(key, JSON.stringify(sent.slice(-100)));
        }
      } catch { /* Permissions or device storage can be unavailable; the in-app list remains available. */ }
      finally { busy.current = false; }
    })();
    return () => { cancelled = true; };
  }, [reminders, preferences.browser, ready, space, lang]);
  return null;
}