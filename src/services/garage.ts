import dayjs from "dayjs";
import { getDb, persist } from "@/lib/db";
import { addReminder, deleteReminder } from "@/services/reminder";
import { addTransaction } from "@/services/transaction";

// -------------------------
// Types
// -------------------------

export type VehicleType = "car" | "bike" | "scooter" | "truck" | "other";
export type FuelType =
  | "petrol"
  | "diesel"
  | "cng"
  | "electric"
  | "hybrid"
  | "other";

export type Vehicle = {
  id: string;
  name: string;
  type: VehicleType;
  make?: string;
  model?: string;
  year?: number;
  registrationNumber?: string;
  fuelType?: FuelType;
  odometer?: number;
  notes?: string;
  photo?: string; // JPEG data URL
  createdAt: string;
  updatedAt: string;
};

export type VehicleInput = Omit<Vehicle, "id" | "createdAt" | "updatedAt">;

export type DocumentType =
  | "insurance"
  | "puc"
  | "rc"
  | "fitness"
  | "road_tax"
  | "permit"
  | "licence"
  | "other";

export type VehicleDocument = {
  id: string;
  vehicleId: string;
  docType: DocumentType;
  title?: string; // free label, mainly for "other"
  number?: string; // policy / certificate number
  issueDate?: string;
  expiryDate?: string;
  link?: string;
  note?: string;
  remindDaysBefore?: number; // undefined = no reminder
  reminderId?: string;
  createdAt: string;
  updatedAt: string;
};

export type VehicleDocumentInput = Omit<
  VehicleDocument,
  "id" | "vehicleId" | "reminderId" | "createdAt" | "updatedAt"
>;

export type VehicleService = {
  id: string;
  vehicleId: string;
  title: string;
  serviceDate: string;
  odometer?: number;
  cost?: number;
  workshop?: string;
  note?: string;
  nextServiceDate?: string;
  nextServiceOdometer?: number;
  reminderId?: string;
  createdAt: string;
  updatedAt: string;
};

export type VehicleServiceInput = Omit<
  VehicleService,
  "id" | "vehicleId" | "reminderId" | "createdAt" | "updatedAt"
> & {
  remindNextService?: boolean;
  addAsExpense?: boolean; // only honoured when creating
};

export type VehicleLink = {
  id: string;
  vehicleId: string;
  title: string;
  url: string;
  createdAt: string;
};

// -------------------------
// Labels
// -------------------------

export const VEHICLE_TYPES: { label: string; value: VehicleType }[] = [
  { label: "Car", value: "car" },
  { label: "Bike", value: "bike" },
  { label: "Scooter", value: "scooter" },
  { label: "Truck", value: "truck" },
  { label: "Other", value: "other" },
];

export const FUEL_TYPES: { label: string; value: FuelType }[] = [
  { label: "Petrol", value: "petrol" },
  { label: "Diesel", value: "diesel" },
  { label: "CNG", value: "cng" },
  { label: "Electric", value: "electric" },
  { label: "Hybrid", value: "hybrid" },
  { label: "Other", value: "other" },
];

export const DOCUMENT_TYPES: { label: string; value: DocumentType }[] = [
  { label: "Insurance", value: "insurance" },
  { label: "Pollution (PUC)", value: "puc" },
  { label: "Registration (RC)", value: "rc" },
  { label: "Fitness certificate", value: "fitness" },
  { label: "Road tax", value: "road_tax" },
  { label: "Permit", value: "permit" },
  { label: "Driving licence", value: "licence" },
  { label: "Other", value: "other" },
];

export const documentLabel = (doc: Pick<VehicleDocument, "docType" | "title">) =>
  doc.docType === "other" && doc.title
    ? doc.title
    : (DOCUMENT_TYPES.find((t) => t.value === doc.docType)?.label ?? "Document");

// Compact names for tight spaces like the garage cards.
const DOCUMENT_SHORT_LABEL: Record<DocumentType, string> = {
  insurance: "Insurance",
  puc: "PUC",
  rc: "RC",
  fitness: "Fitness",
  road_tax: "Road tax",
  permit: "Permit",
  licence: "Licence",
  other: "Document",
};

export const documentShortLabel = (doc: Pick<VehicleDocument, "docType" | "title">) =>
  doc.docType === "other" && doc.title ? doc.title : DOCUMENT_SHORT_LABEL[doc.docType];

export const vehicleSubtitle = (vehicle: Vehicle) =>
  [vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(" ");

// -------------------------
// Helpers
// -------------------------

const DATE_FORMAT = "YYYY-MM-DD";
export const EXPIRING_SOON_DAYS = 30;

export type ExpiryStatus = "none" | "valid" | "expiring" | "expired";

export function getExpiryStatus(
  expiryDate: string | undefined,
  today: string = dayjs().format(DATE_FORMAT),
): { status: ExpiryStatus; daysLeft: number | null } {
  if (!expiryDate) return { status: "none", daysLeft: null };

  const daysLeft = dayjs(expiryDate).diff(dayjs(today), "day");

  if (daysLeft < 0) return { status: "expired", daysLeft };
  if (daysLeft <= EXPIRING_SOON_DAYS) return { status: "expiring", daysLeft };

  return { status: "valid", daysLeft };
}

export function formatDaysLeft(daysLeft: number): string {
  if (daysLeft === 0) return "today";
  if (daysLeft === 1) return "tomorrow";
  if (daysLeft === -1) return "yesterday";
  if (daysLeft < 0) return `${-daysLeft} days ago`;

  return `in ${daysLeft} days`;
}

// Accepts "acko.com/policy" or a full URL; only http(s) is allowed so a
// saved link can never be a javascript: or file: URL.
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;

    return url.toString();
  } catch {
    return null;
  }
}

export function urlHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// SQLite hands back NULL for empty optional columns; the app uses undefined.
function clean<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(row)) {
    out[key] = value === null ? undefined : value;
  }

  return out as T;
}

const orNull = <T,>(value: T | undefined) => (value === undefined ? null : value);

async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDb();
  const { values } = await db.query(sql, params);

  return ((values ?? []) as Record<string, unknown>[]).map((row) => clean<T>(row));
}

async function run(sql: string, params: unknown[] = []): Promise<void> {
  const db = await getDb();
  await db.run(sql, params);
}

// -------------------------
// Reminders linked to garage items
// -------------------------

async function clearLinkedReminder(reminderId?: string) {
  if (!reminderId) return;

  try {
    await deleteReminder(reminderId);
  } catch (error) {
    console.error("Failed to remove linked reminder:", error);
  }
}

// One-off reminder at 9 AM on the given date (or today if that's already
// past, so an overdue renewal still shows up in the reminder list).
async function createLinkedReminder(
  title: string,
  description: string,
  date: string,
): Promise<string> {
  const today = dayjs().format(DATE_FORMAT);

  const reminder = await addReminder({
    title,
    description,
    type: "payment",
    recurrenceType: "none",
    dueDate: date < today ? today : date,
    dueTime: "09:00",
    reminderMinutesBefore: 0,
    priority: "high",
  });

  return reminder.id;
}

// -------------------------
// Vehicles
// -------------------------

export async function getVehicles(): Promise<Vehicle[]> {
  return query<Vehicle>("SELECT * FROM vehicles ORDER BY createdAt ASC");
}

export async function getVehicleById(id: string): Promise<Vehicle | undefined> {
  return (await query<Vehicle>("SELECT * FROM vehicles WHERE id = ?", [id]))[0];
}

export async function addVehicle(input: VehicleInput): Promise<Vehicle> {
  const now = new Date().toISOString();
  const vehicle: Vehicle = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };

  await run(
    `INSERT INTO vehicles
      (id, name, type, make, model, year, registrationNumber, fuelType, odometer, notes, photo, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      vehicle.id,
      vehicle.name,
      vehicle.type,
      orNull(vehicle.make),
      orNull(vehicle.model),
      orNull(vehicle.year),
      orNull(vehicle.registrationNumber),
      orNull(vehicle.fuelType),
      orNull(vehicle.odometer),
      orNull(vehicle.notes),
      orNull(vehicle.photo),
      vehicle.createdAt,
      vehicle.updatedAt,
    ],
  );
  await persist();

  return vehicle;
}

export async function updateVehicle(
  id: string,
  input: Partial<VehicleInput>,
): Promise<Vehicle | undefined> {
  const existing = await getVehicleById(id);
  if (!existing) return undefined;

  const updated: Vehicle = {
    ...existing,
    ...input,
    updatedAt: new Date().toISOString(),
  };

  await run(
    `UPDATE vehicles
     SET name = ?, type = ?, make = ?, model = ?, year = ?, registrationNumber = ?, fuelType = ?, odometer = ?, notes = ?, photo = ?, updatedAt = ?
     WHERE id = ?`,
    [
      updated.name,
      updated.type,
      orNull(updated.make),
      orNull(updated.model),
      orNull(updated.year),
      orNull(updated.registrationNumber),
      orNull(updated.fuelType),
      orNull(updated.odometer),
      orNull(updated.notes),
      orNull(updated.photo),
      updated.updatedAt,
      id,
    ],
  );
  await persist();

  return updated;
}

// Removes the vehicle with all its documents, services and links, and
// the reminders that were created for them.
export async function deleteVehicle(id: string): Promise<void> {
  const linked = await query<{ reminderId?: string }>(
    `SELECT reminderId FROM vehicle_documents WHERE vehicleId = ? AND reminderId IS NOT NULL
     UNION ALL
     SELECT reminderId FROM vehicle_services WHERE vehicleId = ? AND reminderId IS NOT NULL`,
    [id, id],
  );

  for (const row of linked) {
    await clearLinkedReminder(row.reminderId);
  }

  await run("DELETE FROM vehicle_documents WHERE vehicleId = ?", [id]);
  await run("DELETE FROM vehicle_services WHERE vehicleId = ?", [id]);
  await run("DELETE FROM vehicle_links WHERE vehicleId = ?", [id]);
  await run("DELETE FROM vehicles WHERE id = ?", [id]);
  await persist();
}

// -------------------------
// Documents
// -------------------------

export async function getDocuments(vehicleId?: string): Promise<VehicleDocument[]> {
  // Soonest expiry first; documents without an expiry go last.
  const order =
    "ORDER BY CASE WHEN expiryDate IS NULL THEN 1 ELSE 0 END, expiryDate ASC, createdAt ASC";

  return vehicleId
    ? query<VehicleDocument>(
        `SELECT * FROM vehicle_documents WHERE vehicleId = ? ${order}`,
        [vehicleId],
      )
    : query<VehicleDocument>(`SELECT * FROM vehicle_documents ${order}`);
}

async function getDocumentById(id: string): Promise<VehicleDocument | undefined> {
  return (
    await query<VehicleDocument>("SELECT * FROM vehicle_documents WHERE id = ?", [id])
  )[0];
}

async function syncDocumentReminder(
  doc: VehicleDocument,
  previousReminderId?: string,
): Promise<string | undefined> {
  await clearLinkedReminder(previousReminderId);

  if (!doc.expiryDate || doc.remindDaysBefore === undefined) return undefined;

  const vehicle = await getVehicleById(doc.vehicleId);
  const label = documentLabel(doc);
  const remindOn = dayjs(doc.expiryDate)
    .subtract(doc.remindDaysBefore, "day")
    .format(DATE_FORMAT);

  return createLinkedReminder(
    `Renew ${label}${vehicle ? ` · ${vehicle.name}` : ""}`,
    `${label} expires on ${dayjs(doc.expiryDate).format("DD MMM YYYY")}`,
    remindOn,
  );
}

async function writeDocument(doc: VehicleDocument, insert: boolean) {
  const values = [
    doc.docType,
    orNull(doc.title),
    orNull(doc.number),
    orNull(doc.issueDate),
    orNull(doc.expiryDate),
    orNull(doc.link),
    orNull(doc.note),
    orNull(doc.remindDaysBefore),
    orNull(doc.reminderId),
    doc.updatedAt,
  ];

  if (insert) {
    await run(
      `INSERT INTO vehicle_documents
        (docType, title, number, issueDate, expiryDate, link, note, remindDaysBefore, reminderId, updatedAt, id, vehicleId, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...values, doc.id, doc.vehicleId, doc.createdAt],
    );
  } else {
    await run(
      `UPDATE vehicle_documents
       SET docType = ?, title = ?, number = ?, issueDate = ?, expiryDate = ?, link = ?, note = ?, remindDaysBefore = ?, reminderId = ?, updatedAt = ?
       WHERE id = ?`,
      [...values, doc.id],
    );
  }

  await persist();
}

export async function addDocument(
  vehicleId: string,
  input: VehicleDocumentInput,
): Promise<VehicleDocument> {
  const now = new Date().toISOString();
  const doc: VehicleDocument = {
    ...input,
    id: crypto.randomUUID(),
    vehicleId,
    createdAt: now,
    updatedAt: now,
  };

  doc.reminderId = await syncDocumentReminder(doc);
  await writeDocument(doc, true);

  return doc;
}

export async function updateDocument(
  id: string,
  input: VehicleDocumentInput,
): Promise<VehicleDocument | undefined> {
  const existing = await getDocumentById(id);
  if (!existing) return undefined;

  const updated: VehicleDocument = {
    ...existing,
    ...input,
    updatedAt: new Date().toISOString(),
  };

  updated.reminderId = await syncDocumentReminder(updated, existing.reminderId);
  await writeDocument(updated, false);

  return updated;
}

export async function deleteDocument(id: string): Promise<void> {
  const existing = await getDocumentById(id);
  if (!existing) return;

  await clearLinkedReminder(existing.reminderId);
  await run("DELETE FROM vehicle_documents WHERE id = ?", [id]);
  await persist();
}

// -------------------------
// Services
// -------------------------

export async function getServices(vehicleId: string): Promise<VehicleService[]> {
  return query<VehicleService>(
    "SELECT * FROM vehicle_services WHERE vehicleId = ? ORDER BY serviceDate DESC, createdAt DESC",
    [vehicleId],
  );
}

async function getServiceById(id: string): Promise<VehicleService | undefined> {
  return (
    await query<VehicleService>("SELECT * FROM vehicle_services WHERE id = ?", [id])
  )[0];
}

async function syncServiceReminder(
  service: VehicleService,
  remind: boolean,
  previousReminderId?: string,
): Promise<string | undefined> {
  await clearLinkedReminder(previousReminderId);

  if (!remind || !service.nextServiceDate) return undefined;

  const vehicle = await getVehicleById(service.vehicleId);

  return createLinkedReminder(
    `Service due${vehicle ? ` · ${vehicle.name}` : ""}`,
    service.nextServiceOdometer
      ? `Next service at ${service.nextServiceOdometer.toLocaleString()} km`
      : `Last service: ${service.title}`,
    service.nextServiceDate,
  );
}

async function writeService(service: VehicleService, insert: boolean) {
  const values = [
    service.title,
    service.serviceDate,
    orNull(service.odometer),
    orNull(service.cost),
    orNull(service.workshop),
    orNull(service.note),
    orNull(service.nextServiceDate),
    orNull(service.nextServiceOdometer),
    orNull(service.reminderId),
    service.updatedAt,
  ];

  if (insert) {
    await run(
      `INSERT INTO vehicle_services
        (title, serviceDate, odometer, cost, workshop, note, nextServiceDate, nextServiceOdometer, reminderId, updatedAt, id, vehicleId, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...values, service.id, service.vehicleId, service.createdAt],
    );
  } else {
    await run(
      `UPDATE vehicle_services
       SET title = ?, serviceDate = ?, odometer = ?, cost = ?, workshop = ?, note = ?, nextServiceDate = ?, nextServiceOdometer = ?, reminderId = ?, updatedAt = ?
       WHERE id = ?`,
      [...values, service.id],
    );
  }

  await persist();
}

// A service logged at a higher reading than the vehicle's saved odometer
// moves the vehicle's odometer forward.
async function bumpOdometer(vehicleId: string, odometer?: number) {
  if (odometer === undefined) return;

  const vehicle = await getVehicleById(vehicleId);

  if (vehicle && (vehicle.odometer ?? 0) < odometer) {
    await updateVehicle(vehicleId, { odometer });
  }
}

const splitServiceInput = (input: VehicleServiceInput) => {
  const { remindNextService, addAsExpense, ...fields } = input;
  return { remindNextService: !!remindNextService, addAsExpense: !!addAsExpense, fields };
};

export async function addService(
  vehicleId: string,
  input: VehicleServiceInput,
): Promise<VehicleService> {
  const { remindNextService, addAsExpense, fields } = splitServiceInput(input);
  const now = new Date().toISOString();
  const service: VehicleService = {
    ...fields,
    id: crypto.randomUUID(),
    vehicleId,
    createdAt: now,
    updatedAt: now,
  };

  service.reminderId = await syncServiceReminder(service, remindNextService);
  await writeService(service, true);
  await bumpOdometer(vehicleId, service.odometer);

  if (addAsExpense && service.cost) {
    const vehicle = await getVehicleById(vehicleId);

    await addTransaction({
      title: `${vehicle?.name ?? "Vehicle"} · ${service.title}`,
      amount: service.cost,
      type: "expense",
      categoryId: "transport",
      note: service.workshop,
      date: service.serviceDate,
    });
  }

  return service;
}

export async function updateService(
  id: string,
  input: VehicleServiceInput,
): Promise<VehicleService | undefined> {
  const existing = await getServiceById(id);
  if (!existing) return undefined;

  const { remindNextService, fields } = splitServiceInput(input);
  const updated: VehicleService = {
    ...existing,
    ...fields,
    updatedAt: new Date().toISOString(),
  };

  updated.reminderId = await syncServiceReminder(
    updated,
    remindNextService,
    existing.reminderId,
  );
  await writeService(updated, false);
  await bumpOdometer(updated.vehicleId, updated.odometer);

  return updated;
}

export async function deleteService(id: string): Promise<void> {
  const existing = await getServiceById(id);
  if (!existing) return;

  await clearLinkedReminder(existing.reminderId);
  await run("DELETE FROM vehicle_services WHERE id = ?", [id]);
  await persist();
}

// -------------------------
// Links
// -------------------------

export async function getLinks(vehicleId: string): Promise<VehicleLink[]> {
  return query<VehicleLink>(
    "SELECT * FROM vehicle_links WHERE vehicleId = ? ORDER BY createdAt ASC",
    [vehicleId],
  );
}

export async function addLink(
  vehicleId: string,
  input: { title: string; url: string },
): Promise<VehicleLink> {
  const link: VehicleLink = {
    id: crypto.randomUUID(),
    vehicleId,
    title: input.title,
    url: input.url,
    createdAt: new Date().toISOString(),
  };

  await run(
    "INSERT INTO vehicle_links (id, vehicleId, title, url, createdAt) VALUES (?, ?, ?, ?, ?)",
    [link.id, link.vehicleId, link.title, link.url, link.createdAt],
  );
  await persist();

  return link;
}

export async function updateLink(
  id: string,
  input: { title: string; url: string },
): Promise<void> {
  await run("UPDATE vehicle_links SET title = ?, url = ? WHERE id = ?", [
    input.title,
    input.url,
    id,
  ]);
  await persist();
}

export async function deleteLink(id: string): Promise<void> {
  await run("DELETE FROM vehicle_links WHERE id = ?", [id]);
  await persist();
}

// -------------------------
// Alerts (home screen + garage list)
// -------------------------

export type GarageAlert = {
  vehicleId: string;
  vehicleName: string;
  label: string;
  shortLabel: string;
  date: string;
  daysLeft: number;
  status: "expired" | "expiring" | "service";
};

// Documents expired or expiring within 30 days, and services due within
// 14 days (or overdue), soonest first.
export async function getGarageAlerts(): Promise<GarageAlert[]> {
  const today = dayjs().format(DATE_FORMAT);
  const [vehicles, documents] = await Promise.all([getVehicles(), getDocuments()]);
  const names = new Map(vehicles.map((v) => [v.id, v.name]));
  const alerts: GarageAlert[] = [];

  for (const doc of documents) {
    const { status, daysLeft } = getExpiryStatus(doc.expiryDate, today);

    if ((status === "expired" || status === "expiring") && names.has(doc.vehicleId)) {
      alerts.push({
        vehicleId: doc.vehicleId,
        vehicleName: names.get(doc.vehicleId)!,
        label: documentLabel(doc),
        shortLabel: documentShortLabel(doc),
        date: doc.expiryDate!,
        daysLeft: daysLeft!,
        status,
      });
    }
  }

  // Only the latest service per vehicle decides when the next one is due.
  const latest = await query<VehicleService>(
    `SELECT s.* FROM vehicle_services s
     WHERE s.nextServiceDate IS NOT NULL AND s.serviceDate = (
       SELECT MAX(serviceDate) FROM vehicle_services WHERE vehicleId = s.vehicleId
     )`,
  );

  for (const service of latest) {
    const daysLeft = dayjs(service.nextServiceDate).diff(dayjs(today), "day");

    if (daysLeft <= 14 && names.has(service.vehicleId)) {
      alerts.push({
        vehicleId: service.vehicleId,
        vehicleName: names.get(service.vehicleId)!,
        label: "Service",
        shortLabel: "Service",
        date: service.nextServiceDate!,
        daysLeft,
        status: "service",
      });
    }
  }

  return alerts.sort((a, b) => a.daysLeft - b.daysLeft);
}
