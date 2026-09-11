import { Button } from "@/components/Ui/Button";
import { formatDate } from "@/lib/helpers";
import { formatRecurrence, Reminder } from "@/services/reminder";
import {
  Bell,
  Cake,
  CreditCard,
  Pen,
  Square,
  SquareCheckBig,
  Trash,
} from "lucide-react";

const PRIORITY_COLOR: Record<Reminder["priority"], string> = {
  low: "bg-blue-400/50",
  medium: "bg-yellow-400/50",
  high: "bg-red-500/50",
};

const TYPE_ICON: Record<Reminder["type"], typeof Cake> = {
  general: SquareCheckBig,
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
  onOpen: (type: "add" | "edit" | "delete", data: any) => void;
  onToggle: (id: string) => void;
  completedOverride?: boolean;
  dueToday?: boolean;
}) => {
  const completed = completedOverride ?? data.completed;
  const isRecurring = data.recurrenceType !== "none";
  const canToggle = !isRecurring || dueToday;
  const TypeIcon = TYPE_ICON[data.type];

  return (
    <div className="flex w-full min-w-0" id={data?.id} key={data?.id}>
      <button
        type="button"
        onClick={() => canToggle && onToggle(data.id)}
        disabled={!canToggle}
        className={`flex items-center justify-center border border-white/50 border-r-0 px-2 text-black ${
          canToggle ? "" : "cursor-not-allowed opacity-40"
        }`}
      >
        {completed ? <SquareCheckBig /> : <Square />}
      </button>

      <div
        className={`flex min-w-0 flex-1 justify-between border px-2 text-black border-white/50 ${
          completed
            ? "bg-gray-400/50"
            : canToggle
              ? PRIORITY_COLOR[data.priority]
              : "bg-gray-400/20"
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <TypeIcon size={16} className="shrink-0" />

          <div className="flex flex-col text-left justify-between max-w-[70%]!">
            <span className={`truncate ${completed ? "line-through" : ""}`}>
              {data?.title}
            </span>
            <span className="text-xs capitalize">
              {data.priority}
              {isRecurring && !dueToday ? " · Not due today" : ""}
            </span>
          </div>
        </div>
        <div className="flex flex-col text-right justify-between">
          <span className="flex items-center gap-1 text-xs">
            {data.reminderMinutesBefore !== undefined && (
              <Bell size={12} />
            )}
            {isRecurring
              ? formatRecurrence(data)
              : data.dueDate
                ? formatDate(data.dueDate)
                : "No due date"}
            {data.dueTime ? ` ${data.dueTime}` : ""}
          </span>
        </div>
      </div>

      <div className="flex flex-col h-full">
        <Button
          label=""
          onClick={() => onOpen("edit", data)}
          type="button"
          className="border border-white/50 w-full border-l-0 h-full p-1"
        >
          <Pen />
        </Button>
        <Button
          label=""
          onClick={() => onOpen("delete", data?.id)}
          type="button"
          className="border border-white/50 w-full border-l-0 border-t-0 h-full p-1"
        >
          <Trash />
        </Button>
      </div>
    </div>
  );
};
