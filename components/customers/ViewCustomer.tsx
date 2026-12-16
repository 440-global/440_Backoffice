"use client";

import { useGetCustomer } from "@/api/customers";
import { fmtDate } from "@/lib/format";
import { RiLoader5Fill } from "react-icons/ri";

type Props = {
  customerId: number;
};

const DetailRow = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div className="flex items-start justify-between gap-4 py-3 border-b border-(--table-border) last:border-b-0">
    <span className="text-sm text-(--muted) shrink-0">{label}</span>
    <span className="text-sm font-medium text-right break-all">{children}</span>
  </div>
);

const ViewCustomer = ({ customerId }: Props) => {
  const { data: customer, isPending, isError } = useGetCustomer(customerId);

  if (isPending) {
    return (
      <div className="flex items-center justify-center py-10">
        <RiLoader5Fill className="animate-spin text-3xl text-(--primary)" />
      </div>
    );
  }

  if (isError || !customer) {
    return (
      <p className="py-10 text-center text-sm text-(--muted)">
        Could not load this customer.
      </p>
    );
  }

  const notSet = <span className="text-(--muted)">Not set</span>;

  return (
    <div className="pb-8 space-y-6">
      {/* Wallet */}
      <div className="rounded-xl bg-(--table-border) p-4">
        <p className="text-sm text-(--muted)">RMB Wallet Balance</p>
        <p className="text-2xl font-bold mt-1">
          {customer.rmbWallet?.balance ?? "0.00"}{" "}
          <span className="text-base font-medium">
            {customer.rmbWallet?.currency ?? "CNY"}
          </span>
        </p>
      </div>

      {/* Details */}
      <div>
        <DetailRow label="Name">{customer.name}</DetailRow>
        <DetailRow label="Shop Name">{customer.shopName || notSet}</DetailRow>
        <DetailRow label="Email">{customer.email || notSet}</DetailRow>
        <DetailRow label="Phone">{customer.phone || notSet}</DetailRow>
        <DetailRow label="Account Source">{customer.accountSource}</DetailRow>
        <DetailRow label="Must Change Password">
          {customer.mustChangePassword ? "Yes" : "No"}
        </DetailRow>
        <DetailRow label="Temp Password Expires">
          {fmtDate(customer.tempPasswordExpiresAt) ?? notSet}
        </DetailRow>
        <DetailRow label="Welcome Sent">
          {fmtDate(customer.welcomeSentAt) ?? notSet}
        </DetailRow>
      </div>
    </div>
  );
};

export default ViewCustomer;