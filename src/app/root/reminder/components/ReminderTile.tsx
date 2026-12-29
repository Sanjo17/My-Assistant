import { formatDate } from "@/lib/helpers";
import { formatRecurrence, Reminder } from "@/services/reminder";
import {
  Bell,
  Cake,
  Check,
  CreditCard,
  Pen,
  Trash,
} from "lucide-react";

// A small dot is enough to signal priority - full-colour tile
// backgrounds made the list loud and tiring to scan.
const PRIORITY_DOT: Record<Reminder["priority"], string> = {
  low: "bg-info",
  medium: "bg-warning",
  high: "bg-danger",
};

// General reminders get no icon - only the special types need a cue.
const TYPE_ICON: Partial<Record<Reminder["type"], typeof Cake>> = {
  birthday: Cake,
  payment: CreditCard,
};

export const ReminderTile = ({
  data,
  onOpen,
  onToggle,
  completedOverride,
  dueToday = true,
}: {
  data: Reminder;
  onOpen: (type: "edit" | "delete", data: Reminder | string) => void;
  onToggle: (id: string) => void;
  completedOverride?: boolean;
  dueToday?: boolean;
}) => {
  const completed = completedOverride ?? data.completed;
  const isRecurring = data.recurrenceType !== "none";
  const canToggle = !isRecurring || dueToday;
  const TypeIcon = TYPE_ICON[data.type];

  const schedule = isRecurring
    ? formatRecurrence(data)
    : data.dueDate
      ? formatDate(data.dueDate)
      : "No due date";

  return (
    <div
      className={`flex w-full min-w-0 items-center gap-3 rounded-2xl bg-surface-2 py-2.5 pl-3 pr-1.5 transition-opacity ${
        completed || !canToggle ? "opacity-60" : ""
      }`}
      id={data.id}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={completed}
        aria-label={`Mark ${data.title} ${completed ? "not done" : "done"}`}
        onClick={() => canToggle && onToggle(data.id)}
        disabled={!canToggle}
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          completed
            ? "border-accent bg-accent text-on-accent"
            : "border-border-light hover:border-accent"
        } ${canToggle ? "" : "cursor-not-allowed"}`}
      >
        {completed && <Check size={14} strokeWidth={3} />}
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        <span
          className={`flex min-w-0 items-center gap-1.5 ${
            completed ? "text-muted line-through" : "text-primary"
          }`}
        >
          {TypeIcon && <TypeIcon size={14} className="shrink-0 text-muted" />}
          <span className="truncate">{data.title}</span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${PRIORITY_DOT[data.priority]}`}
            title={`${data.priority} priority`}
          />
          <span className="truncate">
            {schedule}
            {data.dueTime ? ` · ${data.dueTime}` : ""}
            {isRecurring && !dueToday ? " · not today" : ""}
          </span>
          {data.reminderMinutesBefore !== undefined && (
            <Bell size={11} className="shrink-0" aria-label="Notification on" />
          )}
        </span>
      </div>

      <div className="flex shrink-0 items-center">
        <button
          type="button"
          aria-label={`Edit ${data.title}`}
          onClick={() => onOpen("edit", data)}
          className="rounded-full p-2 text-muted hover:bg-surface-3 hover:text-primary"
        >
          <Pen size={15} />
        </button>
        <button
          type="button"
          aria-label={`Delete ${data.title}`}
          onClick={() => onOpen("delete", data.id)}
          className="rounded-full p-2 text-muted hover:bg-surface-3 hover:text-danger"
        >
          <Trash size={15} />
        </button>
      </div>
    </div>
  );
};
