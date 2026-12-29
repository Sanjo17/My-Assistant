import { Check } from "lucide-react";

interface Props {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export const Checkbox = ({ label, hint, checked, onChange, disabled }: Props) => {
  return (
    <label
      className={`flex items-start gap-3 rounded-xl bg-surface px-3.5 py-3 ${
        disabled ? "opacity-50" : "cursor-pointer"
      }`}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        aria-hidden
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent ${
          checked ? "border-accent bg-accent text-on-accent" : "border-border-light"
        }`}
      >
        {checked && <Check size={13} strokeWidth={3} />}
      </span>
      <span className="flex flex-col">
        <span className="text-sm text-primary">{label}</span>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
};
