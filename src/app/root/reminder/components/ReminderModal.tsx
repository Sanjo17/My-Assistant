"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/Modals/Modal";
import { Form } from "@/components/Ui/Form";
import { Input } from "@/components/Ui/Input";
import { Select } from "@/components/Ui/Select";
import { ReminderInput, ReminderType, RecurrenceType } from "@/services/reminder";

interface Props {
  open: boolean;
  close: () => void;
  onSubmit: (data: ReminderInput) => void;
  data: ReminderInput | false;
}

const WEEKDAYS = [
  { label: "S", value: 0 },
  { label: "M", value: 1 },
  { label: "T", value: 2 },
  { label: "W", value: 3 },
  { label: "T", value: 4 },
  { label: "F", value: 5 },
  { label: "S", value: 6 },
];

const MONTHS = [
  { label: "January", value: 1 },
  { label: "February", value: 2 },
  { label: "March", value: 3 },
  { label: "April", value: 4 },
  { label: "May", value: 5 },
  { label: "June", value: 6 },
  { label: "July", value: 7 },
  { label: "August", value: 8 },
  { label: "September", value: 9 },
  { label: "October", value: 10 },
  { label: "November", value: 11 },
  { label: "December", value: 12 },
];

const TYPE_OPTIONS: { label: string; value: ReminderType }[] = [
  { label: "General", value: "general" },
  { label: "Birthday", value: "birthday" },
  { label: "Payment", value: "payment" },
];

const RECURRENCE_OPTIONS: { label: string; value: RecurrenceType }[] = [
  { label: "One-time", value: "none" },
  { label: "Every day", value: "daily" },
  { label: "Specific days of the week", value: "weekly" },
  { label: "Every month", value: "monthly" },
  { label: "Every year", value: "yearly" },
];

const REMINDER_OPTIONS = [
  { label: "No reminder", value: "none" },
  { label: "At due time", value: "0" },
  { label: "5 minutes before", value: "5" },
  { label: "15 minutes before", value: "15" },
  { label: "30 minutes before", value: "30" },
  { label: "1 hour before", value: "60" },
];

// A picked type nudges the recurrence toward what's typically wanted -
// the field right below stays fully editable if that guess is wrong.
const DEFAULT_RECURRENCE_FOR_TYPE: Record<ReminderType, RecurrenceType> = {
  general: "none",
  birthday: "yearly",
  payment: "monthly",
};

const emptyReminder = (): ReminderInput => ({
  title: "",
  description: "",
  type: "general",
  recurrenceType: "none",
  recurrenceDays: [],
  dueDate: "",
  dueTime: "",
  reminderMinutesBefore: undefined,
  priority: "medium",
});

export const ReminderModal = ({ open, close, onSubmit, data }: Props) => {
  const dataM: ReminderInput = data !== false ? data : emptyReminder();

  const [formData, setFormData] = useState<ReminderInput>(dataM);

  useEffect(() => {
    if (!open) return;

    setFormData(data !== false ? { ...data } : emptyReminder());
  }, [open, data]);

  const recurrenceType = formData.recurrenceType ?? "none";
  const isRecurring = recurrenceType !== "none";
  const isWeekly = recurrenceType === "weekly";
  const isMonthly = recurrenceType === "monthly";
  const isYearly = recurrenceType === "yearly";

  const handleChange = (field: keyof ReminderInput, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleTypeChange = (value: string) => {
    const type = value as ReminderType;

    setFormData((prev) => ({
      ...prev,
      type,
      recurrenceType: DEFAULT_RECURRENCE_FOR_TYPE[type],
    }));
  };

  const handleRecurrenceTypeChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      recurrenceType: value as RecurrenceType,
      dueDate: value === "none" ? prev.dueDate : undefined,
    }));
  };

  const toggleWeekday = (day: number) => {
    setFormData((prev) => {
      const days = prev.recurrenceDays ?? [];

      return {
        ...prev,
        recurrenceDays: days.includes(day)
          ? days.filter((d) => d !== day)
          : [...days, day],
      };
    });
  };

  const handleNumberChange = (
    field: "recurrenceDayOfMonth" | "recurrenceMonth",
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value === "" ? undefined : Number(value),
    }));
  };

  const handleReminderChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      reminderMinutesBefore: value === "none" ? undefined : Number(value),
    }));
  };

  const handleSubmit = (event: any) => {
    event.preventDefault();
    onSubmit(formData);
    close();
    setFormData(emptyReminder());
  };

  const onCancel = () => {
    setFormData(emptyReminder());
    close();
  };

  const reminderDisabled = isRecurring
    ? !formData.dueTime ||
      (isWeekly && !formData.recurrenceDays?.length) ||
      (isMonthly && !formData.recurrenceDayOfMonth) ||
      (isYearly && (!formData.recurrenceDayOfMonth || !formData.recurrenceMonth))
    : !formData.dueDate || !formData.dueTime;

  return (
    <Modal
      title={data !== false ? "Edit Reminder" : "Add Reminder"}
      close={close}
      open={open}
      key="reminder-modal"
      onCancel={onCancel}
      onSubmit={() => {
        const form = document.getElementById(
          "reminder-form",
        ) as HTMLFormElement;

        form?.requestSubmit();
      }}
      submitLoading={false}
    >
      <Form onSubmit={handleSubmit} id="reminder-form">
        <Select
          label="Type"
          name="type"
          value={formData.type ?? "general"}
          onChange={(e) => handleTypeChange(e.target.value)}
          options={TYPE_OPTIONS}
          required
        />

        <Input
          label="Title"
          type="text"
          name="title"
          placeholder="Enter reminder title"
          value={formData.title}
          onChange={(e) => handleChange("title", e.target.value)}
          required
        />

        <Input
          label="Description"
          type="text"
          name="description"
          placeholder="Optional description"
          value={formData.description ?? ""}
          onChange={(e) => handleChange("description", e.target.value)}
        />

        <Select
          label="Priority"
          name="priority"
          value={formData.priority ?? "medium"}
          onChange={(e) => handleChange("priority", e.target.value)}
          options={[
            { label: "Low", value: "low" },
            { label: "Medium", value: "medium" },
            { label: "High", value: "high" },
          ]}
          required
        />

        <Select
          label="Recurrence"
          name="recurrenceType"
          value={recurrenceType}
          onChange={(e) => handleRecurrenceTypeChange(e.target.value)}
          options={RECURRENCE_OPTIONS}
          required
        />

        {recurrenceType === "none" && (
          <Input
            label="Due Date"
            type="date"
            name="dueDate"
            value={formData.dueDate ?? ""}
            onChange={(e) => handleChange("dueDate", e.target.value)}
          />
        )}

        {isWeekly && (
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-primary">Days</label>

            <div className="flex gap-1">
              {WEEKDAYS.map((day) => {
                const active = formData.recurrenceDays?.includes(day.value);

                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleWeekday(day.value)}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm ${
                      active
                        ? "border-accent bg-accent text-white"
                        : "border-border text-secondary"
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isMonthly && (
          <Input
            label="Day of month"
            type="number"
            name="recurrenceDayOfMonth"
            min={1}
            max={31}
            placeholder="e.g. 5"
            value={formData.recurrenceDayOfMonth ?? ""}
            onChange={(e) =>
              handleNumberChange("recurrenceDayOfMonth", e.target.value)
            }
          />
        )}

        {isYearly && (
          <>
            <Select
              label="Month"
              name="recurrenceMonth"
              value={
                formData.recurrenceMonth !== undefined
                  ? String(formData.recurrenceMonth)
                  : ""
              }
              onChange={(e) =>
                handleNumberChange("recurrenceMonth", e.target.value)
              }
              options={MONTHS.map((m) => ({
                label: m.label,
                value: String(m.value),
              }))}
              placeholder="Select month"
              required
            />

            <Input
              label="Day"
              type="number"
              name="recurrenceDayOfMonth"
              min={1}
              max={31}
              placeholder="e.g. 25"
              value={formData.recurrenceDayOfMonth ?? ""}
              onChange={(e) =>
                handleNumberChange("recurrenceDayOfMonth", e.target.value)
              }
            />
          </>
        )}

        <Input
          label={isRecurring ? "Time" : "Due Time"}
          type="time"
          name="dueTime"
          value={formData.dueTime ?? ""}
          onChange={(e) => handleChange("dueTime", e.target.value)}
        />

        <Select
          label="Reminder"
          name="reminderMinutesBefore"
          value={
            formData.reminderMinutesBefore === undefined
              ? "none"
              : String(formData.reminderMinutesBefore)
          }
          onChange={(e) => handleReminderChange(e.target.value)}
          options={REMINDER_OPTIONS}
          disabled={reminderDisabled}
        />

        {reminderDisabled && formData.reminderMinutesBefore !== undefined && (
          <p className="text-xs text-accent-soft">
            {isRecurring
              ? "Finish setting the recurrence and a time to enable a reminder."
              : "Set both a due date and time to enable a reminder."}
          </p>
        )}
      </Form>
    </Modal>
  );
};
