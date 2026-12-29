import { Meal } from "@/services/meal";
import { Clock, Pen, Trash } from "lucide-react";

interface Props {
  data: Meal;
  onEdit: (meal: Meal) => void;
  onDelete: (id: string) => void;
}

export const MealTile = ({ data, onEdit, onDelete }: Props) => {
  return (
    <div className="flex w-full min-w-0 items-center gap-2 rounded-xl bg-surface-3/70 py-2 pl-3 pr-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{data.name}</span>

        {(data.time || data.note) && (
          <span className="flex min-w-0 items-center gap-1 text-xs text-secondary">
            {data.time && (
              <>
                <Clock size={12} className="shrink-0" />
                <span className="shrink-0">{data.time}</span>
              </>
            )}
            {data.time && data.note && <span>·</span>}
            {data.note && <span className="truncate">{data.note}</span>}
          </span>
        )}
      </div>

      {data.calories !== undefined && (
        <span className="shrink-0 text-sm tabular-nums text-secondary">
          {data.calories} kcal
        </span>
      )}

      <button
        type="button"
        aria-label={`Edit ${data.name}`}
        onClick={() => onEdit(data)}
        className="shrink-0 rounded-full p-1.5 text-muted hover:bg-surface-3 hover:text-primary"
      >
        <Pen size={15} />
      </button>
      <button
        type="button"
        aria-label={`Delete ${data.name}`}
        onClick={() => onDelete(data.id)}
        className="shrink-0 rounded-full p-1.5 text-muted hover:bg-surface-3 hover:text-danger"
      >
        <Trash size={15} />
      </button>
    </div>
  );
};
