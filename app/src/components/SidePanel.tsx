import { useEffect, useRef, type ReactNode } from "react";
import { useApp } from "../context/AppContext";
import { pick } from "../lib/i18n";
import { Icon } from "./Icon";

/** Native modal dialog: Escape, focus trap and backdrop come from the browser. */
export function Dialog({
  className,
  label,
  onClose,
  children,
}: {
  className: string;
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </dialog>
  );
}

export function SidePanel({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { locale } = useApp();
  return (
    <Dialog className="side-panel" label={title} onClose={onClose}>
      <div className="side-panel-body">
        <button
          type="button"
          className="panel-close"
          onClick={onClose}
          aria-label={pick(locale, "Fermer", "Close")}
        >
          <Icon name="x" />
        </button>
        <h2>{title}</h2>
        {children}
      </div>
    </Dialog>
  );
}
