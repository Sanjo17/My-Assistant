import {
  SelectHTMLAttributes,
  ReactNode,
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
    <div className="flex flex-col gap-2">
      <label
        htmlFor={selectId}
        className="text-sm font-medium text-primary"
      >
        {label}
      </label>

      <select
        id={selectId}
        className={`w-full rounded-md border border-border bg-surface px-3 py-2 text-primary outline-none transition focus:border-accent ${className}`}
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