"use client";

import { useEffect, useMemo, useState } from "react";
import dayjs, { Dayjs } from "dayjs";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatDate } from "@/lib/helpers";
import {
  getCompletedReminderIdsInRange,
  getReminders,
  isReminderDueOn,
  PRIORITY_WEIGHT,
  Reminder,
} from "@/services/reminder";

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

const PRIORITY_DOT: Record<Reminder["priority"], string> = {
  high: "bg-danger",
  medium: "bg-warning",
  low: "bg-info",
};

export const ReminderCalendar = () => {
  const router = useRouter();
  const today = dayjs().format("YYYY-MM-DD");

  const [month, setMonth] = useState<Dayjs>(() => dayjs().startOf("month"));
  const [selectedDate, setSelectedDate] = useState(today);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [completionsByDate, setCompletionsByDate] = useState<
    Map<string, Set<string>>
  >(new Map());

  useEffect(() => {
    getReminders().then(setReminders);
  }, []);

  const daysInMonth = month.daysInMonth();
  const leadingBlanks = month.day();
  const days = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => month.date(i + 1)),
    [month, daysInMonth],
  );

  // Per-date completions for every visible day, so the calendar dots can
  // reflect whether a day's recurring reminders are done - not just due.
  useEffect(() => {
    if (days.length === 0) return;

    const start = days[0].format("YYYY-MM-DD");
    const end = days[days.length - 1].format("YYYY-MM-DD");

    getCompletedReminderIdsInRange(start, end).then(setCompletionsByDate);
  }, [days]);

  // Reminders due on each visible calendar day - covers both one-off
  // reminders (exact dueDate match) and recurring ones (recurrence match).
  const remindersByDate = useMemo(() => {
    const map = new Map<string, Reminder[]>();

    for (const day of days) {
      const dateStr = day.format("YYYY-MM-DD");
      const due = reminders.filter((reminder) => isReminderDueOn(reminder, dateStr));

      if (due.length > 0) {
        map.set(dateStr, due);
      }
    }

    return map;
  }, [days, reminders]);

  const isCompletedOn = (reminder: Reminder, dateStr: string) =>
    reminder.recurrenceType === "none"
      ? reminder.completed
      : (completionsByDate.get(dateStr)?.has(reminder.id) ?? false);

  const isCompleted = (reminder: Reminder) => isCompletedOn(reminder, selectedDate);

  const selectedReminders = useMemo(() => {
    const list = remindersByDate.get(selectedDate) ?? [];

    return [...list].sort(
      (a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority],
    );
  }, [remindersByDate, selectedDate]);

  const topReminders = selectedReminders.slice(0, 3);
  const hasMore = selectedReminders.length > 3;

  return (
    <div className="rounded-2xl bg-surface-2 p-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMonth((m) => m.subtract(1, "month"))}
        >
          <ChevronLeft size={18} />
        </button>

        <span className="font-semibold">{month.format("MMMM YYYY")}</span>

        <button
          type="button"
          onClick={() => setMonth((m) => m.add(1, "month"))}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-muted">
        {WEEKDAY_LABELS.map((label, i) => (
          <div key={i}>{label}</div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: leadingBlanks }).map((_, i) => (
          <div key={`blank-${i}`} />
        ))}

        {days.map((day) => {
          const dateStr = day.format("YYYY-MM-DD");
          const isToday = dateStr === today;
          const isSelected = dateStr === selectedDate;
          const dayReminders = remindersByDate.get(dateStr) ?? [];
          const allDone =
            dayReminders.length > 0 &&
            dayReminders.every((reminder) => isCompletedOn(reminder, dateStr));

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => setSelectedDate(dateStr)}
              className={`relative mx-auto flex h-8 w-8 flex-col items-center justify-center rounded-full text-sm ${
                isSelected
                  ? "bg-accent text-on-accent font-semibold"
                  : isToday
                    ? "bg-accent-soft text-accent font-semibold"
                    : "text-secondary hover:bg-surface-3"
              }`}
            >
              {day.date()}

              {dayReminders.length > 0 && (
                <span
                  className={`absolute bottom-0.5 h-1 w-1 rounded-full ${
                    allDone
                      ? "bg-success"
                      : isSelected
                        ? "bg-on-accent"
                        : "bg-accent"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <p className="text-sm font-semibold">
          {selectedDate === today
            ? "Today's Reminders"
            : `Reminders on ${formatDate(selectedDate)}`}
        </p>

        {topReminders.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No reminders</p>
        ) : (
          <div className="mt-2 space-y-2">
            {topReminders.map((reminder) => (
              <div
                key={reminder.id}
                className="flex items-center justify-between gap-2"
              >
                <span
                  className={`truncate text-sm ${
                    isCompleted(reminder) ? "line-through text-muted" : ""
                  }`}
                >
                  {reminder.title}
                </span>

                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${PRIORITY_DOT[reminder.priority]}`}
                />
              </div>
            ))}
          </div>
        )}

        {hasMore && (
          <button
            type="button"
            onClick={() => router.push("/root/reminder")}
            className="mt-2 text-xs font-medium text-accent"
          >
            Show more
          </button>
        )}
      </div>
    </div>
  );
};
