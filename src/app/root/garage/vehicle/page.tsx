import { Suspense } from "react";
import { VehicleDetail } from "../components/VehicleDetail";

// The vehicle id comes from ?id= (vehicles only exist on the device, so
// there are no paths to pre-render). useSearchParams needs a Suspense
// boundary in a static export.
export default function VehiclePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-60 items-center justify-center text-sm text-muted">
          Loading…
        </div>
      }
    >
      <VehicleDetail />
    </Suspense>
  );
}
