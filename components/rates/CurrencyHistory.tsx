"use client"

import { useGetCurrencyHistory, useGetPairHistory } from "@/api/rates"
import { fmtDateTime } from "@/lib/funcs"
import { RateTarget } from "@/types/types"
import { RiAlarmWarningLine, RiLoader5Line } from "react-icons/ri"
import { TbBoxOff } from "react-icons/tb"

type Props = {
  target: RateTarget
}

type Entry = { rate: string | number; date: string; note?: string | null };

const CurrencyHistory = ({ target }: Props) => {
  // Both hooks are always called (rules of hooks); only the one for this target is enabled.
  const currency = useGetCurrencyHistory(target.kind === "currency" ? target.id : 0);
  const pair = useGetPairHistory(target.kind === "pair" ? target.pair : null);
  const { isPending, error } = target.kind === "currency" ? currency : pair;

  const entries: Entry[] | undefined =
    target.kind === "currency"
      ? currency.data?.map((e) => ({ rate: e.rate, date: e.effectiveAt ?? e.createdAt }))
      : pair.data?.map((e) => ({ rate: e.rate, date: e.effectiveAt, note: e.note }));

  return (
    <>
      {isPending && (
        <div className="h-full w-full flex justify-center items-center">
          <RiLoader5Line size={40} className="text-(--primary) animate-spin" />
        </div>
      )}

      {error && (
        <div className="h-full w-full flex flex-col gap-2 justify-center items-center">
          <RiAlarmWarningLine size={40} className="text-red-500" />
          <div className="text-center">
            <h2>Error</h2>
            <p className="text">Something went wrong</p>
          </div>
        </div>
      )}

      {entries?.length == 0 ? (
        <div className="h-full w-full flex flex-col gap-2 justify-center items-center">
          <TbBoxOff size={48} className="text-(--primary)" />
          <div className="text-center">
            <h2 className="text-xl font-semibold">No History</h2>
            <p className="text-(--muted)">
              {target.kind === "pair" ? "This rate has not been set yet" : "This currency's rate has not been edited yet"}
            </p>
          </div>
        </div>
      ) : (
        <ul className="border-l border-(--muted) py-2 pl-4">
          {entries?.map((entry, index) => (
            <li
              className="p-4 bg-(--elevated) rounded-xl border border-(--table-border) mb-4 last:mb-0 relative"
              key={index}
            >
              <div className="absolute w-4 h-4 rounded-full bg-(--elevated) -left-6.25 top-[40%] border border-(--table-border)"></div>
              <p className="mb-2">
                <strong>Updated rate</strong>:- {target.kind === "pair" ? `1 CNY = ₦${entry.rate}` : entry.rate}
              </p>
              <p className="">
                <strong>Date updated</strong>:- {fmtDateTime(entry.date)}
              </p>
              {entry.note && (
                <p className="mt-2">
                  <strong>Note</strong>:- {entry.note}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default CurrencyHistory
