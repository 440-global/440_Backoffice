"use client";
import { useEffect, useRef, useState } from "react";
import { RiArrowDownSLine } from "react-icons/ri";
import { cn } from "./utils";

export type DropdownOption<T extends string | number> = {
  label: string;
  value: T;
};

type DropdownProps<T extends string | number> = {
  options: (T | DropdownOption<T>)[];
  value: T | "" | null;
  onChange: (value: T) => void;
  className?: string;
  /** Wrapper sizing. Defaults to `w-40`; pass `w-full` inside forms. */
  wrapperClassName?: string;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  error?: boolean;
  onFocus?: () => void;
  "aria-describedby"?: string;
};

function Dropdown<T extends string | number>({
  options,
  value,
  onChange,
  className,
  wrapperClassName = "w-40",
  placeholder,
  disabled,
  id,
  name,
  error,
  onFocus,
  "aria-describedby": describedBy,
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const normalized: DropdownOption<T>[] = options.map((opt) =>
    typeof opt === "object" ? opt : { label: String(opt), value: opt },
  );
  const hasValue = value !== "" && value !== null && value !== undefined;
  const selected = hasValue
    ? normalized.find((o) => String(o.value) === String(value))
    : undefined;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", wrapperClassName)}>
      <button
        type="button"
        id={id}
        name={name}
        disabled={disabled}
        onFocus={onFocus}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={!!error}
        aria-describedby={describedBy}
        className={cn(
          "w-full bg-(--card) border border-(--table-border) p-3 rounded-md flex justify-between items-center text-left focus:outline-(--primary) disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-red-400 focus:outline-red-400",
          className,
        )}
      >
        <span className={cn("truncate", !selected && "text-(--muted)")}>
          {selected ? selected.label : (placeholder ?? "")}
        </span>
        <RiArrowDownSLine
          className={cn("shrink-0 transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute z-10 mt-2 p-2 w-full max-h-60 overflow-auto bg-(--card) border border-(--table-border) rounded-md shadow-lg"
        >
          {normalized.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "px-3 py-2 rounded hover:bg-slate-100 hover:text-(--muted) cursor-pointer",
                  isSelected && "bg-(--primary)/10 text-(--primary)",
                )}
              >
                {opt.label}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default Dropdown;