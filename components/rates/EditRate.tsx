"use client"

import { useUpdateCurrency, useUpdatePairRate } from "@/api/rates"
import { FormEvent, useState } from "react"
import { Button, Input } from "../ui"
import { useToast } from "../ui/toast/ToastContext"
import { useConfirm } from "../ui/confirm"
import { useQueryClient } from "@tanstack/react-query"
import { AxiosError } from "axios"
import { RateTarget } from "@/types/types"

type Props = {
  target: RateTarget;
  /** Pre-fills the field. */
  currentRate?: number | null;
  onSuccess: () => void;
};

type ApiError = AxiosError<{
  message: string;
  code?: string;
  details?: { current?: number; proposed?: number; changePct?: number };
}>;

const EditRate = ({ target, currentRate, onSuccess }: Props) => {
  const [rate, setRate] = useState<string | number>(currentRate ?? 1);
  const [note, setNote] = useState("");
  const isPair = target.kind === "pair";

  // Both hooks are always called (rules of hooks); only the one for this target is used.
  const currency = useUpdateCurrency(target.kind === "currency" ? target.id : 0);
  const pairRate = useUpdatePairRate(target.kind === "pair" ? target.pair : null);
  const isPending = currency.isPending || pairRate.isPending;

  const { toast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();

  const save = async (confirmLargeChange = false) => {
    if (target.kind === "currency") {
      return currency.mutateAsync({ rate: Number(rate) });
    }
    return pairRate.mutateAsync({
      rate: Number(rate),
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(confirmLargeChange ? { confirmLargeChange: true } : {}),
    });
  };

  const showError = (error: unknown) => {
    const err = error as ApiError;
    toast({
      variant: "danger",
      title: "Error",
      description: err.response?.data?.message || err.message || "Something went wrong",
      duration: 3000,
    });
  };

  const done = () => {
    toast({ variant: "success", title: "Success", description: "Rate updated", duration: 2000 });
    queryClient.invalidateQueries({ queryKey: ["rates"] });
    onSuccess();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!(Number(rate) > 0)) {
      toast({ variant: "danger", title: "Error", description: "Enter a rate greater than 0", duration: 3000 });
      return;
    }

    try {
      const res = await save();
      if (res.status == 200 || res.status == 201) done();
    } catch (error: unknown) {
      const err = error as ApiError;
      const data = err.response?.data;

      // A pair rate that moves more than 10% must be confirmed (it is usually a typo).
      if (err.response?.status === 409 && data?.code === "LARGE_RATE_CHANGE") {
        const d = data.details ?? {};
        const ok = await confirm({
          title: "Large rate change",
          message: `This changes the rate by ${d.changePct}% (from ${d.current} to ${d.proposed}). Save anyway?`,
        });
        if (!ok) return;
        try {
          const res = await save(true);
          if (res.status == 200 || res.status == 201) done();
        } catch (retryError: unknown) {
          showError(retryError);
        }
        return;
      }

      showError(error);
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit}>
        {isPair && (
          <p className="text-sm text-(--muted) mb-3">
            How many naira 1 CNY costs, with the markup included. Customers convert at this rate as soon as you save.
          </p>
        )}
        <Input
          element="input"
          name="rate"
          value={rate}
          handler={(e) => setRate(e.target.value)}
          tag={isPair ? "1 CNY = ₦" : "Rate"}
          placeholder={isPair ? "e.g. 222.84" : "Enter rate"}
          required
        />
        {isPair && (
          <Input
            element="input"
            name="note"
            value={note}
            handler={(e) => setNote(e.target.value)}
            tag="Note (optional)"
            placeholder="Why the rate changed"
          />
        )}
        <Button
          primary
          disabled={isPending}
        >
          Update Rate
        </Button>
      </form>
    </div>
  )
}

export default EditRate
