import { Bike, Car, Caravan, LucideIcon, Scooter, Truck } from "lucide-react";
import {
  ExpiryStatus,
  formatDaysLeft,
  VehicleType,
} from "@/services/garage";

export const VEHICLE_ICON: Record<VehicleType, LucideIcon> = {
  car: Car,
  bike: Bike,
  scooter: Scooter,
  truck: Truck,
  other: Caravan,
};

const STATUS_STYLE: Record<Exclude<ExpiryStatus, "none">, string> = {
  valid: "bg-success/12 text-success",
  expiring: "bg-warning/15 text-warning",
  expired: "bg-danger/15 text-danger",
};

export const StatusBadge = ({
  status,
  daysLeft,
}: {
  status: ExpiryStatus;
  daysLeft: number | null;
}) => {
  if (status === "none" || daysLeft === null) {
    return (
      <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[11px] text-muted">
        No expiry
      </span>
    );
  }

  const text =
    status === "expired"
      ? `Expired ${formatDaysLeft(daysLeft)}`
      : status === "expiring"
        ? `Expires ${formatDaysLeft(daysLeft)}`
        : "Valid";

  return (
    <span
      className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[status]}`}
    >
      {text}
    </span>
  );
};

// Opens in the system browser (Capacitor hands off external http(s)
// navigation to the OS); `url` is always normalised to http(s) on save.
export const ExternalAnchor = ({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className={className}
    onClick={(e) => e.stopPropagation()}
  >
    {children}
  </a>
);
