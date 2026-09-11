"use client";
import { Button } from "@/components/Ui/Button";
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

  const handleAddReminder = () => {
    setOpen({ ...open, add: true });
  };
  const onClose = (type: "add" | "edit" | "delete") => {
    setOpen({ ...open, [type]: false });
  };
  const onOpen = (type: "add" | "edit" | "delete", data: any) => {
    if (type === "add") {
      setOpen({ ...open, [type]: true });
    } else {
      setOpen({ ...open, [type]: data });
    }
  };
  const onSubmit = (data: ReminderInput) => {
    addReminder(data)
      .then((res: Reminder) => {
        setReminderData((prev: Reminder[]) => [...prev, res]);
      })
      .catch((e: any) => {
        console.log(e);
      });
  };

  const onDelete = () => {
    if (open.delete)
      deleteReminder(open?.delete)
        .then(() => {
          setReminderData((prev: Reminder[]) =>
            prev?.filter((reminder: Reminder) => reminder?.id !== open?.delete),
          );
        })
        .catch((e: any) => {
          console.log(e);
        });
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
        .catch((e: any) => {
          console.log(e);
        });
  };

  const onToggle = (id: string) => {
    toggleReminderCompletion(id)
      .then((res: Reminder | undefined) => {
        if (!res) return;

        setReminderData((prev) =>
          prev.map((reminder) => (reminder.id === res.id ? res : reminder)),
        );
      })
      .catch((e: any) => {
        console.log(e);
      });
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
      .catch((e: any) => {
        console.log(e);
      });
  };

  return (
    <div className="space-y-10">
      <div className="flex justify-between items-center">
        <h1 className=" text-lg">Reminders</h1>
        <Button
          label="Add Reminder"
          onClick={handleAddReminder}
          type="button"
          bgColor="white"
          textColor="black"
          className="p-2 text-sm"
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 px-2">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setActiveTab(tab.value)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              activeTab === tab.value
                ? "bg-accent text-white"
                : "bg-surface-2 text-secondary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* list */}
      <div className="space-y-2 px-2">
        {visibleReminders.length === 0 ? (
          <div className="flex justify-center h-full items-center text-sm text-accent-soft">
            Add {activeTab === "recurring" ? "Recurring" : "One-time"} Reminders
          </div>
        ) : nearReminders.length === 0 ? (
          <div className="flex justify-center h-full items-center text-sm text-accent-soft">
            Nothing due within a month - see Upcoming below
          </div>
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
        <div className="space-y-2 px-2">
          <p className="text-sm font-semibold text-secondary">Upcoming</p>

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

      <ReminderModal
        open={open.add || open.edit !== false}
        data={open.edit}
        close={() => (open.edit !== false ? onClose("edit") : onClose("add"))}
        onSubmit={open?.edit !== false ? onEdit : onSubmit}
      />
      <DeleteModal
        onSubmit={onDelete}
        open={open.delete !== false}
        close={() => onClose("delete")}
      />
    </div>
  );
};
