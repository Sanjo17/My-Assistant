import {
  ChangeEvent,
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
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-medium text-primary">
        {label}
      </label>

      <input
        id={inputId}
        type={type}
        className={`w-full rounded-md border border-border bg-surface px-3 py-1 text-primary outline-none transition focus:border-accent ${className}`}
        {...props}
      />
    </div>
  );
};
