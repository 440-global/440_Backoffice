import { useCallback, useState, type ChangeEvent } from "react";
import { setIn, getIn } from "@/lib/object-path";

export function useDraftFilters<T extends object>(initial: T) {
  const [applied, setApplied] = useState<T>(initial);
  const [draft, setDraft] = useState<T>(initial);
  const [open, setOpen] = useState(false);

  const openDrawer = useCallback(() => {
    setDraft(applied);
    setOpen(true);
  }, [applied]);

  const closeDrawer = useCallback(() => setOpen(false), []);

  const apply = useCallback(() => {
    setApplied(draft);
    setOpen(false);
  }, [draft]);

  const reset = useCallback(() => {
    setDraft(initial);
    setApplied(initial);
    setOpen(false);
  }, [initial]);

  const setField = useCallback(
    <K extends keyof T>(key: K, value: T[K]) =>
      setDraft((prev) => ({ ...prev, [key]: value })),
    [],
  );

  const handleChange = useCallback(
    (
      e: ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => {
      const { name, type, value } = e.target;
      const checked = (e.target as HTMLInputElement).checked;

      setDraft((prev) => {
        let next: unknown = value;

        if (type === "checkbox") {
          next = checked;
        } else if (typeof getIn(prev, name) === "number" || type === "number") {
          next = value === "" ? 0 : Number(value);
        }

        return setIn(prev, name, next);
      });
    },
    [],
  );

  return {
    applied,
    draft,
    setField,
    handleChange,
    open,
    openDrawer,
    closeDrawer,
    apply,
    reset,
  };
}