"use client";

import { Fragment, useState } from "react";
import { RiAddFill, RiArrowGoBackLine, RiEditLine } from "react-icons/ri";
import { useGetMarkups, useResetMarkup } from "@/api/markup";
// Adjust the path if these types live elsewhere
import type { EffectivePricing, MarkupRow, PricingSource, ScopeType } from "@/types/types";
import { 
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow, 
} from "@/components/ui/table/TableWrapper";
import { ActionDropdown, Button } from "@/components/ui";
import { useCanManage } from "@/hooks/use-can";
import MyModal from "@/components/dashboard/Modal";
import SetMarkupForm from "@/components/markups/SetMarkupForm";
import { useToast } from "@/components/ui/toast/ToastContext";
import { useConfirm } from "@/components/ui/confirm";
import { AxiosError } from "axios";

const INDENT: Record<ScopeType, string> = {
  GLOBAL: "font-semibold",
  CATEGORY: "font-medium",
  SUBCATEGORY: "pl-10",
};

const MarkupPage = () => {
  const { data: markupData, isPending, error } = useGetMarkups();
  const [editing, setEditing] = useState<MarkupRow | null>(null);
  const { mutateAsync: resetMarkup } = useResetMarkup();
  const { toast } = useToast();
  const confirm = useConfirm();

  const canManage = useCanManage('rates');

  if (error) {
    return (
      <p role="alert" className="p-6 text-sm text-(--danger)">
        Couldn’t load markups. Refresh the page to try again.
      </p>
    );
  }

  const configured = markupData?.data.configured;
  const global = markupData?.data.global;
  const categories = markupData?.data.categories ?? [];
  const subcategories = markupData?.data.subcategories ?? [];

  const sourceLabel = (source: PricingSource) => {
    if (source === "GLOBAL") return "Global";
    if (source === "DEFAULT") return "Default";
    const [type, rawId] = source.split(":");
    const list = type === "CATEGORY" ? categories : subcategories;
    return list.find((item) => item.id === Number(rawId))?.name ?? source;
  };

  const globalRow: MarkupRow | null = global
    ? { ...global, scopeType: "GLOBAL", name: "Global" }
    : null;

  const groups = categories.map((category) => ({
    key: category.id,
    rows: [
      { ...category, scopeType: "CATEGORY", scopeId: category.id } as MarkupRow,
      ...subcategories
        .filter((sub) => sub.categoryId === category.id)
        .map((sub): MarkupRow => ({ ...sub, scopeType: "SUBCATEGORY", scopeId: sub.id })),
    ],
  }));

  const percentCell = (
    row: MarkupRow,
    own: number | null,
    effective: number | null,
    source: PricingSource,
  ) => (
    <TableCell>
      <span className="tabular-nums">{effective === null ? "Not set" : `${effective}%`}</span>
      {own === null && effective !== null && (
        <span className="block text-xs text-(--medium-grey)">
          {row.scopeType === "GLOBAL" ? "Default value" : `Inherits from ${sourceLabel(source)}`}
        </span>
      )}
    </TableCell>
  );

  const renderRow = (row: MarkupRow) => {
    const canReset =
      row.scopeType !== "GLOBAL" &&
      (row.markupPercent !== null || row.oldPricePercent !== null);

    return (
      <TableRow key={`${row.scopeType}-${row.scopeId ?? "all"}`}>
        <TableCell className={INDENT[row.scopeType]}>{row.name}</TableCell>
        {percentCell(row, row.markupPercent, row.effective.markupPercent, row.effective.markupSource)}
        {percentCell(row, row.oldPricePercent, row.effective.oldPricePercent, row.effective.oldPriceSource)}
        <TableCell className="text-right tabular-nums">{row.markupProducts ?? 0}</TableCell>
        <TableCell className="text-right">
          <ActionDropdown
            actions={[
              ...(canManage ? [{ label: "Edit", icon: <RiEditLine />, onClick: () => setEditing(row) }] : []),
              ...(canReset && canManage
                ? [{ label: "Reset to inherit", icon: <RiArrowGoBackLine />, danger: true, onClick: () => handleReset(row) }]
                : []),
            ]}
          />
        </TableCell>
      </TableRow>
    );
  };

  const handleReset = async (row: MarkupRow) => {
    const { scopeType, scopeId } = row;
    if (scopeType === "GLOBAL" || scopeId === undefined) return;
  
    const ok = await confirm(`Reset the markup for ${row.name}? It will inherit from the level above.`);
    if (!ok) return;
  
    const showError = (error: unknown) => {
      const err = error as AxiosError<{ message?: string }>;
      toast({
        variant: "danger",
        title: "Error",
        description: err.response?.data?.message || err.message || "Something went wrong",
      });
    };
  
    try {
      await resetMarkup({ scopeType, scopeId });
    } catch (error: unknown) {
      const err = error as AxiosError<{ details?: { largestPriceChangePct?: number } }>;
      const pct = err.response?.data?.details?.largestPriceChangePct;
  
      if (err.response?.status !== 409 || pct === undefined) return showError(error);
  
      const sure = await confirm(`This moves some prices by ${pct}%. Are you sure?`);
      if (!sure) return;
  
      try {
        await resetMarkup({ scopeType, scopeId, force: true });
      } catch (retryError: unknown) {
        showError(retryError);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-2xl font-bold">Markup Settings</h3>
        </div>
      </div>
      {configured === false && (
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Set the global markup before creating markup-priced products.
        </div>
      )}

      <Table aria-label="Pricing markups">
        <TableHeader>
          <TableRow>
            <TableColumn>Level</TableColumn>
            <TableColumn>Markup</TableColumn>
            <TableColumn>Old price</TableColumn>
            <TableColumn className="text-right!">Markup products</TableColumn>
            <TableColumn className="w-16">
              <span className="sr-only">Actions</span>
            </TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody isLoading={isPending}>
          {globalRow && renderRow(globalRow)}
          {groups.map((group) => (
            <Fragment key={group.key}>{group.rows.map(renderRow)}</Fragment>
          ))}
        </TableBody>
      </Table>

      {/* Render the edit modal with `editing` and the reset confirmation with `resetting` here */}
      {
        editing &&
        <MyModal
          isOpen={true}
          onClose={() => {}}
          onXClose={() => setEditing(null)}
          title={`Set Markup for ${editing.scopeType}-${editing.scopeId ?? "all"}`}
        >
          <SetMarkupForm 
            key={`${editing.scopeType}-${editing.scopeId ?? "all"}`}
            row={editing}
            onSuccess={() => setEditing(null)}
          />
        </MyModal>
      }
    </div>
  );
};

export default MarkupPage;