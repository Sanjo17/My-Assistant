"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dayjs from "dayjs";
import {
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Fuel,
  Gauge,
  Link as LinkIcon,
  Pen,
  Plus,
  Trash,
  Wrench,
} from "lucide-react";
import { DeleteModal } from "@/components/Modals/DeleteModal";
import { Button } from "@/components/Ui/Button";
import { useFinance } from "@/context/financeContext";
import {
  addDocument,
  addVehicle,
  getVehicles,
  addLink,
  addService,
  deleteDocument,
  deleteLink,
  deleteService,
  deleteVehicle,
  documentLabel,
  formatDaysLeft,
  FUEL_TYPES,
  getDocuments,
  getExpiryStatus,
  getLinks,
  getServices,
  getVehicleById,
  updateDocument,
  updateLink,
  updateService,
  updateVehicle,
  urlHost,
  Vehicle,
  VehicleDocument,
  VehicleDocumentInput,
  VehicleInput,
  VehicleLink,
  VehicleService,
  VehicleServiceInput,
  vehicleSubtitle,
} from "@/services/garage";
import { DocumentModal } from "./DocumentModal";
import { LinkModal } from "./LinkModal";
import { ServiceModal } from "./ServiceModal";
import { VehicleModal } from "./VehicleModal";
import { ExternalAnchor, StatusBadge, VEHICLE_ICON } from "./shared";
import { vehicleHref } from "./Garage";

type Tab = "documents" | "services" | "links";

type ModalState =
  | { kind: "none" }
  | { kind: "vehicle" }
  | { kind: "document"; item: VehicleDocument | null }
  | { kind: "service"; item: VehicleService | null }
  | { kind: "link"; item: VehicleLink | null };

type DeleteState =
  | null
  | { kind: "vehicle" }
  | { kind: "document" | "service" | "link"; id: string };

const formatDate = (date: string) => dayjs(date).format("D MMM YYYY");

export const VehicleDetail = () => {
  const router = useRouter();
  const vehicleId = useSearchParams().get("id") ?? "";
  const { user, refreshFinance } = useFinance();

  const [vehicle, setVehicle] = useState<Vehicle | null | undefined>(undefined);
  const [allVehicles, setAllVehicles] = useState<Vehicle[]>([]);
  const [addingVehicle, setAddingVehicle] = useState(false);
  const [documents, setDocuments] = useState<VehicleDocument[]>([]);
  const [services, setServices] = useState<VehicleService[]>([]);
  const [links, setLinks] = useState<VehicleLink[]>([]);
  const [tab, setTab] = useState<Tab>("documents");
  const [modal, setModal] = useState<ModalState>({ kind: "none" });
  const [toDelete, setToDelete] = useState<DeleteState>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getVehicleById(vehicleId),
      getDocuments(vehicleId),
      getServices(vehicleId),
      getLinks(vehicleId),
      getVehicles(),
    ])
      .then(([v, d, s, l, all]) => {
        if (cancelled) return;
        setVehicle(v ?? null);
        setAllVehicles(all);
        setDocuments(d);
        setServices(s);
        setLinks(l);
      })
      .catch((error) => console.error("Failed to load vehicle:", error));

    return () => {
      cancelled = true;
    };
  }, [vehicleId, version]);

  const symbol = !user || user.currency === "INR" ? "₹" : `${user.currency} `;
  const money = (value: number) => `${symbol}${value.toLocaleString()}`;

  const serviceStats = useMemo(() => {
    const total = services.reduce((sum, s) => sum + (s.cost ?? 0), 0);
    const last = services[0];
    return { total, last, next: last?.nextServiceDate, nextKm: last?.nextServiceOdometer };
  }, [services]);

  // ---- mutations (each reloads the screen's data afterwards)
  const save = (promise: Promise<unknown>, afterwards?: () => void) => {
    promise
      .then(() => {
        reload();
        afterwards?.();
      })
      .catch((error) => console.error("Save failed:", error));
  };

  const handleDelete = () => {
    if (!toDelete) return;

    if (toDelete.kind === "vehicle") {
      deleteVehicle(vehicleId)
        .then(() => router.replace("/root/garage"))
        .catch((error) => console.error("Delete failed:", error));
      return;
    }

    const action =
      toDelete.kind === "document"
        ? deleteDocument(toDelete.id)
        : toDelete.kind === "service"
          ? deleteService(toDelete.id)
          : deleteLink(toDelete.id);

    save(action);
  };

  const copy = (id: string, text: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedId(id);
        setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 1500);
      })
      .catch(() => {});
  };

  // ---- states
  if (vehicle === undefined) {
    return (
      <div className="flex h-60 items-center justify-center text-sm text-muted">
        Loading…
      </div>
    );
  }

  if (vehicle === null) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-secondary">This vehicle no longer exists.</p>
        <Button
          label="Back to Garage"
          variant="secondary"
          className="h-10 px-4"
          onClick={() => router.replace("/root/garage")}
        />
      </div>
    );
  }

  const Icon = VEHICLE_ICON[vehicle.type];
  const subtitle = vehicleSubtitle(vehicle);
  const fuel = FUEL_TYPES.find((f) => f.value === vehicle.fuelType)?.label;

  const TABS: { value: Tab; label: string; count: number }[] = [
    { value: "documents", label: "Documents", count: documents.length },
    { value: "services", label: "Service", count: services.length },
    { value: "links", label: "Links", count: links.length },
  ];

  const addLabel =
    tab === "documents" ? "Add document" : tab === "services" ? "Log service" : "Save link";

  const openAdd = () =>
    setModal(
      tab === "documents"
        ? { kind: "document", item: null }
        : tab === "services"
          ? { kind: "service", item: null }
          : { kind: "link", item: null },
    );

  return (
    <div className="space-y-5">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.push("/root/garage")}
          className="-ml-2 flex items-center gap-1 rounded-xl px-2 py-1.5 text-sm text-secondary hover:bg-surface-2 hover:text-primary"
        >
          <ArrowLeft size={18} />
          Garage
        </button>
        <div className="flex items-center">
          <button
            type="button"
            aria-label="Edit vehicle"
            onClick={() => setModal({ kind: "vehicle" })}
            className="rounded-full p-2 text-muted hover:bg-surface-2 hover:text-primary"
          >
            <Pen size={17} />
          </button>
          <button
            type="button"
            aria-label="Delete vehicle"
            onClick={() => setToDelete({ kind: "vehicle" })}
            className="rounded-full p-2 text-muted hover:bg-surface-2 hover:text-danger"
          >
            <Trash size={17} />
          </button>
        </div>
      </div>

      {/* Vehicle switcher: jump between vehicles or add another */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {allVehicles.map((v) => {
          const ChipIcon = VEHICLE_ICON[v.type];
          const active = v.id === vehicle.id;

          return (
            <button
              key={v.id}
              type="button"
              onClick={() => !active && router.replace(vehicleHref(v.id))}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors ${
                active
                  ? "bg-accent-soft text-accent"
                  : "bg-surface-2 text-secondary hover:bg-surface-3 hover:text-primary"
              }`}
            >
              <ChipIcon size={15} />
              <span className="max-w-32 truncate">{v.name}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setAddingVehicle(true)}
          className="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-border-light px-3 py-1.5 text-sm text-secondary hover:border-accent hover:text-accent"
        >
          <Plus size={15} />
          Add vehicle
        </button>
      </div>

      {/* Vehicle card */}
      <div className="overflow-hidden rounded-2xl bg-surface-2">
        {vehicle.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={vehicle.photo}
            alt={vehicle.name}
            className="aspect-video w-full object-cover"
          />
        )}
        <div className="p-4">
        <div className="flex items-center gap-3">
          {!vehicle.photo && (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Icon size={28} />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight">{vehicle.name}</h1>
            {subtitle && <p className="truncate text-sm text-muted">{subtitle}</p>}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {vehicle.registrationNumber && (
            <span className="rounded-lg border border-border-light px-2 py-1 font-mono text-xs tracking-wider text-primary">
              {vehicle.registrationNumber}
            </span>
          )}
          {vehicle.odometer !== undefined && (
            <span className="flex items-center gap-1.5 rounded-lg bg-surface-3 px-2 py-1 text-xs text-secondary">
              <Gauge size={13} />
              {vehicle.odometer.toLocaleString()} km
            </span>
          )}
          {fuel && (
            <span className="flex items-center gap-1.5 rounded-lg bg-surface-3 px-2 py-1 text-xs text-secondary">
              <Fuel size={13} />
              {fuel}
            </span>
          )}
        </div>

        {vehicle.notes && (
          <p className="mt-3 whitespace-pre-line text-sm text-secondary">{vehicle.notes}</p>
        )}
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface p-1">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`rounded-lg py-2 text-sm font-medium transition-colors ${
              tab === t.value ? "bg-surface-3 text-primary" : "text-muted hover:text-secondary"
            }`}
          >
            {t.label}
            {t.count > 0 && <span className="ml-1 text-xs text-muted">{t.count}</span>}
          </button>
        ))}
      </div>

      <Button
        label={addLabel}
        onClick={openAdd}
        variant="secondary"
        className="h-11 w-full"
      >
        <Plus size={16} className="order-first" />
      </Button>

      {/* Documents */}
      {tab === "documents" &&
        (documents.length === 0 ? (
          <EmptyHint
            icon={<FileText size={20} />}
            text="Add insurance, pollution certificate, RC and more to see when they expire"
          />
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => {
              const { status, daysLeft } = getExpiryStatus(doc.expiryDate);

              return (
                <div key={doc.id} className="rounded-2xl bg-surface-2 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-primary">{documentLabel(doc)}</p>
                      {doc.number && (
                        <button
                          type="button"
                          onClick={() => copy(doc.id, doc.number!)}
                          className="mt-0.5 flex max-w-full items-center gap-1.5 text-xs text-muted hover:text-secondary"
                          aria-label="Copy number"
                        >
                          <span className="truncate font-mono">{doc.number}</span>
                          {copiedId === doc.id ? (
                            <Check size={12} className="shrink-0 text-success" />
                          ) : (
                            <Copy size={12} className="shrink-0" />
                          )}
                        </button>
                      )}
                    </div>
                    <StatusBadge status={status} daysLeft={daysLeft} />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5 whitespace-nowrap text-xs text-muted">
                      {doc.expiryDate && (
                        <span className="flex min-w-0 items-center gap-1">
                          <Calendar size={12} className="shrink-0" />
                          <span className="truncate">Until {formatDate(doc.expiryDate)}</span>
                        </span>
                      )}
                      {doc.reminderId && (
                        <span
                          className="flex shrink-0 items-center gap-0.5"
                          title={`Renewal reminder ${
                            doc.remindDaysBefore === 0
                              ? "on the expiry day"
                              : `${doc.remindDaysBefore} days before`
                          }`}
                        >
                          <Bell size={12} />
                          {doc.remindDaysBefore === 0 ? "" : `${doc.remindDaysBefore}d`}
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center">
                      {doc.link && (
                        <ExternalAnchor
                          href={doc.link}
                          className="flex items-center gap-1 rounded-full px-2 py-1.5 text-xs font-medium text-accent hover:bg-accent-soft"
                        >
                          <ExternalLink size={13} />
                          Open
                        </ExternalAnchor>
                      )}
                      <RowActions
                        name={documentLabel(doc)}
                        onEdit={() => setModal({ kind: "document", item: doc })}
                        onDelete={() => setToDelete({ kind: "document", id: doc.id })}
                      />
                    </div>
                  </div>

                  {doc.note && <p className="mt-2 text-xs text-secondary">{doc.note}</p>}
                </div>
              );
            })}
          </div>
        ))}

      {/* Services */}
      {tab === "services" &&
        (services.length === 0 ? (
          <EmptyHint
            icon={<Wrench size={20} />}
            text="Log services to keep a history, track spending and get reminded of the next one"
          />
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-surface-2 p-3.5">
                <p className="text-xs text-muted">Spent on service</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {money(serviceStats.total)}
                </p>
              </div>
              <div className="rounded-2xl bg-surface-2 p-3.5">
                <p className="text-xs text-muted">Next service</p>
                <p className="mt-1 text-sm font-semibold">
                  {serviceStats.next ? formatDate(serviceStats.next) : "—"}
                </p>
                <p className="text-xs text-muted">
                  {serviceStats.next
                    ? (() => {
                        const d = dayjs(serviceStats.next).diff(dayjs().startOf("day"), "day");
                        return d < 0 ? `overdue by ${-d} days` : formatDaysLeft(d);
                      })()
                    : serviceStats.nextKm
                      ? ""
                      : "not set"}
                  {serviceStats.nextKm
                    ? `${serviceStats.next ? " · " : ""}at ${serviceStats.nextKm.toLocaleString()} km`
                    : ""}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {services.map((service) => (
                <div
                  key={service.id}
                  className="flex items-start gap-3 rounded-2xl bg-surface-2 py-3 pl-3.5 pr-1.5"
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-3 text-secondary">
                    <Wrench size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-primary">{service.title}</p>
                      {service.cost !== undefined && (
                        <span className="shrink-0 text-sm font-semibold tabular-nums">
                          {money(service.cost)}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted">
                      {formatDate(service.serviceDate)}
                      {service.odometer !== undefined
                        ? ` · ${service.odometer.toLocaleString()} km`
                        : ""}
                      {service.workshop ? ` · ${service.workshop}` : ""}
                    </p>
                    {service.note && (
                      <p className="mt-1 text-xs text-secondary">{service.note}</p>
                    )}
                  </div>
                  <RowActions
                    name={service.title}
                    onEdit={() => setModal({ kind: "service", item: service })}
                    onDelete={() => setToDelete({ kind: "service", id: service.id })}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}

      {/* Links */}
      {tab === "links" &&
        (links.length === 0 ? (
          <EmptyHint
            icon={<LinkIcon size={20} />}
            text="Save links like your insurer's portal, owner's manual or service booking page"
          />
        ) : (
          <div className="space-y-2">
            {links.map((link) => (
              <div
                key={link.id}
                className="flex items-center gap-3 rounded-2xl bg-surface-2 py-2.5 pl-3.5 pr-1.5"
              >
                <ExternalAnchor
                  href={link.url}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <LinkIcon size={16} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-primary">{link.title}</span>
                    <span className="block truncate text-xs text-muted">{urlHost(link.url)}</span>
                  </span>
                </ExternalAnchor>
                <RowActions
                  name={link.title}
                  onEdit={() => setModal({ kind: "link", item: link })}
                  onDelete={() => setToDelete({ kind: "link", id: link.id })}
                />
              </div>
            ))}
          </div>
        ))}

      {/* Modals */}
      {addingVehicle && (
        <VehicleModal
          vehicle={null}
          close={() => setAddingVehicle(false)}
          onSubmit={(data: VehicleInput) =>
            addVehicle(data)
              .then((created) => router.push(vehicleHref(created.id)))
              .catch((error) => console.error("Failed to add vehicle:", error))
          }
        />
      )}
      {modal.kind === "vehicle" && (
        <VehicleModal
          vehicle={vehicle}
          close={() => setModal({ kind: "none" })}
          onSubmit={(data: VehicleInput) => save(updateVehicle(vehicle.id, data))}
        />
      )}
      {modal.kind === "document" && (
        <DocumentModal
          document={modal.item}
          close={() => setModal({ kind: "none" })}
          onSubmit={(data: VehicleDocumentInput) =>
            save(
              modal.item
                ? updateDocument(modal.item.id, data)
                : addDocument(vehicle.id, data),
            )
          }
        />
      )}
      {modal.kind === "service" && (
        <ServiceModal
          service={modal.item}
          currentOdometer={vehicle.odometer}
          close={() => setModal({ kind: "none" })}
          onSubmit={(data: VehicleServiceInput) =>
            save(
              modal.item
                ? updateService(modal.item.id, data)
                : addService(vehicle.id, data),
              data.addAsExpense ? refreshFinance : undefined,
            )
          }
        />
      )}
      {modal.kind === "link" && (
        <LinkModal
          link={modal.item}
          close={() => setModal({ kind: "none" })}
          onSubmit={(data) =>
            save(modal.item ? updateLink(modal.item.id, data) : addLink(vehicle.id, data))
          }
        />
      )}

      <DeleteModal
        open={toDelete !== null}
        close={() => setToDelete(null)}
        onSubmit={handleDelete}
      />
    </div>
  );
};

const RowActions = ({
  name,
  onEdit,
  onDelete,
}: {
  name: string;
  onEdit: () => void;
  onDelete: () => void;
}) => (
  <div className="flex shrink-0 items-center">
    <button
      type="button"
      aria-label={`Edit ${name}`}
      onClick={onEdit}
      className="rounded-full p-2 text-muted hover:bg-surface-3 hover:text-primary"
    >
      <Pen size={15} />
    </button>
    <button
      type="button"
      aria-label={`Delete ${name}`}
      onClick={onDelete}
      className="rounded-full p-2 text-muted hover:bg-surface-3 hover:text-danger"
    >
      <Trash size={15} />
    </button>
  </div>
);

const EmptyHint = ({ icon, text }: { icon: React.ReactNode; text: string }) => (
  <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface px-6 py-10 text-center">
    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
      {icon}
    </span>
    <p className="text-sm text-muted">{text}</p>
  </div>
);
