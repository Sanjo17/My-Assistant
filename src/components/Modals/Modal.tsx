"use client";

import { ReactNode } from "react";
import { X } from "lucide-react";
import { Button, ButtonVariant } from "../Ui/Button";

interface Props {
  open: boolean;
  close: () => void;
  title: string;
  children: ReactNode;
  submitLoading: boolean;
  onSubmit?: () => void;
  onCancel?: () => void;
  submitLabel?: string;
  submitVariant?: ButtonVariant;
}

// A bottom sheet on phones (easy to reach with a thumb), a centered
// dialog on wider screens.
export const Modal = ({
  open,
  close,
  title,
  children,
  onCancel,
  onSubmit,
  submitLoading,
  submitLabel = "Save",
  submitVariant = "primary",
}: Props) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-3xl border border-border bg-surface-2 shadow-game sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Grab handle (visual cue for the sheet) */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-border-light" />
        </div>

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between px-5 pt-3 pb-2 sm:pt-5">
          <h2 className="text-base font-semibold text-primary">{title}</h2>

          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="rounded-full p-1.5 text-muted hover:bg-surface-3 hover:text-primary"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto px-3 py-3">{children}</div>

        {/* Footer */}
        {onCancel && onSubmit && (
          <div className="flex shrink-0 gap-2 px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <Button
              label="Cancel"
              onClick={onCancel}
              variant="secondary"
              className="h-11 flex-1"
            />
            <Button
              label={submitLabel}
              onClick={onSubmit}
              variant={submitVariant}
              className="h-11 flex-1"
              loading={submitLoading}
            />
          </div>
        )}
      </div>
    </div>
  );
};
