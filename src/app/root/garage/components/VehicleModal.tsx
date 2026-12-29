"use client";

import { ChangeEvent, FormEvent, useRef, useState } from "react";
import { Camera, Trash } from "lucide-react";
import { resizeImage } from "@/lib/image";
import { Modal } from "@/components/Modals/Modal";
import { Form } from "@/components/Ui/Form";
import { Input } from "@/components/Ui/Input";
import { Select } from "@/components/Ui/Select";
import {
  FUEL_TYPES,
  FuelType,
  Vehicle,
  VehicleInput,
  VehicleType,
  VEHICLE_TYPES,
} from "@/services/garage";
import { VEHICLE_ICON } from "./shared";

// Shown as a wide card image - 900px on the long side keeps it sharp on
// phones while staying around 100 KB as a JPEG.
const PHOTO_MAX_DIMENSION = 900;

interface Props {
  // Mounted only while open, so the form is seeded fresh each time.
  vehicle: Vehicle | null;
  close: () => void;
  onSubmit: (data: VehicleInput) => void;
}

type FormState = {
  name: string;
  type: VehicleType;
  registrationNumber: string;
  make: string;
  model: string;
  year: string;
  fuelType: FuelType | "";
  odometer: string;
  notes: string;
  photo: string;
};

const toNumber = (value: string) => {
  const n = Number(value);
  return value.trim() !== "" && Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
};

export const VehicleModal = ({ vehicle, close, onSubmit }: Props) => {
  const [form, setForm] = useState<FormState>(() => ({
    name: vehicle?.name ?? "",
    type: vehicle?.type ?? "car",
    registrationNumber: vehicle?.registrationNumber ?? "",
    make: vehicle?.make ?? "",
    model: vehicle?.model ?? "",
    year: vehicle?.year ? String(vehicle.year) : "",
    fuelType: vehicle?.fuelType ?? "",
    odometer: vehicle?.odometer !== undefined ? String(vehicle.odometer) : "",
    notes: vehicle?.notes ?? "",
    photo: vehicle?.photo ?? "",
  }));
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState("");

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setPhotoError("");
      const photo = await resizeImage(file, PHOTO_MAX_DIMENSION, 0.8);
      setForm((prev) => ({ ...prev, photo }));
    } catch (error) {
      console.error("Failed to process image:", error);
      setPhotoError("Couldn't read that image - try another one.");
    } finally {
      event.target.value = "";
    }
  };

  const TypeIcon = VEHICLE_ICON[form.type];

  const set = (field: keyof FormState, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) return;

    onSubmit({
      name,
      type: form.type,
      registrationNumber: form.registrationNumber.trim().toUpperCase() || undefined,
      make: form.make.trim() || undefined,
      model: form.model.trim() || undefined,
      year: toNumber(form.year),
      fuelType: form.fuelType || undefined,
      odometer: toNumber(form.odometer),
      notes: form.notes.trim() || undefined,
      photo: form.photo || undefined,
    });
    close();
  };

  return (
    <Modal
      title={vehicle ? "Edit Vehicle" : "Add Vehicle"}
      open
      close={close}
      onCancel={close}
      onSubmit={() =>
        (document.getElementById("vehicle-form") as HTMLFormElement)?.requestSubmit()
      }
      submitLoading={false}
    >
      <Form onSubmit={handleSubmit} id="vehicle-form">
        {/* Photo */}
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="group relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border-light bg-surface text-muted hover:border-accent"
          >
            {form.photo ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.photo}
                  alt="Vehicle"
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-2 right-2 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white backdrop-blur">
                  <Camera size={14} />
                  Change photo
                </span>
              </>
            ) : (
              <span className="flex flex-col items-center gap-2">
                <TypeIcon size={36} strokeWidth={1.4} />
                <span className="flex items-center gap-1.5 text-sm text-secondary group-hover:text-accent">
                  <Camera size={16} />
                  Add a photo
                </span>
              </span>
            )}
          </button>

          {form.photo && (
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, photo: "" }))}
              className="flex items-center gap-1 self-end text-xs text-muted hover:text-danger"
            >
              <Trash size={12} />
              Remove photo
            </button>
          )}
          {photoError && <p className="text-xs text-danger">{photoError}</p>}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />
        </div>

        <Input
          label="Name"
          placeholder="e.g. My Swift, Office bike"
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          autoFocus={!vehicle}
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Type"
            value={form.type}
            onChange={(e) => set("type", e.target.value)}
            options={VEHICLE_TYPES}
          />
          <Select
            label="Fuel"
            value={form.fuelType}
            onChange={(e) => set("fuelType", e.target.value)}
            options={[{ label: "—", value: "" }, ...FUEL_TYPES]}
          />
        </div>

        <Input
          label="Registration number"
          placeholder="e.g. KL 07 AB 1234"
          value={form.registrationNumber}
          onChange={(e) => set("registrationNumber", e.target.value)}
          className="uppercase placeholder:normal-case"
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Make"
            placeholder="e.g. Maruti"
            value={form.make}
            onChange={(e) => set("make", e.target.value)}
          />
          <Input
            label="Model"
            placeholder="e.g. Swift VXi"
            value={form.model}
            onChange={(e) => set("model", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Year"
            type="number"
            inputMode="numeric"
            min={1950}
            max={2100}
            placeholder="e.g. 2021"
            value={form.year}
            onChange={(e) => set("year", e.target.value)}
          />
          <Input
            label="Odometer (km)"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="e.g. 24500"
            value={form.odometer}
            onChange={(e) => set("odometer", e.target.value)}
          />
        </div>

        <Input
          label="Notes"
          placeholder="Chassis no., tyre size, anything useful"
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
        />
      </Form>
    </Modal>
  );
};
