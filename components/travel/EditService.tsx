"use client";
import { FormEvent, useState } from "react";
import { usePatchTravelService } from "@/api/travel";
import { Button, Input } from "@/components/ui";
import { useToast } from "@/components/ui/toast/ToastContext";
import type {
  CreateTravelServiceBody,
  TravelService,
  TravelServiceType,
} from "@/types/travel";
import { TRAVEL_SERVICE_TYPES } from "@/types/travel";
import { useNestedForm } from "@/hooks/use-nested-form";
import { currencies, useCurrencies } from "@/lib/currencies";

type Props = {
  service: TravelService;
  onSuccess?: () => void;
};

const EditService = ({ service, onSuccess }: Props) => {
  const { formValues, setFormValues, handleChange } = useNestedForm<Partial<CreateTravelServiceBody>>({
    name: service.name,
    description: service.description ?? "",
    type: service.type,
    price: service.price,
    currency: service.currency,
    isActive: service.isActive,
    address: service.address ?? "",
    amap: service.amap ?? "",
    appleMap: service.appleMap ?? "",
  });

  const { mutateAsync: patchService, isPending } = usePatchTravelService();
  const { toast } = useToast();
  const { options: currencyOptions } = useCurrencies();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    try {
      await patchService({
        serviceId: service.id,
        body: {
          ...formValues,
          description: formValues.description || null,
          address: formValues.address || null,
          amap: formValues.amap || null,
          appleMap: formValues.appleMap || null,
          price: Number(formValues.price)
        },
      });

      toast({
        variant: "success",
        title: "Success",
        description: "Service updated",
        duration: 2000,
      });

      onSuccess?.();
    } catch {
      toast({
        variant: "danger",
        title: "Error",
        description: "Update failed",
        duration: 2000,
      });
    }
  };

  return (
    <div className="pb-8">
      <form onSubmit={handleSubmit}>
        <Input
          input_type="text"
          element="input"
          placeholder="Enter service name"
          tag="Service Name"
          name="name"
          value={formValues.name ?? ""}
          handler={handleChange}
        />
        <Input
          element="textarea"
          placeholder="Enter service description"
          tag="Description"
          name="description"
          value={formValues.description ?? ""}
          handler={handleChange}
        />
        <Input
          element="select"
          placeholder="Select service type"
          tag="Type"
          name="type"
          value={formValues.type ?? "hotel"}
          handler={handleChange}
          selectOptions={TRAVEL_SERVICE_TYPES.map((t) => ({
            label: t,
            value: t,
          }))}
        />
        <div className="grid grid-cols-2 gap-2">
          <Input
            element="input"
            input_type="number"
            placeholder="Enter price"
            tag="Price"
            name="price"
            value={formValues.price ?? 0}
            handler={handleChange}
          />
          <Input
            element="select"
            placeholder="Enter currency"
            tag="Currency"
            name="currency"
            value={formValues.currency ?? ""}
            handler={handleChange}
            selectOptions={currencyOptions}
          />
        </div>
        <Input
          element="input"
          input_type="text"
          placeholder="Enter address"
          tag="Address"
          name="address"
          value={formValues.address ?? ""}
          handler={handleChange}
        />
        <Input
          element="input"
          input_type="text"
          placeholder="Enter Amap link"
          tag="Amap Link"
          name="amap"
          value={formValues.amap ?? ""}
          handler={handleChange}
        />
        <Input
          element="input"
          input_type="text"
          placeholder="Enter Apple Maps link"
          tag="Apple Maps Link"
          name="appleMap"
          value={formValues.appleMap ?? ""}
          handler={handleChange}
        />
        <label className="flex items-center gap-2 text-sm my-4">
          <input
            type="checkbox"
            checked={formValues.isActive !== false}
            onChange={(e) =>
              setFormValues((prev) => ({ ...prev, isActive: e.target.checked }))
            }
          />
          Active
        </label>
        <Button primary isFullWidth className="rounded-xl!" disabled={isPending}>
          {isPending ? "Saving Changes..." : "Save Changes"}
        </Button>
      </form>
    </div>
  );
};

export default EditService;