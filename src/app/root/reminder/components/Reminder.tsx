"use client";
import { Bell } from "lucide-react";
import { PageHeader } from "@/components/Ui/PageHeader";
import { ReminderModal } from "./ReminderModal";
import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";

import { DeleteModal } from "@/components/Modals/DeleteModal";
import {
  addReminder,
  deleteReminder,
  getCompletedReminderIdsForDate,
  getNextOccurrenceDate,
  getReminders,
  isReminderDueOn,
  Reminder,
  ReminderInput,
  toggleReminderCompletion,
  toggleReminderCompletionOn,
  updateReminder,
} from "@/services/reminder";
import {
  rescheduleAllReminders,
  requestNotificationPermission,
} from "@/lib/notifications";
import { ReminderTile } from "./ReminderTile";

interface ReminderDataType {
  add: boolean;
  delete: string | false;
  edit: Reminder | false;
}

const ModalData: ReminderDataType = {
  add: false,
  delete: false,
  edit: false,
};

type Tab = "recurring" | "one-time";

const TABS: { label: string; value: Tab }[] = [
  { label: "Recurring", value: "recurring" },
  { label: "One-time", value: "one-time" },
];

export const Reminders = () => {
  const today = dayjs().format("YYYY-MM-DD");

  const [activeTab, setActiveTab] = useState<Tab>("recurring");
  const [open, setOpen] = useState<ReminderDataType>(ModalData);
  const [reminderData, setReminderData] = useState<Reminder[]>([]);
  const [completedToday, setCompletedToday] = useState<Set<string>>(
    new Set(),
  );

  useEffect(() => {
    requestNotificationPermission();

    getReminders().then((res: Reminder[]) => {
      setReminderData(res);
      rescheduleAllReminders(res);
    });

    getCompletedReminderIdsForDate(today).then(setCompletedToday);
  }, [today]);

  const visibleReminders = useMemo(
    () =>
      reminderData.filter((reminder) =>
        activeTab === "recurring"
          ? reminder.recurrenceType !== "none"
          : reminder.recurrenceType === "none",
      ),
    [reminderData, activeTab],
  );

  // A reminder whose next (or only) occurrence is still over a month out
  // moves to the "Upcoming" section instead of cluttering the main list -
  // e.g. a birthday, or a flight booked for next spring, shouldn't sit at
  // the top of the list months ahead of when it matters. A reminder with
  // no resolvable date (no due date set, or a weekly one with no days
  // picked yet) just stays in the main list.
  const visibleUntil = useMemo(
    () => dayjs(today).add(1, "month").format("YYYY-MM-DD"),
    [today],
  );

  const { nearReminders, upcomingReminders } = useMemo(() => {
    const near: Reminder[] = [];
    const upcoming: Reminder[] = [];

    for (const reminder of visibleReminders) {
      const nextDate = getNextOccurrenceDate(reminder, today);

      if (nextDate && nextDate > visibleUntil) {
        upcoming.push(reminder);
      } else {
        near.push(reminder);
      }
    }

    return { nearReminders: near, upcomingReminders: upcoming };
  }, [visibleReminders, today, visibleUntil]);

  const onClose = (type: "add" | "edit" | "delete") => {
    setOpen({ ...open, [type]: false });
  };
  const onOpen = (type: "edit" | "delete", data: Reminder | string) => {
    setOpen({ ...open, [type]: data });
  };
  const onSubmit = (data: ReminderInput) => {
    addReminder(data)
      .then((res: Reminder) => {
        setReminderData((prev: Reminder[]) => [...prev, res]);
      })
      .catch((e: unknown) => console.error(e));
  };

  const onDelete = () => {
    if (open.delete)
      deleteReminder(open?.delete)
        .then(() => {
          setReminderData((prev: Reminder[]) =>
            prev?.filter((reminder: Reminder) => reminder?.id !== open?.delete),
          );
        })
        .catch((e: unknown) => console.error(e));
  };

  const onEdit = (data: ReminderInput) => {
    if (open?.edit)
      updateReminder(open?.edit?.id, data)
        .then((res: Reminder | undefined) => {
          if (!res) return;

          setReminderData((prev) =>
            prev.map((reminder) => (reminder.id === res.id ? res : reminder)),
          );
        })
        .catch((e: unknown) => console.error(e));
  };

  const onToggle = (id: string) => {
    toggleReminderCompletion(id)
      .then((res: Reminder | undefined) => {
        if (!res) return;

        setReminderData((prev) =>
          prev.map((reminder) => (reminder.id === res.id ? res : reminder)),
        );
      })
      .catch((e: unknown) => console.error(e));
  };

  const onToggleRecurring = (id: string) => {
    const reminder = reminderData.find((r) => r.id === id);

    // A recurring reminder can only be marked complete for a date it's
    // actually due on - otherwise the completion would be recorded under
    // today while the reminder's own due date stays unmarked.
    if (!reminder || !isReminderDueOn(reminder, today)) return;

    toggleReminderCompletionOn(id, today)
      .then((isCompleted) => {
        setCompletedToday((prev) => {
          const next = new Set(prev);

          if (isCompleted) {
            next.add(id);
          } else {
            next.delete(id);
          }

          return next;
        });
      })
      .catch((e: unknown) => console.error(e));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reminders"
        subtitle={dayjs(today).format("dddd, D MMMM")}
        actionLabel="Add"
        onAction={() => setOpen({ ...open, add: true })}
      />

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface p-1">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setActiveTab(tab.value)}
            className={`rounded-lg py-2 text-sm font-medium transition-colors ${
              activeTab === tab.value
                ? "bg-surface-3 text-primary"
                : "text-muted hover:text-secondary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* list */}
      <div className="space-y-2">
        {visibleReminders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Bell size={22} />
            </span>
            <div>
              <p className="text-primary">
                No {activeTab === "recurring" ? "recurring" : "one-time"} reminders
              </p>
              <p className="text-sm text-muted">Tap Add to create one</p>
            </div>
          </div>
        ) : nearReminders.length === 0 ? (
          <p className="rounded-2xl bg-surface py-6 text-center text-sm text-muted">
            Nothing due within a month — see Upcoming below
          </p>
        ) : (
          nearReminders.map((reminder: Reminder) =>
            activeTab === "recurring" ? (
              <ReminderTile
                key={reminder.id}
                data={reminder}
                onOpen={onOpen}
                onToggle={onToggleRecurring}
                completedOverride={completedToday.has(reminder.id)}
                dueToday={isReminderDueOn(reminder, today)}
              />
            ) : (
              <ReminderTile
                key={reminder.id}
                data={reminder}
                onOpen={onOpen}
                onToggle={onToggle}
              />
            ),
          )
        )}
      </div>

      {/* upcoming (reminders more than a month from their next/only occurrence) */}
      {upcomingReminders.length > 0 && (
        <div className="space-y-2">
          <h2 className="px-1 text-xs font-medium uppercase tracking-wider text-muted">
            Upcoming
          </h2>

          {upcomingReminders.map((reminder) =>
            activeTab === "recurring" ? (
              <ReminderTile
                key={reminder.id}
                data={reminder}
                onOpen={onOpen}
                onToggle={onToggleRecurring}
                completedOverride={completedToday.has(reminder.id)}
                dueToday={false}
              />
            ) : (
              <ReminderTile
                key={reminder.id}
                data={reminder}
                onOpen={onOpen}
                onToggle={onToggle}
              />
            ),
          )}
        </div>
      )}

      {/* Mounted only while open so its form state is seeded fresh each time */}
      {(open.add || open.edit !== false) && (
        <ReminderModal
          data={open.edit}
          close={() => (open.edit !== false ? onClose("edit") : onClose("add"))}
          onSubmit={open.edit !== false ? onEdit : onSubmit}
        />
      )}
      <DeleteModal
        onSubmit={onDelete}
        open={open.delete !== false}
        close={() => onClose("delete")}
      />
    </div>
  );
};
