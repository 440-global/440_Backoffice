"use client";
import React, { useMemo, useState } from "react";
import { RiAddFill } from "react-icons/ri";
import { ActionDropdown, Badge, Button } from "@/components/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TablePagination,
  TableRow,
} from "@/components/ui/table/TableWrapper";
import { useGetPairRates, useGetRates } from "@/api/rates";
import { PairRate, RateTarget, SingleRate } from "@/types/types";
import { TbBoxOff } from "react-icons/tb";
import MyModal from "@/components/dashboard/Modal";
import CurrencyHistory from "@/components/rates/CurrencyHistory";
import EditRate from "@/components/rates/EditRate";

type Props = {};

/** One table row: a catalog currency or a direct currency pair (e.g. the CNY-NGN wallet rate). */
type RateRow = {
  key: string;
  id: string;
  name: string;
  shortName: string;
  symbol: string;
  rateLabel: string;
  rate: number | null;
  target: RateTarget;
};

const PAIR_LABELS: Record<string, { name: string; symbol: string }> = {
  "CNY-NGN": { name: "Wallet conversion (CNY → NGN)", symbol: "¥ → ₦" },
};

function pairRow(p: PairRate): RateRow {
  const label = PAIR_LABELS[p.pair] ?? { name: `${p.base} → ${p.quote}`, symbol: "" };
  return {
    key: `pair:${p.pair}`,
    id: "—",
    name: label.name,
    shortName: p.pair,
    symbol: label.symbol,
    rateLabel: p.rate == null ? "Not set" : `1 ${p.base} = ${p.quote === "NGN" ? "₦" : `${p.quote} `}${p.rate}`,
    rate: p.rate,
    target: { kind: "pair", pair: p.pair },
  };
}

function currencyRow(c: SingleRate): RateRow {
  return {
    key: `currency:${c.id}`,
    id: String(c.id),
    name: c.Name,
    shortName: c.Short_Name,
    symbol: c.Symbol,
    rateLabel: String(c.Rate),
    rate: Number(c.Rate),
    target: { kind: "currency", id: c.id },
  };
}

const Rates = (props: Props) => {
  const { data: rates, isPending } = useGetRates();
  const { data: pairs, isPending: pairsPending } = useGetPairRates();

  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [modalType, setModalType] = useState<"view" | "edit" | "add" | null>(
    null,
  );
  const [selected, setSelected] = useState<RateRow | null>(null);
  const [query, setQuery] = useState("");

  const filteredData: RateRow[] = useMemo(() => {
    // Pairs first (they price the wallet conversion), then currencies, newest first.
    const currencies = [...(rates ?? [])].sort((a, b) => b.id - a.id).map(currencyRow);
    const all = [...(pairs ?? []).map(pairRow), ...currencies];

    if (!query) return all;
    const q = query.toLowerCase();
    return all.filter((row) =>
      [row.id, row.name, row.shortName, row.symbol, row.rateLabel].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  }, [query, rates, pairs]);

  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = Math.min(startIndex + rowsPerPage, filteredData.length);

  const paginatedData = filteredData.slice(startIndex, endIndex);

  const totalPages = Math.ceil(filteredData.length / rowsPerPage);

  const handleFilter = (value: string) => {
    setQuery(value);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (size: number) => {
    setRowsPerPage(size);
    setCurrentPage(1);
  };

  const close = () => {
    setSelected(null);
    setModalType(null);
  };

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-2xl font-bold">Exchange rates</h3>
        <Button
          primary
          className="flex items-center gap-1"
          onClick={() => setModalType("add")}
          // disabled={!supplierId}
        >
          <RiAddFill className="font-bold" />
          Add Currency
        </Button>
      </div>

      <Table
        aria-label="Rates Table"
        filterable
        onFilter={handleFilter}
        pageSize={rowsPerPage}
        onPageSizeChange={handlePageSizeChange}
        title="All Currencies"
      >
        <TableHeader>
          <TableRow>
            <TableColumn>ID</TableColumn>
            <TableColumn>Name</TableColumn>
            <TableColumn>Short Name</TableColumn>
            <TableColumn>Symbol</TableColumn>
            <TableColumn>Rate</TableColumn>
            <TableColumn>Actions</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody
          isLoading={isPending || pairsPending}
          emptyContent={
            <div className="min-h-75 flex justify-center items-center flex-col gap-4 text-center">
              <TbBoxOff size={48} className="text-(--primary)" />
              <div className="w-3/4">
                <h2 className="text-xl font-bold">No currencies</h2>
                <p>No currencies returned from the server</p>
              </div>
            </div>
          }
        >
          {paginatedData.map((row) => (
            <TableRow className="bg-(--card)" key={row.key}>
              <TableCell>{row.id}</TableCell>
              <TableCell>
                <span className="flex items-center gap-2">
                  {row.name}
                  {row.target.kind === "pair" && <Badge variant="primary">Wallet</Badge>}
                </span>
              </TableCell>
              <TableCell>{row.shortName}</TableCell>
              <TableCell>{row.symbol}</TableCell>
              <TableCell>
                {row.target.kind === "pair" && row.rate == null ? (
                  <Badge variant="warning">Not set</Badge>
                ) : (
                  row.rateLabel
                )}
              </TableCell>
              <TableCell>
                <ActionDropdown
                  actions={[
                    {
                      label: "View History",
                      onClick: () => {
                        setSelected(row);
                        setModalType("view");
                      },
                    },
                    {
                      label: row.target.kind === "pair" && row.rate == null ? "Set rate" : "Update rate",
                      onClick: () => {
                        setSelected(row);
                        setModalType("edit");
                      },
                    },
                  ]}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TablePagination
        page={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        startIndex={startIndex + 1}
        endIndex={endIndex}
        totalItems={filteredData.length}
        itemLabel="rates"
      />

      {selected && modalType == "view" && (
        <MyModal
          isOpen={true}
          onClose={close}
          title={selected.target.kind === "pair" ? `${selected.name}: history` : "View Exchange History"}
        >
          <CurrencyHistory target={selected.target} />
        </MyModal>
      )}

      {selected && modalType == "edit" && (
        <MyModal
          isOpen={true}
          onClose={close}
          title={selected.target.kind === "pair" ? `Set ${selected.name} rate` : "Update Rate"}
        >
          <EditRate
            target={selected.target}
            currentRate={selected.rate}
            onSuccess={close}
          />
        </MyModal>
      )}
    </>
  );
};

export default Rates;
