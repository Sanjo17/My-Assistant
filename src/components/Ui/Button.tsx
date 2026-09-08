"use client";

import { ReactNode } from "react";

interface Props {
  label: string;
  type?: "text" | "button";
  onClick: () => void;
  textColor?: string;
  bgColor?: string;
  className?: string;
  loading?: boolean;
  disabled?: boolean;
  children?: ReactNode
}

export const Button = ({
  label,
  type = "button",
  onClick,
  textColor,
  bgColor,
  className = "",
  loading = false,
  disabled = false,
  children
}: Props) => {
  const isDisabled = loading || disabled;

  if (type === "text") {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={isDisabled}
        className={`${className} ${
          isDisabled ? "cursor-not-allowed opacity-50" : ""
        }`}
        style={{
          color: textColor || undefined,
        }}
      >
        {loading ? "Loading..." : label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      className={`${className} ${
        isDisabled ? "cursor-not-allowed opacity-50" : ""
      }`}
      style={{
        color: textColor || undefined,
        backgroundColor: bgColor || undefined,
      }}
    >
      {loading ? "Loading..." : label}
      {children}
    </button>
  );
};