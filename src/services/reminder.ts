import { getDb, persist } from "@/lib/db";
import { cancelReminderNotification, scheduleReminderNotification } from "@/lib/notifications";

export type ReminderPriority = "low" | "medium" | "high";

// What the reminder represents - drives icon/label, not behavior.
export type ReminderType = "general" | "birthday" | "payment";

// How often it recurs. "none" is a one-off reminder with a fixed due date
// (what used to be a "milestone" task) - every other value repeats forever.
export type RecurrenceType = "none" | "daily" | "weekly" | "monthly" | "yearly";

export type Reminder = {
  id: string;
  title: string;
  description?: string;
  type: ReminderType;
  recurrenceType: RecurrenceType;
  recurrenceDays?: number[]; // 0 (Sun) - 6 (Sat), only for recurrenceType "weekly"
  recurrenceDayOfMonth?: number; // 1-31, for "monthly" and "yearly"
  recurrenceMonth?: number; // 1-12, only for "yearly"
  dueDate?: string; // only for recurrenceType "none"
  dueTime?: string;
  reminderMinutesBefore?: number;
  completed: boolean;
  priority: ReminderPriority;
  transactionId?: string;
  habitId?: string;
  createdAt: string;
  updatedAt: string;
};

export type ReminderInput = {
  title: string;
  description?: string;
  type?: ReminderType;
  recurrenceType?: RecurrenceType;
  recurrenceDays?: number[];
  recurrenceDayOfMonth?: number;
  recurrenceMonth?: number;
  dueDate?: string;
  dueTime?: string;
  reminderMinutesBefore?: number;
  completed?: boolean;
  priority?: ReminderPriority;
  transactionId?: string;
  habitId?: string;
};

export type ReminderSortField = "dueDate" | "priority" | "title" | "createdAt";
export type ReminderSortOrder = "asc" | "desc";

export type ReminderFilters = {
  type?: ReminderType;
  recurring?: boolean; // true = recurrenceType !== "none", false = "none"
  completed?: boolean;
  priority?: ReminderPriority;
  habitId?: string;
  dueDate?: string;
  search?: string;

  sortBy?: ReminderSortField;
  sortOrder?: ReminderSortOrder;
};

export const PRIORITY_WEIGHT: Record<ReminderPriority, number> = {
  low: 0,
  medium: 1,
  high: 2,
};

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

type ReminderRow = Omit<
  Reminder,
  "completed" | "recurrenceDays" | "recurrenceDayOfMonth" | "recurrenceMonth"
> & {
  completed: number;
  recurrenceDays: string | null;
  recurrenceDayOfMonth: number | null;
  recurrenceMonth: number | null;
};

function mapRow(row: ReminderRow): Reminder {
  return {
    ...row,
    completed: Boolean(row.completed),
    recurrenceDays: row.recurrenceDays
      ? row.recurrenceDays
          .split(",")
          .map((day: string) => Number(day))
      : undefined,
    recurrenceDayOfMonth: row.recurrenceDayOfMonth ?? undefined,
    recurrenceMonth: row.recurrenceMonth ?? undefined,
  };
}

async function readAll(): Promise<Reminder[]> {
  const db = await getDb();

  const { values } = await db.query(
    "SELECT * FROM reminders",
  );

  return ((values ?? []) as ReminderRow[]).map(mapRow);
}

function daysInMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate();
}

// A day-of-month recurrence clamps to the last day of shorter months -
// e.g. "the 31st" fires on day 30 in a 30-day month, day 28/29 in February.
function matchesDayOfMonth(date: Date, targetDay: number): boolean {
  const effectiveDay = Math.min(
    targetDay,
    daysInMonth(date.getFullYear(), date.getMonth() + 1),
  );

  return date.getDate() === effectiveDay;
}

// Whether a reminder (recurring or one-off) is due on a given date.
export function isReminderDueOn(reminder: Reminder, date: string): boolean {
  if (reminder.recurrenceType === "none") {
    return reminder.dueDate === date;
  }

  if (reminder.recurrenceType === "daily") {
    return true;
  }

  const target = new Date(`${date}T00:00:00`);

  if (reminder.recurrenceType === "weekly") {
    return reminder.recurrenceDays?.includes(target.getDay()) ?? false;
  }

  if (reminder.recurrenceType === "monthly") {
    if (!reminder.recurrenceDayOfMonth) {
      return false;
    }

    return matchesDayOfMonth(target, reminder.recurrenceDayOfMonth);
  }

  if (reminder.recurrenceType === "yearly") {
    if (!reminder.recurrenceDayOfMonth || !reminder.recurrenceMonth) {
      return false;
    }

    return (
      target.getMonth() + 1 === reminder.recurrenceMonth &&
      matchesDayOfMonth(target, reminder.recurrenceDayOfMonth)
    );
  }

  return false;
}

function formatDateYMD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Earliest date on/after fromDate that the reminder is next due - null if
// it has nothing scheduled (e.g. a one-off with no due date, or a weekly
// reminder with no days picked yet). Used to decide how far out a
// recurring reminder's next occurrence actually is, not just whether a
// specific calendar date matches.
export function getNextOccurrenceDate(
  reminder: Reminder,
  fromDate: string,
): string | null {
  if (reminder.recurrenceType === "none") {
    return reminder.dueDate ?? null;
  }

  const cursor = new Date(`${fromDate}T00:00:00`);

  // A year comfortably covers every recurrence type, including yearly.
  for (let i = 0; i < 366; i++) {
    const dateStr = formatDateYMD(cursor);

    if (isReminderDueOn(reminder, dateStr)) {
      return dateStr;
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  return null;
}

export function formatRecurrence(reminder: Reminder): string {
  switch (reminder.recurrenceType) {
    case "daily":
      return "Every day";

    case "weekly":
      return reminder.recurrenceDays?.length
        ? [...reminder.recurrenceDays]
            .sort((a, b) => a - b)
            .map((day) => WEEKDAY_LABELS[day])
            .join(", ")
        : "No recurrence set";

    case "monthly":
      return reminder.recurrenceDayOfMonth
        ? `Day ${reminder.recurrenceDayOfMonth} of every month`
        : "No recurrence set";

    case "yearly":
      return reminder.recurrenceDayOfMonth && reminder.recurrenceMonth
        ? `${MONTH_LABELS[reminder.recurrenceMonth - 1]} ${reminder.recurrenceDayOfMonth} every year`
        : "No recurrence set";

    default:
      return "One-time";
  }
}

export async function getReminders(
  filters: ReminderFilters = {},
): Promise<Reminder[]> {
  let reminders = await readAll();

  if (filters.type) {
    reminders = reminders.filter((reminder) => reminder.type === filters.type);
  }

  if (filters.recurring !== undefined) {
    reminders = reminders.filter((reminder) =>
      filters.recurring
        ? reminder.recurrenceType !== "none"
        : reminder.recurrenceType === "none",
    );
  }

  if (filters.completed !== undefined) {
    reminders = reminders.filter(
      (reminder) => reminder.completed === filters.completed,
    );
  }

  if (filters.priority) {
    reminders = reminders.filter(
      (reminder) => reminder.priority === filters.priority,
    );
  }

  if (filters.habitId) {
    reminders = reminders.filter(
      (reminder) => reminder.habitId === filters.habitId,
    );
  }

  if (filters.dueDate) {
    reminders = reminders.filter(
      (reminder) => reminder.dueDate === filters.dueDate,
    );
  }

  if (filters.search?.trim()) {
    const search = filters.search.trim().toLowerCase();

    reminders = reminders.filter((reminder) => {
      return (
        reminder.title.toLowerCase().includes(search) ||
        reminder.description?.toLowerCase().includes(search)
      );
    });
  }

  const sortBy = filters.sortBy ?? "dueDate";
  const sortOrder = filters.sortOrder ?? "asc";

  reminders.sort((a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case "priority":
        comparison =
          PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
        break;

      case "title":
        comparison = a.title.localeCompare(b.title);
        break;

      case "createdAt":
        comparison =
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        break;

      case "dueDate":
      default:
        // Reminders with no due date sort last
        if (!a.dueDate && !b.dueDate) {
          comparison = 0;
        } else if (!a.dueDate) {
          comparison = 1;
        } else if (!b.dueDate) {
          comparison = -1;
        } else {
          comparison =
            new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        }
        break;
    }

    return sortOrder === "asc" ? comparison : -comparison;
  });

  return reminders;
}

export async function getReminderById(
  id: string,
): Promise<Reminder | undefined> {
  const db = await getDb();

  const { values } = await db.query(
    "SELECT * FROM reminders WHERE id = ?",
    [id],
  );

  const row = (values ?? [])[0] as ReminderRow | undefined;

  return row ? mapRow(row) : undefined;
}

export async function addReminder(
  input: ReminderInput,
): Promise<Reminder> {
  const db = await getDb();

  const now = new Date().toISOString();

  const reminder: Reminder = {
    id: crypto.randomUUID(),
    title: input.title,
    description: input.description,
    type: input.type ?? "general",
    recurrenceType: input.recurrenceType ?? "none",
    recurrenceDays: input.recurrenceDays,
    recurrenceDayOfMonth: input.recurrenceDayOfMonth,
    recurrenceMonth: input.recurrenceMonth,
    dueDate: input.dueDate,
    dueTime: input.dueTime,
    reminderMinutesBefore: input.reminderMinutesBefore,
    completed: input.completed ?? false,
    priority: input.priority ?? "medium",
    transactionId: input.transactionId,
    habitId: input.habitId,
    createdAt: now,
    updatedAt: now,
  };

  await db.run(
    `INSERT INTO reminders
      (id, title, description, type, recurrenceType, recurrenceDays, recurrenceDayOfMonth, recurrenceMonth, dueDate, dueTime, reminderMinutesBefore, completed, priority, transactionId, habitId, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      reminder.id,
      reminder.title,
      reminder.description ?? null,
      reminder.type,
      reminder.recurrenceType,
      reminder.recurrenceDays?.join(",") ?? null,
      reminder.recurrenceDayOfMonth ?? null,
      reminder.recurrenceMonth ?? null,
      reminder.dueDate ?? null,
      reminder.dueTime ?? null,
      reminder.reminderMinutesBefore ?? null,
      reminder.completed ? 1 : 0,
      reminder.priority,
      reminder.transactionId ?? null,
      reminder.habitId ?? null,
      reminder.createdAt,
      reminder.updatedAt,
    ],
  );

  await persist();
  await scheduleReminderNotification(reminder);

  return reminder;
}

export async function updateReminder(
  id: string,
  input: Partial<ReminderInput>,
): Promise<Reminder | undefined> {
  const existing = await getReminderById(id);

  if (!existing) {
    return undefined;
  }

  const updated: Reminder = {
    ...existing,
    ...input,
    updatedAt: new Date().toISOString(),
  };

  const db = await getDb();

  await db.run(
    `UPDATE reminders
     SET title = ?, description = ?, type = ?, recurrenceType = ?, recurrenceDays = ?, recurrenceDayOfMonth = ?, recurrenceMonth = ?, dueDate = ?, dueTime = ?, reminderMinutesBefore = ?, completed = ?, priority = ?, transactionId = ?, habitId = ?, updatedAt = ?
     WHERE id = ?`,
    [
      updated.title,
      updated.description ?? null,
      updated.type,
      updated.recurrenceType,
      updated.recurrenceDays?.join(",") ?? null,
      updated.recurrenceDayOfMonth ?? null,
      updated.recurrenceMonth ?? null,
      updated.dueDate ?? null,
      updated.dueTime ?? null,
      updated.reminderMinutesBefore ?? null,
      updated.completed ? 1 : 0,
      updated.priority,
      updated.transactionId ?? null,
      updated.habitId ?? null,
      updated.updatedAt,
      id,
    ],
  );

  await persist();
  await scheduleReminderNotification(updated);

  return updated;
}

export async function toggleReminderCompletion(
  id: string,
): Promise<Reminder | undefined> {
  const existing = await getReminderById(id);

  if (!existing) {
    return undefined;
  }

  return updateReminder(id, { completed: !existing.completed });
}

export async function deleteReminder(
  id: string,
): Promise<{
  result: boolean;
  id: string;
}> {
  const db = await getDb();

  const { changes } = await db.run(
    "DELETE FROM reminders WHERE id = ?",
    [id],
  );

  await db.run(
    "DELETE FROM reminder_completions WHERE reminderId = ?",
    [id],
  );

  await persist();
  await cancelReminderNotification(id);

  return {
    result: (changes?.changes ?? 0) > 0,
    id,
  };
}

export async function clearReminders(): Promise<void> {
  const db = await getDb();

  const { values } = await db.query("SELECT id FROM reminders");

  await db.execute("DELETE FROM reminders;");
  await db.execute("DELETE FROM reminder_completions;");

  await persist();

  for (const row of values ?? []) {
    await cancelReminderNotification(row.id);
  }
}

// -------------------------
// Per-date completion (recurring reminders)
// -------------------------

export async function isReminderCompletedOn(
  reminderId: string,
  date: string,
): Promise<boolean> {
  const db = await getDb();

  const { values } = await db.query(
    "SELECT id FROM reminder_completions WHERE reminderId = ? AND date = ?",
    [reminderId, date],
  );

  return (values ?? []).length > 0;
}

export async function getCompletedReminderIdsForDate(
  date: string,
): Promise<Set<string>> {
  const db = await getDb();

  const { values } = await db.query(
    "SELECT reminderId FROM reminder_completions WHERE date = ?",
    [date],
  );

  return new Set((values ?? []).map((row: { reminderId: string }) => row.reminderId));
}

// Completed reminder ids grouped by date, for every date in [startDate, endDate]
// - lets the calendar show per-day completion without one query per day.
export async function getCompletedReminderIdsInRange(
  startDate: string,
  endDate: string,
): Promise<Map<string, Set<string>>> {
  const db = await getDb();

  const { values } = await db.query(
    "SELECT reminderId, date FROM reminder_completions WHERE date BETWEEN ? AND ?",
    [startDate, endDate],
  );

  const map = new Map<string, Set<string>>();

  for (const row of values ?? []) {
    if (!map.has(row.date)) {
      map.set(row.date, new Set());
    }

    map.get(row.date)!.add(row.reminderId);
  }

  return map;
}

export async function setReminderCompletion(
  reminderId: string,
  date: string,
  completed: boolean,
): Promise<void> {
  const db = await getDb();

  if (completed) {
    await db.run(
      `INSERT INTO reminder_completions (id, reminderId, date, completedAt)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(reminderId, date) DO NOTHING`,
      [crypto.randomUUID(), reminderId, date, new Date().toISOString()],
    );
  } else {
    await db.run(
      "DELETE FROM reminder_completions WHERE reminderId = ? AND date = ?",
      [reminderId, date],
    );
  }

  await persist();
}

export async function toggleReminderCompletionOn(
  reminderId: string,
  date: string,
): Promise<boolean> {
  const isCompleted = await isReminderCompletedOn(reminderId, date);

  await setReminderCompletion(reminderId, date, !isCompleted);

  return !isCompleted;
}
