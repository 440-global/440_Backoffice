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
  /** Adds a search box that filters the list. */
  searchable?: boolean;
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
  searchable,
  "aria-describedby": describedBy,
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const normalized: DropdownOption<T>[] = options.map((opt) =>
    typeof opt === "object" ? opt : { label: String(opt), value: opt },
  );
  const hasValue = value !== "" && value !== null && value !== undefined;
  const selected = hasValue
    ? normalized.find((o) => String(o.value) === String(value))
    : undefined;

  const term = query.trim().toLowerCase();
  const filtered = normalized.filter((o) => o.label.toLowerCase().includes(term));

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

  const toggle = () => {
    setQuery("");
    setActive(0);
    setOpen((o) => !o);
  };

  const choose = (next: T) => {
    onChange(next);
    setOpen(false);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault(); // don't submit the surrounding form
      if (filtered[active]) choose(filtered[active].value);
    }
  };

  return (
    <div
      ref={ref}
      className={cn("relative", wrapperClassName)}
      onBlur={(e) => {
        // close when focus tabs away
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        id={id}
        name={name}
        disabled={disabled}
        onFocus={onFocus}
        onClick={toggle}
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
        <div className="absolute z-10 mt-2 p-2 w-full bg-(--card) border border-(--table-border) rounded-md shadow-lg">
          {searchable && (
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search..."
              aria-label="Search options"
              className="mb-2 w-full rounded border border-(--table-border) px-3 py-2 text-sm focus:outline-(--primary)"
            />
          )}
          <ul
            role="listbox"
            className="max-h-60 overflow-auto"
            onMouseDown={(e) => e.preventDefault()} // keeps focus so clicks register
          >
            {filtered.map((opt, i) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  ref={searchable && i === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                  onClick={() => choose(opt.value)}
                  className={cn(
                    "px-3 py-2 rounded hover:bg-slate-100 hover:text-(--muted) cursor-pointer",
                    searchable && i === active && "bg-(--elevated)",
                    isSelected && "bg-(--primary)/10 text-(--primary)",
                  )}
                >
                  {opt.label}
                </li>
              );
            })}
          </ul>
          {filtered.length === 0 && (
            <p className="px-3 py-2 text-sm text-(--muted)">No matches</p>
          )}
        </div>
      )}
    </div>
  );
}

export default Dropdown;