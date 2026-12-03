/** Dimmed layer behind a dialog: a press outside the dialog closes it. */
export default function Backdrop({ onClose, children, align = "end" }) {
  return (
    <div
      className={`absolute inset-0 z-20 flex bg-black/70 p-4 md:p-10 ${align === "end" ? "items-end justify-end" : "items-center justify-end"}`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      {children}
    </div>
  );
}
