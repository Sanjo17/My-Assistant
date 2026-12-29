import { Plus } from "lucide-react";
import { Button } from "./Button";

interface Props {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const PageHeader = ({ title, subtitle, actionLabel, onAction }: Props) => {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-primary">
          {title}
        </h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>

      {actionLabel && onAction && (
        <Button
          label={actionLabel}
          onClick={onAction}
          variant="primary"
          className="h-10 shrink-0 pl-3 pr-4"
        >
          <Plus size={16} className="order-first" />
        </Button>
      )}
    </div>
  );
};
