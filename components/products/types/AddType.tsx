"use client"

import { useCreateType } from "@/api/product"
import { Button, Input } from "@/components/ui"
import { useToast } from "@/components/ui/toast/ToastContext"
import { Type } from "@/types/types"
import { AxiosError } from "axios"
import { FormEvent, useState } from "react"

type Props = {
  subCategoryId: number
  onSuccess?: () => void
}

const AddType = ({ subCategoryId, onSuccess }: Props) => {
  const [name, setName] = useState('');
  const [types, setTypes] = useState<Type[]>([]);
  const { toast } = useToast();

  const { mutateAsync: addType, isPending: isTypePending } = useCreateType();

  // Stage the current name into the types array
  const handleAddToList = (e: FormEvent) => {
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

    const isDuplicate = types.some(
      (t) => t.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (isDuplicate) {
      toast({
        variant: "warning",
        title: "Duplicate type",
        description: `"${trimmed}" is already in the list`,
        duration: 2000
      });
      return;
    }

    setTypes((prev) => [...prev, { name: trimmed, subCategoryId }]);
    setName('');
  };

  const handleRemove = (index: number) => {
    setTypes((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit the whole array to the endpoint
  const handleSubmitAll = async () => {
    if (types.length === 0) {
      toast({
        variant: "warning",
        title: "No types",
        description: "Add at least one type to the list first",
        duration: 2000
      });
      return;
    }

    try {
      const res = await addType(types);

      if (res.status === 200 || res.status === 201) {
        toast({
          variant: "success",
          title: "Success",
          description:
            types.length === 1 ? "Type added" : `${types.length} types added`,
          duration: 2000
        });

        setTypes([]);
        setName('');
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

  return (
    <div className="pb-20">
      <form onSubmit={handleAddToList}>
        <Input
          input_type="text"
          element="input"
          placeholder="Enter type name"
          tag="Type Name"
          name="name"
          value={name}
          handler={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
        />

        <Button primary className="rounded-xl!" disabled={isTypePending}>
          Add to Type List
        </Button>
      </form>

      {types.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-medium mb-2">
            Types to submit ({types.length})
          </h3>
          <ul className="space-y-2">
            {types.map((type, index) => (
              <li
                key={`${type.name}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-(--table-border) p-3"
              >
                <p className="min-w-0 truncate text-sm font-medium">
                  {type.name}
                </p>
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  disabled={isTypePending}
                  className="text-xs text-red-500 hover:underline shrink-0"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          <Button
            primary
            isFullWidth
            type="button"
            className="rounded-xl! mt-4"
            disabled={isTypePending}
            onClick={handleSubmitAll}
          >
            {isTypePending
              ? "Submitting..."
              : `Submit ${types.length} ${types.length === 1 ? "Type" : "Types"}`}
          </Button>
        </div>
      )}
    </div>
  )
}

export default AddType