import { Capacitor } from "@capacitor/core";
import { LocalNotifications, Weekday } from "@capacitor/local-notifications";
import { Reminder } from "@/services/reminder";

// setTimeout delays are a 32-bit signed int (ms); anything longer
// overflows and fires almost immediately, so don't schedule that far out.
const MAX_WEB_DELAY_MS = 24 * 24 * 60 * 60 * 1000;

const webTimers = new Map<string, ReturnType<typeof setTimeout>>();

function hashToNotificationId(id: string): number {
  let hash = 0;

  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }

  return Math.abs(hash) || 1;
}

// A reminder can have had a one-shot, daily, weekly (up to 7 weekday),
// monthly, or yearly notification scheduled previously, depending on how
// it's been edited over time. Cancelling all possible ids is simpler and
// safer than tracking which ones are currently live - cancelling a
// non-existent id is a no-op.
function allNotificationIds(reminderId: string): number[] {
  const ids = [
    hashToNotificationId(reminderId),
    hashToNotificationId(`${reminderId}-daily`),
    hashToNotificationId(`${reminderId}-monthly`),
    hashToNotificationId(`${reminderId}-yearly`),
  ];

  for (let day = 0; day < 7; day++) {
    ids.push(hashToNotificationId(`${reminderId}-w${day}`));
  }

  return ids;
}

function jsWeekdayToPluginWeekday(jsWeekday: number): Weekday {
  // JS Date#getDay: 0 (Sun) - 6 (Sat). Plugin's Weekday enum: 1 (Sun) - 7 (Sat).
  return (Weekday.Sunday + jsWeekday) as Weekday;
}

// One-shot notify time for a one-off reminder (due date/time minus lead time).
function getOneOffNotifyAt(reminder: Reminder): Date | null {
  if (
    !reminder.dueDate ||
    !reminder.dueTime ||
    reminder.reminderMinutesBefore === undefined ||
    reminder.reminderMinutesBefore === null
  ) {
    return null;
  }

  const dueAt = new Date(`${reminder.dueDate}T${reminder.dueTime}:00`);

  if (Number.isNaN(dueAt.getTime())) {
    return null;
  }

  return new Date(
    dueAt.getTime() - reminder.reminderMinutesBefore * 60_000,
  );
}

// The time-of-day a recurring reminder should fire at (due time minus lead
// time), independent of which day/month it lands on.
function getReminderTimeOfDay(
  reminder: Reminder,
): { hour: number; minute: number } | null {
  if (
    !reminder.dueTime ||
    reminder.reminderMinutesBefore === undefined ||
    reminder.reminderMinutesBefore === null
  ) {
    return null;
  }

  const [hour, minute] = reminder.dueTime.split(":").map(Number);

  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return null;
  }

  const reference = new Date(2000, 0, 1, hour, minute, 0);
  reference.setMinutes(reference.getMinutes() - reminder.reminderMinutesBefore);

  return { hour: reference.getHours(), minute: reference.getMinutes() };
}

function daysInMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate();
}

// Next upcoming occurrence for a recurring reminder - used only for the web
// fallback, which has to manually re-arm after each firing.
function getNextRecurringNotifyAt(reminder: Reminder): Date | null {
  const timeOfDay = getReminderTimeOfDay(reminder);

  if (!timeOfDay) {
    return null;
  }

  const now = new Date();

  if (reminder.recurrenceType === "daily") {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      timeOfDay.hour,
      timeOfDay.minute,
      0,
    );

    if (candidate.getTime() <= now.getTime()) {
      candidate.setDate(candidate.getDate() + 1);
    }

    return candidate;
  }

  if (reminder.recurrenceType === "weekly" && reminder.recurrenceDays?.length) {
    for (let offset = 0; offset < 8; offset++) {
      const candidate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + offset,
        timeOfDay.hour,
        timeOfDay.minute,
        0,
      );

      if (
        reminder.recurrenceDays.includes(candidate.getDay()) &&
        candidate.getTime() > now.getTime()
      ) {
        return candidate;
      }
    }
  }

  if (reminder.recurrenceType === "monthly" && reminder.recurrenceDayOfMonth) {
    for (let offset = 0; offset < 24; offset++) {
      const year = now.getFullYear();
      const month = now.getMonth() + offset; // Date() normalizes month overflow
      const day = Math.min(
        reminder.recurrenceDayOfMonth,
        daysInMonth(year, (month % 12) + 1),
      );
      const candidate = new Date(
        year,
        month,
        day,
        timeOfDay.hour,
        timeOfDay.minute,
        0,
      );

      if (candidate.getTime() > now.getTime()) {
        return candidate;
      }
    }
  }

  if (
    reminder.recurrenceType === "yearly" &&
    reminder.recurrenceDayOfMonth &&
    reminder.recurrenceMonth
  ) {
    for (let offset = 0; offset < 2; offset++) {
      const year = now.getFullYear() + offset;
      const day = Math.min(
        reminder.recurrenceDayOfMonth,
        daysInMonth(year, reminder.recurrenceMonth),
      );
      const candidate = new Date(
        year,
        reminder.recurrenceMonth - 1,
        day,
        timeOfDay.hour,
        timeOfDay.minute,
        0,
      );

      if (candidate.getTime() > now.getTime()) {
        return candidate;
      }
    }
  }

  return null;
}

function canNotifyOnWeb(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "granted"
  );
}

function fireWebNotification(reminder: Reminder): void {
  new Notification(reminder.title, {
    body: reminder.description || "Reminder",
    icon: "/icons/icon-192.png",
    tag: reminder.id, // a re-fired reminder replaces its old notification
  });
}

function scheduleWebOneShot(reminder: Reminder, notifyAt: Date): void {
  if (!canNotifyOnWeb()) {
    return;
  }

  const delay = notifyAt.getTime() - Date.now();

  if (delay > MAX_WEB_DELAY_MS) {
    return;
  }

  const timer = setTimeout(() => {
    fireWebNotification(reminder);
    webTimers.delete(reminder.id);
  }, delay);

  webTimers.set(reminder.id, timer);
}

function scheduleWebRecurring(reminder: Reminder, notifyAt: Date): void {
  if (!canNotifyOnWeb()) {
    return;
  }

  const delay = notifyAt.getTime() - Date.now();

  if (delay > MAX_WEB_DELAY_MS) {
    return;
  }

  const timer = setTimeout(() => {
    fireWebNotification(reminder);
    webTimers.delete(reminder.id);

    const next = getNextRecurringNotifyAt(reminder);

    if (next) {
      scheduleWebRecurring(reminder, next);
    }
  }, delay);

  webTimers.set(reminder.id, timer);
}

export async function scheduleReminderNotification(
  reminder: Reminder,
): Promise<void> {
  await cancelReminderNotification(reminder.id);

  const isWeb = Capacitor.getPlatform() === "web";

  if (reminder.recurrenceType === "none") {
    if (reminder.completed) {
      return;
    }

    const notifyAt = getOneOffNotifyAt(reminder);

    if (!notifyAt || notifyAt.getTime() <= Date.now()) {
      return;
    }

    if (isWeb) {
      scheduleWebOneShot(reminder, notifyAt);
      return;
    }

    await LocalNotifications.schedule({
      notifications: [
        {
          id: hashToNotificationId(reminder.id),
          title: reminder.title,
          body: reminder.description || "Reminder",
          schedule: { at: notifyAt },
        },
      ],
    });

    return;
  }

  const timeOfDay = getReminderTimeOfDay(reminder);

  if (!timeOfDay) {
    return;
  }

  if (reminder.recurrenceType === "daily") {
    if (isWeb) {
      const notifyAt = getNextRecurringNotifyAt(reminder);
      if (notifyAt) scheduleWebRecurring(reminder, notifyAt);
      return;
    }

    await LocalNotifications.schedule({
      notifications: [
        {
          id: hashToNotificationId(`${reminder.id}-daily`),
          title: reminder.title,
          body: reminder.description || "Reminder",
          schedule: {
            on: { hour: timeOfDay.hour, minute: timeOfDay.minute },
          },
        },
      ],
    });

    return;
  }

  if (reminder.recurrenceType === "weekly" && reminder.recurrenceDays?.length) {
    if (isWeb) {
      const notifyAt = getNextRecurringNotifyAt(reminder);
      if (notifyAt) scheduleWebRecurring(reminder, notifyAt);
      return;
    }

    await LocalNotifications.schedule({
      notifications: reminder.recurrenceDays.map((day) => ({
        id: hashToNotificationId(`${reminder.id}-w${day}`),
        title: reminder.title,
        body: reminder.description || "Reminder",
        schedule: {
          on: {
            weekday: jsWeekdayToPluginWeekday(day),
            hour: timeOfDay.hour,
            minute: timeOfDay.minute,
          },
        },
      })),
    });

    return;
  }

  if (reminder.recurrenceType === "monthly" && reminder.recurrenceDayOfMonth) {
    if (isWeb) {
      const notifyAt = getNextRecurringNotifyAt(reminder);
      if (notifyAt) scheduleWebRecurring(reminder, notifyAt);
      return;
    }

    // `on` with day+hour+minute but no month/year repeats every month -
    // the OS clamps a day that doesn't exist in a given month on its own.
    await LocalNotifications.schedule({
      notifications: [
        {
          id: hashToNotificationId(`${reminder.id}-monthly`),
          title: reminder.title,
          body: reminder.description || "Reminder",
          schedule: {
            on: {
              day: reminder.recurrenceDayOfMonth,
              hour: timeOfDay.hour,
              minute: timeOfDay.minute,
            },
          },
        },
      ],
    });

    return;
  }

  if (
    reminder.recurrenceType === "yearly" &&
    reminder.recurrenceDayOfMonth &&
    reminder.recurrenceMonth
  ) {
    if (isWeb) {
      const notifyAt = getNextRecurringNotifyAt(reminder);
      if (notifyAt) scheduleWebRecurring(reminder, notifyAt);
      return;
    }

    // `on` with month+day+hour+minute but no year repeats every year.
    await LocalNotifications.schedule({
      notifications: [
        {
          id: hashToNotificationId(`${reminder.id}-yearly`),
          title: reminder.title,
          body: reminder.description || "Reminder",
          schedule: {
            on: {
              month: reminder.recurrenceMonth,
              day: reminder.recurrenceDayOfMonth,
              hour: timeOfDay.hour,
              minute: timeOfDay.minute,
            },
          },
        },
      ],
    });
  }
}

export async function cancelReminderNotification(
  reminderId: string,
): Promise<void> {
  const timer = webTimers.get(reminderId);

  if (timer) {
    clearTimeout(timer);
    webTimers.delete(reminderId);
  }

  if (Capacitor.getPlatform() !== "web") {
    await LocalNotifications.cancel({
      notifications: allNotificationIds(reminderId).map((id) => ({ id })),
    });
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Capacitor.getPlatform() === "web") {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return false;
    }

    if (Notification.permission === "granted") {
      return true;
    }

    const permission = await Notification.requestPermission();

    return permission === "granted";
  }

  const { display } = await LocalNotifications.requestPermissions();

  return display === "granted";
}

// In-memory web timers don't survive a page reload, so re-arm reminders
// for whatever reminders are currently loaded. No-op on native, where
// scheduled OS notifications already persist on their own.
export async function rescheduleAllReminders(
  reminders: Reminder[],
): Promise<void> {
  if (Capacitor.getPlatform() !== "web") {
    return;
  }

  for (const reminder of reminders) {
    await scheduleReminderNotification(reminder);
  }
}
