import React from "react";
import { AmountInput, Button, Input } from "../ui";
import type { ProductPricingMode } from "@/types/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useGetMarkupRates } from "@/api/markup";
import MarkupPreview from "./MarkupPreview";

export type PricingValues = {
  pricingMode: ProductPricingMode;
  price: number;
  oldPrice: number;
  costPrice: number;
  markupOverride: string;
  oldPriceOverride: string;
};

export const emptyPricing: PricingValues = {
  pricingMode: "MARKUP",
  price: 0,
  oldPrice: 0,
  costPrice: 0,
  markupOverride: "",
  oldPriceOverride: "",
};

/** "" means no override; "0" is a real 0% override. */
export const toPercent = (value: string) => (value.trim() === "" ? undefined : Number(value));
const badPercent = (value: string) => {
  const n = toPercent(value);
  return n !== undefined && !(Number.isFinite(n) && n >= 0);
};

export function usePricing(values: PricingValues, subCategoryId: string, isTelegramDraft: boolean) {
  // Telegram drafts keep manual pricing.
  const isMarkup = !isTelegramDraft && values.pricingMode === "MARKUP";

  // Debounced as a string, so a new object on each render doesn't restart the timer.
  const key = JSON.stringify({
    subCategoryId: Number(subCategoryId),
    costPrice: values.costPrice > 0 ? values.costPrice : undefined,
    markupPercentOverride: badPercent(values.markupOverride) ? undefined : toPercent(values.markupOverride),
    oldPricePercentOverride: badPercent(values.oldPriceOverride) ? undefined : toPercent(values.oldPriceOverride),
  });
  const debouncedKey = useDebouncedValue(key);
  const params = JSON.parse(debouncedKey);
  const rates = useGetMarkupRates(params, { enabled: isMarkup });

  const unavailable = rates.data?.configured === false;
  const oldPriceTooLow = !isMarkup && values.oldPrice > 0 && values.oldPrice <= values.price;
  const missing = isMarkup
    ? [!(values.costPrice > 0) && "cost price"]
    : [!(values.price > 0) && "price", !(values.oldPrice > 0) && "old price"];
  const invalid = isMarkup
    ? unavailable || badPercent(values.markupOverride) || badPercent(values.oldPriceOverride)
    : oldPriceTooLow;

  const payload = isMarkup
    ? {
        pricingMode: "MARKUP" as const,
        costPrice: values.costPrice,
        markupPercentOverride: toPercent(values.markupOverride),
        oldPricePercentOverride: toPercent(values.oldPriceOverride),
      }
    : {
        ...(!isTelegramDraft && { pricingMode: "MANUAL" as const }),
        price: values.price,
        oldPrice: values.oldPrice,
      };

  return {
    isMarkup,
    unavailable,
    oldPriceTooLow,
    invalid,
    payload,
    missing: missing.filter(Boolean) as string[],
    preview: {
      rates: rates.data,
      costPrice: (params.costPrice ?? 0) as number,
      hasSubCategory: Number(subCategoryId) > 0,
      loading: key !== debouncedKey || rates.isFetching,
      failed: rates.isError,
    },
  };
}

type Props = {
  values: PricingValues;
  pricing: ReturnType<typeof usePricing>;
  currency: string;
  isTelegramDraft: boolean;
  errors: Record<string, string | undefined>;
  onChange: (patch: Partial<PricingValues>) => void;
  saved?: { mode: ProductPricingMode; price: number; oldPrice: number; repriced: boolean };
};

export default function PricingSection({ values, pricing, currency, isTelegramDraft, errors, onChange, saved }: Props) {
  const text = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    onChange({ [e.target.name]: e.target.value });

  const current = saved && (
    <div className="mb-4 rounded-md border border-(--table-border) bg-(--elevated) p-3 text-sm">
      <p className="font-semibold">Current price {currency}{saved.price.toLocaleString()}</p>
      {saved.oldPrice > 0 && <p>Crossed-out price <s>{currency}{saved.oldPrice.toLocaleString()}</s></p>}
      {!pricing.isMarkup && <p className="mt-1 text-(--muted)">This price is kept. Save, then reopen the product to edit it.</p>}
    </div>
  );

  return (
    <fieldset className="mb-4">
      <legend className="mb-2 font-semibold">Pricing</legend>

      {!isTelegramDraft && (
        <div role="tablist" aria-label="Pricing mode" className="mb-4 flex border-b border-(--table-border) w-fit">
          {(["MARKUP", "MANUAL"] as const).map((mode) => {
            const active = values.pricingMode === mode;
            return (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={mode === "MARKUP" && pricing.unavailable}
                onClick={() => onChange({ pricingMode: mode })}
                className={`-mb-px cursor-pointer border-b-2 px-4 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  active
                    ? "border-(--primary) font-semibold text-(--primary)"
                    : "border-transparent text-(--muted) hover:text-(--primary)"
                }`}
              >
                {mode === "MARKUP" ? "Markup (cost + %)" : "Manual price"}
              </button>
            );
          })}
        </div>
      )}

      {pricing.isMarkup ? (
        <>
          <AmountInput tag="Cost price" name="costPrice" placeholder="Enter cost price" value={values.costPrice} onChange={(n) => onChange({ costPrice: n })} required error={errors["product.costPrice"]} />
          {saved?.mode === "MARKUP" && !saved.repriced ? current : <MarkupPreview {...pricing.preview} currency={currency} />}
          <details className="mb-3">
            <summary className="mb-2 cursor-pointer text-sm">Override markup for this product</summary>
            <Input input_type="text" element="input" tag="Markup %" name="markupOverride" placeholder="Leave empty to use the default" value={values.markupOverride} handler={text} optional error={badPercent(values.markupOverride) ? "Enter a number, 0 or higher." : errors["product.markupPercentOverride"]} />
            <Input input_type="text" element="input" tag="Old price %" name="oldPriceOverride" placeholder="Leave empty to use the default" value={values.oldPriceOverride} handler={text} optional error={badPercent(values.oldPriceOverride) ? "Enter a number, 0 or higher." : errors["product.oldPricePercentOverride"]} />
          </details>
        </>
      ) : saved?.mode === "MARKUP" ? current : (
        <>
          <AmountInput tag="Product price" name="price" placeholder="Enter price" value={values.price} onChange={(n) => onChange({ price: n })} required error={errors["product.price"]} />
          <AmountInput
            tag="Old price"
            name="oldPrice"
            placeholder="Enter old price"
            value={values.oldPrice}
            onChange={(n) => onChange({ oldPrice: n })}
            helperText="Shown crossed out next to the price, so it should be higher."
            required
            error={errors["product.oldPrice"] ?? (pricing.oldPriceTooLow ? "Old price must be higher than the price." : undefined)}
          />
        </>
      )}
    </fieldset>
  );
}