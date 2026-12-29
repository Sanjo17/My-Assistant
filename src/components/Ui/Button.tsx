"use client";

import { ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

interface Props {
  label: string;
  type?: "text" | "button";
  onClick: () => void;
  variant?: ButtonVariant;
  className?: string;
  loading?: boolean;
  disabled?: boolean;
  children?: ReactNode;
  ariaLabel?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover font-medium",
  secondary: "bg-surface-3 text-primary hover:bg-border-light",
  ghost: "text-secondary hover:bg-surface-3 hover:text-primary",
  danger: "bg-danger/15 text-danger hover:bg-danger/25 font-medium",
};

export const Button = ({
  label,
  type = "button",
  onClick,
  variant = "secondary",
  className = "",
  loading = false,
  disabled = false,
  children,
  ariaLabel,
}: Props) => {
  const isDisabled = loading || disabled;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      aria-label={ariaLabel}
      className={`inline-flex items-center justify-center gap-2 rounded-xl text-sm transition-colors ${
        type === "text" ? "" : VARIANT_CLASSES[variant]
      } ${isDisabled ? "cursor-not-allowed opacity-50" : ""} ${className}`}
    >
      {loading ? "Saving..." : label}
      {children}
    </button>
  );
};
