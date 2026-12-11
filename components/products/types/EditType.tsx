"use client"

import { useGetProductType, useUpdateType } from "@/api/product"
import { Button, Input } from "@/components/ui"
import { useToast } from "@/components/ui/toast/ToastContext"
import { AxiosError } from "axios"
import { FormEvent, useState } from "react"
import { RiLoader5Fill } from "react-icons/ri"

type Props = {
  typeId: number
  onSuccess?: () => void
}

const EditType = ({ typeId, onSuccess }: Props) => {
  const { data, isPending: isTypeLoading, isError } = useGetProductType(typeId);
  const { mutateAsync: updateType, isPending: isUpdating } = useUpdateType(typeId);
  const { toast } = useToast();

  // null means the user hasn't typed yet, so the field shows the fetched value
  const [editedName, setEditedName] = useState<string | null>(null);

  const type = data;
  const name = editedName ?? type?.name ?? '';
  const isUnchanged = name.trim() === (type?.name ?? '');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const trimmed = name.trim();

    if (trimmed === '') {
      toast({
        variant: "warning",
        title: "Warning",
        description: "Fill in the name field",
        duration: 2000
      });
      return;
    }

    if (isUnchanged) {
      toast({
        variant: "warning",
        title: "No changes",
        description: "Change the name before saving",
        duration: 2000
      });
      return;
    }

    try {
      const res = await updateType({ name: trimmed });

      if (res.status === 200 || res.status === 201) {
        toast({
          variant: "success",
          title: "Success",
          description: "Type updated",
          duration: 2000
        });

        setEditedName(null);
        onSuccess?.();
      } else {
        toast({
          variant: "danger",
          title: "Error",
          description: "Something went wrong",
          duration: 2000
        });
      }
    } catch (error: unknown) {
      const err = error as AxiosError<{ message: string }>;

      toast({
        variant: "danger",
        title: "Error",
        description:
          err.response?.data?.message || err.message || "Something went wrong",
        duration: 3000,
      });
    }
  };

  if (isTypeLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <RiLoader5Fill className="animate-spin text-3xl text-(--primary)" />
      </div>
    )
  }

  if (isError || !type) {
    return (
      <p className="py-10 text-center text-sm text-(--muted)">
        Could not load this type.
      </p>
    )
  }

  return (
    <div className="pb-8">
      <form onSubmit={handleSubmit}>
        <Input
          input_type="text"
          element="input"
          placeholder="Enter type name"
          tag="Type Name"
          name="name"
          value={name}
          handler={(e: React.ChangeEvent<HTMLInputElement>) => setEditedName(e.target.value)}
        />

        <Button
          primary
          isFullWidth
          className="rounded-xl!"
          disabled={isUpdating || isUnchanged}
        >
          {isUpdating ? 'Saving...' : 'Save Changes'}
        </Button>
      </form>
    </div>
  )
}

export default EditType