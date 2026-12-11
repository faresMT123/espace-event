import type { GuestStatus } from "@/types";

interface StatusSelectorProps {
  value: GuestStatus;
  onChange: (value: GuestStatus) => void;
  disabled?: boolean;
  compact?: boolean;
}

/** Two check-boxes: "Présent" and "Absent". They exclude each other. */
export function StatusSelector({ value, onChange, disabled = false, compact = false }: StatusSelectorProps) {
  const toggle = (target: Exclude<GuestStatus, null>) => {
    onChange(value === target ? null : target);
  };

  const base = compact
    ? "gap-1.5 rounded-lg px-2 py-1 text-xs"
    : "gap-2 rounded-xl px-3 py-2 text-sm";

  return (
    <div className={compact ? "flex items-center gap-1" : "flex flex-wrap items-center gap-2"}>
      <label
        className={`inline-flex cursor-pointer select-none items-center border font-medium transition ${base} ${
          value === "present"
            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
        } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
      >
        <input
          type="checkbox"
          className="h-3.5 w-3.5 accent-emerald-600"
          checked={value === "present"}
          disabled={disabled}
          onChange={() => toggle("present")}
        />
        Présent
      </label>
      <label
        className={`inline-flex cursor-pointer select-none items-center border font-medium transition ${base} ${
          value === "absent"
            ? "border-rose-300 bg-rose-50 text-rose-700"
            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
        } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
      >
        <input
          type="checkbox"
          className="h-3.5 w-3.5 accent-rose-600"
          checked={value === "absent"}
          disabled={disabled}
          onChange={() => toggle("absent")}
        />
        Absent
      </label>
    </div>
  );
}
