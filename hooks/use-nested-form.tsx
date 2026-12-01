"use client"

import { getIn, setIn } from "@/lib/object-path";
import { useState, useCallback, ChangeEvent } from "react";

export function useNestedForm<T extends object>(defaults: T) {
  const [formValues, setFormValues] = useState<T>(defaults);

  const handleChange = useCallback(
    (
      e: ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => {
      const { name, type, value } = e.target;
      const checked = (e.target as HTMLInputElement).checked;

      setFormValues((prev) => {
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

  const reset = useCallback(() => setFormValues(defaults), [defaults]);
  const setField = useCallback(
    (path: string, value: unknown) =>
      setFormValues((prev) => setIn(prev, path, value)),
    [],
  );

  return { formValues, setFormValues, handleChange, reset, setField };
}
