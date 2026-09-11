"use client";

import { ReactNode } from "react";
import { Button } from "../Ui/Button";

interface Props {
  open: boolean;
  close: () => void;
  title: string;
  children: ReactNode;
  submitLoading : boolean;
  onSubmit?: () => void;
  onCancel?: () => void;

}

export const Modal = ({
  open,
  close,
  title,
  children,
  onCancel,
  onSubmit,
  submitLoading
}: Props) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={close}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col bg-surface shadow-game"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-lg font-semibold text-primary">{title}</h2>

          <button
            type="button"
            onClick={close}
            className="text-secondary hover:text-primary"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-4">{children}</div>
        {/* footer */}
        {onCancel && onSubmit ? (
          <div className="flex shrink-0 gap-2 justify-end p-3 border-t border-border">
            <Button
              label="Cancel"
              onClick={onCancel}
              type="button"
              className="border px-2!"
            />
            <Button
              label="Submit"
              onClick={onSubmit}
              type="button"
              textColor="black"
              bgColor="white"
              className="px-2!"
              loading = {submitLoading}
            />
          </div>
        ) : (
          <></>
        )}
      </div>
    </div>
  );
};
