"use client";

import { FormEvent, useState } from "react";
import dayjs from "dayjs";
import { Modal } from "@/components/Modals/Modal";
import { Form } from "@/components/Ui/Form";
import { Input } from "@/components/Ui/Input";
import { Checkbox } from "@/components/Ui/Checkbox";
import { VehicleService, VehicleServiceInput } from "@/services/garage";

interface Props {
  // Mounted only while open, so the form is seeded fresh each time.
  service: VehicleService | null;
  currentOdometer?: number;
  close: () => void;
  onSubmit: (data: VehicleServiceInput) => void;
}

type FormState = {
  title: string;
  serviceDate: string;
  odometer: string;
  cost: string;
  workshop: string;
  note: string;
  nextServiceDate: string;
  nextServiceOdometer: string;
  remindNextService: boolean;
  addAsExpense: boolean;
};

const toNumber = (value: string) => {
  const n = Number(value);
  return value.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : undefined;
};

export const ServiceModal = ({ service, currentOdometer, close, onSubmit }: Props) => {
  const [form, setForm] = useState<FormState>(() => ({
    title: service?.title ?? "",
    serviceDate: service?.serviceDate ?? dayjs().format("YYYY-MM-DD"),
    odometer:
      service?.odometer !== undefined
        ? String(service.odometer)
        : currentOdometer !== undefined
          ? String(currentOdometer)
          : "",
    cost: service?.cost !== undefined ? String(service.cost) : "",
    workshop: service?.workshop ?? "",
    note: service?.note ?? "",
    nextServiceDate: service?.nextServiceDate ?? "",
    nextServiceOdometer:
      service?.nextServiceOdometer !== undefined ? String(service.nextServiceOdometer) : "",
    remindNextService: service ? !!service.reminderId : true,
    addAsExpense: !service,
  }));

  const set = <K extends keyof FormState>(field: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) return;

    const odometer = toNumber(form.odometer);
    const nextOdo = toNumber(form.nextServiceOdometer);

    onSubmit({
      title,
      serviceDate: form.serviceDate,
      odometer: odometer !== undefined ? Math.round(odometer) : undefined,
      cost: toNumber(form.cost),
      workshop: form.workshop.trim() || undefined,
      note: form.note.trim() || undefined,
      nextServiceDate: form.nextServiceDate || undefined,
      nextServiceOdometer: nextOdo !== undefined ? Math.round(nextOdo) : undefined,
      remindNextService: form.remindNextService && !!form.nextServiceDate,
      addAsExpense: !service && form.addAsExpense,
    });
    close();
  };

  // Quick-fill for the usual "next service in 6 months".
  const suggestNext = () => {
    set("nextServiceDate", dayjs(form.serviceDate).add(6, "month").format("YYYY-MM-DD"));
  };

  return (
    <Modal
      title={service ? "Edit Service" : "Log Service"}
      open
      close={close}
      onCancel={close}
      onSubmit={() =>
        (document.getElementById("service-form") as HTMLFormElement)?.requestSubmit()
      }
      submitLoading={false}
    >
      <Form onSubmit={handleSubmit} id="service-form">
        <Input
          label="What was done?"
          placeholder="e.g. General service, oil change"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          autoFocus={!service}
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Date"
            type="date"
            value={form.serviceDate}
            onChange={(e) => set("serviceDate", e.target.value)}
            required
          />
          <Input
            label="Odometer (km)"
            type="number"
            inputMode="numeric"
            min={0}
            value={form.odometer}
            onChange={(e) => set("odometer", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Cost"
            type="number"
            inputMode="decimal"
            min={0}
            placeholder="0"
            value={form.cost}
            onChange={(e) => set("cost", e.target.value)}
          />
          <Input
            label="Workshop"
            placeholder="Optional"
            value={form.workshop}
            onChange={(e) => set("workshop", e.target.value)}
          />
        </div>

        <Input
          label="Note"
          placeholder="Parts replaced, issues noticed"
          value={form.note}
          onChange={(e) => set("note", e.target.value)}
        />

        <div className="mt-1 border-t border-border pt-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-primary">Next service</p>
            {!form.nextServiceDate && (
              <button
                type="button"
                onClick={suggestNext}
                className="text-xs font-medium text-accent"
              >
                In 6 months
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Due date"
              type="date"
              value={form.nextServiceDate}
              min={form.serviceDate}
              onChange={(e) => set("nextServiceDate", e.target.value)}
            />
            <Input
              label="Or at (km)"
              type="number"
              inputMode="numeric"
              min={0}
              value={form.nextServiceOdometer}
              onChange={(e) => set("nextServiceOdometer", e.target.value)}
            />
          </div>
        </div>

        <Checkbox
          label="Remind me when it's due"
          hint={
            form.nextServiceDate
              ? "Adds a reminder with a notification at 9 AM"
              : "Set a due date to turn this on"
          }
          checked={form.remindNextService && !!form.nextServiceDate}
          disabled={!form.nextServiceDate}
          onChange={(checked) => set("remindNextService", checked)}
        />

        {!service && (
          <Checkbox
            label="Also add to Money"
            hint="Logs the cost as a Transport expense"
            checked={form.addAsExpense}
            disabled={!toNumber(form.cost)}
            onChange={(checked) => set("addAsExpense", checked)}
          />
        )}
      </Form>
    </Modal>
  );
};
