"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Warehouse } from "lucide-react";
import { PageHeader } from "@/components/Ui/PageHeader";
import {
  addVehicle,
  GarageAlert,
  getGarageAlerts,
  getVehicles,
  Vehicle,
  VehicleInput,
} from "@/services/garage";
import { VehicleModal } from "./VehicleModal";
import { VEHICLE_ICON } from "./shared";

export const vehicleHref = (id: string) =>
  `/root/garage/vehicle?id=${encodeURIComponent(id)}`;

// Short, card-sized wording: "Insurance · 12d", "PUC expired".
const alertText = (alert: GarageAlert) => {
  if (alert.status === "service") {
    if (alert.daysLeft < 0) return "Service overdue";
    if (alert.daysLeft === 0) return "Service today";
    return `Service · ${alert.daysLeft}d`;
  }

  if (alert.status === "expired") return `${alert.shortLabel} expired`;
  if (alert.daysLeft === 0) return `${alert.shortLabel} · today`;

  return `${alert.shortLabel} · ${alert.daysLeft}d`;
};

const isUrgent = (alert: GarageAlert) => alert.daysLeft < 0;

const MAX_CARD_ALERTS = 2;

export const Garage = () => {
  const router = useRouter();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [alerts, setAlerts] = useState<GarageAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    Promise.all([getVehicles(), getGarageAlerts()])
      .then(([v, a]) => {
        setVehicles(v);
        setAlerts(a);
      })
      .catch((error) => console.error("Failed to load garage:", error))
      .finally(() => setLoading(false));
  }, []);

  // Alerts per vehicle, already sorted most urgent first.
  const alertsByVehicle = useMemo(() => {
    const map = new Map<string, GarageAlert[]>();

    for (const alert of alerts) {
      map.set(alert.vehicleId, [...(map.get(alert.vehicleId) ?? []), alert]);
    }

    return map;
  }, [alerts]);

  const handleAdd = (data: VehicleInput) => {
    addVehicle(data)
      .then((vehicle) => router.push(vehicleHref(vehicle.id)))
      .catch((error) => console.error("Failed to add vehicle:", error));
  };

  if (loading) {
    return (
      <div className="flex h-60 items-center justify-center text-sm text-muted">
        Loading…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Garage"
        subtitle={
          vehicles.length
            ? `${vehicles.length} ${vehicles.length === 1 ? "vehicle" : "vehicles"}`
            : undefined
        }
        actionLabel="Add"
        onAction={() => setAdding(true)}
      />

      {vehicles.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Warehouse size={22} />
          </span>
          <div>
            <p className="text-primary">Your garage is empty</p>
            <p className="text-sm text-muted">
              Add a vehicle to keep its papers, service history and links in one
              place
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {vehicles.map((vehicle) => {
            const Icon = VEHICLE_ICON[vehicle.type];
            const vehicleAlerts = alertsByVehicle.get(vehicle.id) ?? [];
            const shown = vehicleAlerts.slice(0, MAX_CARD_ALERTS);
            const hidden = vehicleAlerts.length - shown.length;
            const anyUrgent = vehicleAlerts.some(isUrgent);

            return (
              <button
                key={vehicle.id}
                type="button"
                onClick={() => router.push(vehicleHref(vehicle.id))}
                className="flex flex-col overflow-hidden rounded-2xl bg-surface-2 text-left transition-colors hover:bg-surface-3"
              >
                <span className="relative block aspect-[4/3] w-full bg-surface-3">
                  {vehicle.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={vehicle.photo}
                      alt={vehicle.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-accent/70">
                      <Icon size={44} strokeWidth={1.3} />
                    </span>
                  )}

                  {vehicleAlerts.length > 0 && (
                    <span
                      className={`absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-semibold shadow ${
                        anyUrgent ? "bg-danger text-background" : "bg-warning text-background"
                      }`}
                      aria-label={`${vehicleAlerts.length} alerts`}
                    >
                      {vehicleAlerts.length}
                    </span>
                  )}
                </span>

                <span className="flex flex-1 flex-col gap-1.5 p-3">
                  <span className="truncate font-medium text-primary">
                    {vehicle.name}
                  </span>

                  {vehicleAlerts.length === 0 ? (
                    <span className="flex items-center gap-1 text-xs text-success">
                      <Check size={13} strokeWidth={2.5} />
                      All good
                    </span>
                  ) : (
                    <span className="flex flex-col gap-1">
                      {shown.map((alert, i) => (
                        <span
                          key={`${alert.label}-${i}`}
                          className={`flex min-w-0 items-center gap-1.5 text-xs ${
                            isUrgent(alert) ? "text-danger" : "text-warning"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              isUrgent(alert) ? "bg-danger" : "bg-warning"
                            }`}
                          />
                          <span className="truncate">{alertText(alert)}</span>
                        </span>
                      ))}
                      {hidden > 0 && (
                        <span className="text-xs text-muted">+{hidden} more</span>
                      )}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {adding && (
        <VehicleModal
          vehicle={null}
          close={() => setAdding(false)}
          onSubmit={handleAdd}
        />
      )}
    </div>
  );
};
