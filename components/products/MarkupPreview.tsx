import { MarkupRates } from "@/types/types";

type Props = {
  rates?: MarkupRates;
  currency: string;
  costPrice: number;
  hasSubCategory: boolean;
  loading: boolean;
  failed: boolean;
};

const source = (value: string | null) =>
  value ? value.toLowerCase().replace(/_/g, " ") : "default";

export default function MarkupPreview({ rates, currency, costPrice, hasSubCategory, loading, failed }: Props) {
  const money = (n: number) => `${currency}${n.toLocaleString()}`;

  let body: React.ReactNode;
  if (!hasSubCategory) body = "Select a sub-category to see its markup rates.";
  else if (loading) body = "Calculating…";
  else if (failed || !rates) body = "Couldn't load the markup rates. You can still save with a cost price.";
  else if (!rates.configured) body = "Set the global markup first, or switch to Manual price.";
  else if (rates.price === null || rates.oldPrice === null)
    body = `Markup ${rates.markupPercent}% (${source(rates.markupSource)}), old price +${rates.oldPricePercent}% (${source(rates.oldPriceSource)}). Enter a cost to see the prices.`;
  else
    body = (
      <>
        <p className="text-base font-semibold text-(--primary)">Selling price {money(rates.price)}</p>
        <p>
          Cost {money(costPrice)} + {rates.markupPercent}% markup ({source(rates.markupSource)})
        </p>
        <p>
          Crossed-out price <s>{money(rates.oldPrice)}</s> (+{rates.oldPricePercent}%, {source(rates.oldPriceSource)})
        </p>
      </>
    );

  return (
    <div aria-live="polite" className="mb-4 rounded-md border border-(--table-border) bg-(--elevated) p-3 text-sm">
      {body}
    </div>
  );
}