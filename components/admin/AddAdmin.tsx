"use client";

import { useNestedForm } from "@/hooks/use-nested-form";
import { AddAdminPayload } from "@/types/types";
import React, { FormEvent } from "react";
import { Button, Input } from "../ui";
import { useAddAdmin, useGetRoles } from "@/api/admin";
import { getApiError, issuesByField } from "@/lib/api-error";
import { useToast } from "../ui/toast/ToastContext";

type Props = {
  onSuccess: () => void;
};

const defaultValues: AddAdminPayload = {
  email: "",
  name: "",
  phoneNumber: "",
  roleId: 0,
  role: "",
};

const AddAdmin = ({ onSuccess }: Props) => {
  const { formValues, setFormValues, handleChange } =
    useNestedForm<AddAdminPayload>(defaultValues);
  const { mutateAsync: createAdmin, isPending, error } = useAddAdmin();
  const {
    data: roles,
    isLoading: roleLoading,
    error: roleError,
  } = useGetRoles();

  const { toast } = useToast();

  // errors
  const parsed = error ? getApiError(error) : null;
  const fieldErrors = parsed ? issuesByField(parsed) : {};

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const body: AddAdminPayload = {
      email: formValues.email.trim(),
      name: formValues.name.trim(),
      phoneNumber: formValues.phoneNumber.trim(),
      roleId: Number(formValues.roleId),
      role: roles?.find((r) => r.id === Number(formValues.roleId))?.key ?? "",
    };

    // The error toast and the field errors already say what went wrong
    const result = await createAdmin({ body }).catch(() => null);
    if (!result) return;

    toast(
      result.inviteSent
        ? {
            title: "Admin added",
            description: `A link to set their password was emailed to ${body.email}. It lasts 24 hours.`,
            variant: "success",
          }
        : {
            title: "Admin added, but the email was not sent",
            description: "Use “Send Password Reset” in the admins list to send them a link.",
            variant: "warning",
          },
    );
    onSuccess();
  };

  const handleRoleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const roleId = Number(e.target.value);
    const selectedRole = roles?.find((r) => r.id === roleId);

    setFormValues((prev) => ({
      ...prev,
      roleId,
      role: selectedRole?.key ?? "",
    }));
  };

  return (
    <form onSubmit={handleSubmit}>
      <Input
        element="input"
        name="name"
        value={formValues.name}
        handler={handleChange}
        placeholder="Enter admin name"
        tag="Name"
        required
        error={fieldErrors.name}
      />
      <Input
        element="input"
        input_type="email"
        name="email"
        value={formValues.email}
        handler={handleChange}
        placeholder="name@get440.com"
        tag="Email address"
        helperText="Use a get440.com address. They will be emailed a link to set their own password."
        required
        error={fieldErrors.email}
      />
      <Input
        element="input"
        input_type="tel"
        name="phoneNumber"
        value={formValues.phoneNumber}
        handler={handleChange}
        placeholder="Enter admin phone number"
        tag="Phone Number"
        required
        error={fieldErrors.phoneNumber}
      />
      <Input
        element="select"
        name="roleId"
        value={formValues.roleId || ""}
        handler={handleRoleChange}
        placeholder="Select role"
        tag="Role"
        selectOptions={(roles ?? []).map((val) => ({
          label: val.name,
          value: String(val.id),
        }))}
        required
        error={fieldErrors.roleId}
      />
      <Button
        primary
        disabled={isPending}
        isFullWidth
        type="submit"
      >
        {isPending ? "Creating Admin..." : "Create Admin"}
      </Button>
    </form>
  );
};

export default AddAdmin;
