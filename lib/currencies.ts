import { useGetRates } from "@/api/rates";

export const currencies = [
  {
    label: "CNY (Chinese Yuan)",
    value: "¥"
  },
  {
    label: "NGN (Nigerian Naira)",
    value: "₦"
  },
  {
    label: "USD (US Dollars)",
    value: "$"
  },
  {
    label: "GBP (Great British Pounds)",
    value: "£"
  }
];

export const currenciesShort = [
  {
    label: "CNY (¥)",
    value: "CNY",
  },
  {
    label: "NGN (₦)",
    value: "NGN",
  },
  {
    label: "USD ($)",
    value: "USD",
  },
  {
    label: "GBP (£)",
    value: "GBP",
  },
];

const NGN = { label: "NGN (Nigerian Naira)", value: "NGN" };

export const useCurrencies = () => {
  const { data: rates, isPending, isError } = useGetRates();

  const options = [
    NGN,
    ...(rates ?? [])
      .filter((r) => r.Short_Name !== "NGN")
      .map((r) => ({
        label: `${r.Short_Name} (${r.Name})`,
        value: r.Short_Name,
      })),
  ];

  return { options, isPending, isError };
};