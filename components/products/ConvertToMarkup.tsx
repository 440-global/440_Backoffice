"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui";
import { getApiError } from "@/lib/api-error";
import type { ConvertItem, ConvertResult, SingleProduct } from "@/types/types";
import { useConvertToMarkup } from "@/api/markup";

type Row = { cost: string; override: string };

export default function ConvertToMarkup({ products, onDone }: { products: SingleProduct[]; onDone: () => void }) {
  const [rows, setRows] = useState<Record<number, Row>>(() =>
    Object.fromEntries(products.map((p) => [Number(p.id), { cost: p.originalPrice?.toString() ?? "", override: "" }])),
  );
  const [result, setResult] = useState<ConvertResult | null>(null);
  const convert = useConvertToMarkup();

  const items: ConvertItem[] = products.map((p) => {
    const { cost, override } = rows[Number(p.id)];
    return {
      productId: Number(p.id),
      // Left out when empty: the API uses the stored cost, or skips the product.
      ...(Number(cost) > 0 && { costPrice: Number(cost) }),
      ...(override.trim() !== "" && { markupPercentOverride: Number(override) }),
    };
  });
  const invalid = Object.values(rows).some((r) => [r.cost, r.override].some((v) => v !== "" && !(Number(v) >= 0)));

  const set = (id: number, patch: Partial<Row>) => {
    setRows((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
    setResult(null); // the preview no longer matches the inputs
    convert.reset();
  };

  const run = (dryRun: boolean) => convert.mutate({ items, dryRun }, { onSuccess: setResult });

  const applied = result?.dryRun === false;
  const names = new Map(products.map((p) => [Number(p.id), p.name]));
  const pools = result?.converted.reduce((sum, c) => sum + c.repricedPools, 0) ?? 0;
  const input = "w-24 rounded border border-(--table-border) bg-transparent p-2";

  return (
    <div className="pb-6 text-sm">
      {!applied && (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="text-left text-(--muted)">
              <tr>
                <th className="p-2">Product</th>
                <th className="p-2">Cost</th>
                <th className="p-2">Markup % (optional)</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const id = Number(p.id);
                return (
                  <tr key={id} className="border-t border-(--table-border)">
                    <td className="p-2">{p.name}</td>
                    <td className="p-2 whitespace-nowrap">
                      {p.costCurrency} <input aria-label={`Cost for ${p.name}`} inputMode="decimal" className={input} value={rows[id].cost} onChange={(e) => set(id, { cost: e.target.value })} />
                    </td>
                    <td className="p-2">
                      <input aria-label={`Markup override for ${p.name}`} inputMode="decimal" className={input} value={rows[id].override} onChange={(e) => set(id, { override: e.target.value })} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {result && (
        <div className="mt-4" aria-live="polite">
          <p className="font-semibold">
            {applied ? `${result.converted.length} product(s) moved to markup pricing` : `Preview: ${result.converted.length} product(s) will change`}
            {pools > 0 && ` (${pools} open pool(s) repriced)`}
          </p>
          <ul className="mt-2 space-y-1">
            {result.converted.map((c) => (
              <li key={c.productId}>
                {c.name}: {c.currency}{c.previousPrice.toLocaleString()} → <strong>{c.currency}{c.price.toLocaleString()}</strong>
                <span className={c.price > c.previousPrice ? "text-green-600" : c.price < c.previousPrice ? "text-red-500" : "text-(--muted)"}>
                  {" "}({c.price >= c.previousPrice ? "+" : "−"}{c.currency}{Math.abs(c.price - c.previousPrice).toLocaleString()})
                </span>
                <span className="text-(--muted)">, {c.markupPercent}% markup, crossed-out {c.currency}{c.oldPrice.toLocaleString()}</span>
              </li>
            ))}
            {result.skipped.map((s) => (
              <li key={s.productId} className="text-yellow-600">
                {names.get(s.productId) ?? `#${s.productId}`} skipped: {s.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {convert.error && <p role="alert" className="mt-3 text-red-500">{getApiError(convert.error).message}</p>}

      <div className="mt-4 flex justify-end gap-2">
        {applied ? (
          <Button type="button" primary onClick={onDone}>Done</Button>
        ) : result ? (
          <Button key="confirm" type="button" primary disabled={result.converted.length === 0} isLoading={convert.isPending} onClick={() => run(false)}>
            Confirm
          </Button>
        ) : (
          <Button key="preview" type="button" primary disabled={invalid} isLoading={convert.isPending} onClick={() => run(true)}>
            Preview prices
          </Button>
        )}
      </div>
    </div>
  );
}