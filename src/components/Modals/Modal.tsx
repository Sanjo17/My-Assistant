"use client";

import {
  AnimationEvent,
  CSSProperties,
  PointerEvent,
  ReactNode,
  useRef,
  useState,
} from "react";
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
  cancelLabel?: string;
  // Slide the drawer away before calling onSubmit. For simple confirm
  // dialogs; forms leave this off because their submit can still fail
  // validation and must keep the drawer open.
  dismissOnSubmit?: boolean;
}

// Past this many pixels a downward swipe closes the drawer.
const SWIPE_CLOSE_PX = 110;

const isPhoneLayout = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;

// A bottom drawer on phones (slides up, swipe down to close), a centered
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
  cancelLabel = "Cancel",
  dismissOnSubmit = false,
}: Props) => {
  // Stay mounted while the exit animation plays after `open` turns false.
  const [mounted, setMounted] = useState(open);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setMounted(true);
  }

  // A dismissal started from inside (backdrop, ✕, Cancel, swipe) animates
  // out first and calls the parent's callback once the drawer is gone -
  // so it also animates for parents that unmount the modal on close.
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<number | null>(null);

  const closing = pendingAction !== null || (mounted && !open);

  if (!mounted) return null;

  const dismiss = (action: () => void) => {
    if (!closing) setPendingAction(() => action);
  };

  const handlePanelAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || !closing) return;

    const action = pendingAction;
    setPendingAction(null);
    setMounted(false);
    setDragY(0);
    action?.();
  };

  // ---- swipe down to close (phones only)
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (closing || !isPhoneLayout() || (event.target as HTMLElement).closest("button")) return;
    dragStart.current = event.clientY;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return;
    setDragY(Math.max(0, event.clientY - dragStart.current));
  };

  const onPointerUp = () => {
    if (dragStart.current === null) return;
    dragStart.current = null;
    setDragging(false);

    if (dragY > SWIPE_CLOSE_PX) {
      dismiss(close); // sheet-down starts from the current --drag-y
    } else {
      setDragY(0); // snap back
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4 ${
        closing ? "animate-fade-out" : "animate-fade-in"
      }`}
    >
      {/* Backdrop - fades with the drawer, lightens while swiping */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
        style={{ opacity: dragY ? Math.max(0.2, 1 - dragY / 400) : undefined }}
        onClick={() => dismiss(close)}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onAnimationEnd={handlePanelAnimationEnd}
        className={`relative flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-3xl border border-border bg-surface-2 shadow-game will-change-transform sm:rounded-3xl ${
          closing
            ? "animate-sheet-down sm:animate-dialog-out"
            : "animate-sheet-up sm:animate-dialog-in"
        } ${dragging ? "" : "transition-transform duration-200 ease-out"}`}
        style={
          {
            transform: dragY && !closing ? `translateY(${dragY}px)` : undefined,
            "--drag-y": `${dragY}px`,
          } as CSSProperties
        }
      >
        {/* Drag area: grab handle + header */}
        <div
          className="shrink-0 touch-none select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="flex cursor-grab justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-border-light" />
          </div>

          <div className="flex items-center justify-between px-5 pt-3 pb-2 sm:pt-5">
            <h2 className="text-base font-semibold text-primary">{title}</h2>

            <button
              type="button"
              onClick={() => dismiss(close)}
              aria-label="Close"
              className="rounded-full p-1.5 text-muted hover:bg-surface-3 hover:text-primary"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto px-3 py-3">{children}</div>

        {/* Footer */}
        {onCancel && onSubmit && (
          <div className="flex shrink-0 gap-2 px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <Button
              label={cancelLabel}
              onClick={() => dismiss(onCancel)}
              variant="secondary"
              className="h-11 flex-1"
            />
            <Button
              label={submitLabel}
              onClick={() => (dismissOnSubmit ? dismiss(onSubmit) : onSubmit())}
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
