import {
  SelectHTMLAttributes,
} from "react";

interface SelectOption {
  label: string;
  value: string;
}

interface Props
  extends Omit<
    SelectHTMLAttributes<HTMLSelectElement>,
    "children"
  > {
  label: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = ({
  label,
  options,
  placeholder,
  id,
  className = "",
  ...props
}: Props) => {
  const selectId =
    id ||
    `select-${label
      .toLowerCase()
      .replace(/\s+/g, "-")}`;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={selectId}
        className="text-xs font-medium text-secondary"
      >
        {label}
      </label>

      <select
        id={selectId}
        className={`w-full h-11 rounded-xl border border-border bg-surface px-3.5 text-primary outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent-soft ${className}`}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};