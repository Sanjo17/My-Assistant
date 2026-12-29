import {
  HTMLInputTypeAttribute,
  InputHTMLAttributes,
} from "react";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  type?: HTMLInputTypeAttribute;
}

export const Input = ({
  label,
  type = "text",
  id,
  className = "",
  ...props
}: Props) => {
  const inputId = id || `input-${label.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-xs font-medium text-secondary">
        {label}
      </label>

      <input
        id={inputId}
        type={type}
        className={`w-full h-11 rounded-xl border border-border bg-surface px-3.5 text-primary outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent-soft ${className}`}
        {...props}
      />
    </div>
  );
};
