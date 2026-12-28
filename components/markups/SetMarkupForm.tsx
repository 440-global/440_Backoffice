"use client";

import { AxiosError } from "axios";
import { FormEvent, useState } from "react";
import { useSetCategoryMarkup, useSetGlobalMarkup, useSetSubCategoryMarkup } from "@/api/markup";
import { useNestedForm } from "@/hooks/use-nested-form";
// Move MarkupRow from MarkupPage into your types file
import type { GlobalMarkupForm, MarkupRow } from "@/types/types";
import { useToast } from "@/components/ui/toast/ToastContext";
import { Button, Input } from "../ui";

type Props = {
  row: MarkupRow;
  onSuccess: () => void;
};

type MarkupError = {
  message?: string;
  details?: { largestPriceChangePct?: number };
};

const SetMarkupForm = ({ row, onSuccess }: Props) => {
  const [initialValues] = useState<GlobalMarkupForm>(() => ({
    markupPercent: row.markupPercent ?? row.effective.markupPercent ?? 0,
    oldPricePercent: row.oldPricePercent ?? row.effective.oldPricePercent ?? 0,
    confirm: false,
  }));
  const [largeChange, setLargeChange] = useState<number | null>(null);
  const { formValues, handleChange } = useNestedForm<GlobalMarkupForm>(initialValues);
  const { toast } = useToast();

  const globalMarkup = useSetGlobalMarkup();
  const categoryMarkup = useSetCategoryMarkup();
  const subCategoryMarkup = useSetSubCategoryMarkup();
  const isPending = globalMarkup.isPending || categoryMarkup.isPending || subCategoryMarkup.isPending;

  const warn = (title: string, description: string) =>
    toast({ variant: "warning", title, description });

  const save = async (confirm: boolean) => {
    // Inputs can hand back strings, and Number("") would silently become 0
    const fields = ["markupPercent", "oldPricePercent"] as const;
    const body: Partial<GlobalMarkupForm> = { confirm };

    for (const field of fields) {
      const raw = String(formValues[field]).trim();
      const value = Number(raw);

      if (raw === "" || !(value >= 0 && value <= 1000)) {
        warn("Invalid percentage", "Enter a number from 0 to 1000.");
        return;
      }
      // Send only what changed, so untouched fields keep inheriting
      if (value !== initialValues[field]) body[field] = value;
    }

    if (body.markupPercent === undefined && body.oldPricePercent === undefined) {
      warn("Nothing to save", "Change a percentage first.");
      return;
    }

    try {
      if (row.scopeType === "GLOBAL") {
        await globalMarkup.mutateAsync({body});
      } else if (row.scopeType === "CATEGORY") {
        await categoryMarkup.mutateAsync({ body, categoryId: row.scopeId! });
      } else {
        await subCategoryMarkup.mutateAsync({ body, subCategoryId: row.scopeId! });
      }
      onSuccess();
    } catch (error: unknown) {
      const err = error as AxiosError<MarkupError>;
      const pct = err.response?.data?.details?.largestPriceChangePct;

      if (err.response?.status === 409 && pct !== undefined) {
        setLargeChange(pct);
        return;
      }

      toast({
        variant: "danger",
        title: "Error",
        description: err.response?.data?.message || err.message || "Something went wrong",
        duration: 3000,
      });
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    save(largeChange !== null);
  };

  // Editing after a warning needs a fresh check from the server
  const onChange: typeof handleChange = (e) => {
    setLargeChange(null);
    handleChange(e);
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2 className="mb-4 text-lg font-semibold text-(--text)">Set {row.name} markup</h2>
      <Input
        element="input"
        input_type="number"
        tag="Markup (%)"
        placeholder="Enter markup percentage"
        name="markupPercent"
        value={formValues.markupPercent}
        handler={onChange}
        required
      />
      <Input
        element="input"
        input_type="number"
        tag="Old price (%)"
        placeholder="Enter old price percentage"
        name="oldPricePercent"
        value={formValues.oldPricePercent}
        handler={onChange}
        required
      />
      {largeChange !== null && (
        <p role="alert" className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          This moves some prices by {largeChange}%. Save again to confirm.
        </p>
      )}
      <Button primary isFullWidth className="rounded-xl!" disabled={isPending}>
        {largeChange !== null ? "Confirm and save" : "Save markup"}
      </Button>
    </form>
  );
};

export default SetMarkupForm;