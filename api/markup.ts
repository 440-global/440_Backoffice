import { useAdminMutation } from "@/hooks/use-admin-mutation";
import http from "@/lib/http";
import {
  ConvertItem,
  ConvertResult,
  MarkupHistoryParams,
  MarkupHistoryResponse,
  MarkupPayload,
  MarkupRateParams,
  MarkupRates,
  PricingMarkupResponse,
} from "@/types/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "./keys";

export const useGetMarkups = () => {
  return useQuery<PricingMarkupResponse>({
    queryKey: ["markups"],
    queryFn: async () => {
      const res = await http.get("/admin/pricing/markups");
      return res.data;
    },
  });
};

export const useGetMarkupHistory = (params: Partial<MarkupHistoryParams>) => {
  return useQuery<MarkupHistoryResponse>({
    queryKey: ["markup-history", params],
    queryFn: async () => {
      const res = await http.get("/admin/pricing/markups/history", { params });
      return res.data;
    },
  });
};

export const useSetGlobalMarkup = () =>
  useAdminMutation<unknown, { body: MarkupPayload }>({
    mutationFn: async ({ body }) =>
      await http.put(`/admin/pricing/markups/global`, body),
    invalidate: [qk.markups.all, qk.markups.history],
    successMessage: "Global markup updated",
    silentError: false,
  });

export const useSetCategoryMarkup = () =>
  useAdminMutation<unknown, { body: MarkupPayload; categoryId: number }>({
    mutationFn: async ({ body, categoryId }) =>
      await http.put(`/admin/pricing/markups/category/${categoryId}`, body),
    invalidate: [qk.markups.all, qk.markups.history],
    successMessage: "Category markup updated",
    silentError: false,
  });

export const useSetSubCategoryMarkup = () =>
  useAdminMutation<unknown, { body: MarkupPayload; subCategoryId: number }>({
    mutationFn: async ({ body, subCategoryId }) =>
      await http.put(
        `/admin/pricing/markups/subcategory/${subCategoryId}`,
        body,
      ),
    invalidate: [qk.markups.all, qk.markups.history],
    successMessage: "Sub-category markup updated",
    silentError: false,
  });

export const useResetMarkup = () =>
  useAdminMutation<
    unknown,
    { scopeType: "CATEGORY" | "SUBCATEGORY"; scopeId: number; force?: boolean }
  >({
    mutationFn: async ({ scopeType, scopeId, force }) =>
      await http.delete(
        `/admin/pricing/markups/${scopeType.toLowerCase()}/${scopeId}`,
        {
          params: force ? { confirm: true } : undefined,
        },
      ),
    invalidate: [qk.markups.all, qk.markups.history],
    successMessage: "Markup reset",
    silentError: true,
  });

export const useGetMarkupRates = (
  params: MarkupRateParams,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: ["markup-rates", params],
    queryFn: async (): Promise<MarkupRates> => {
      const res = await http.get("/admin/pricing/markups/rates", { params });
      return res.data.data;
    },
    enabled: (options?.enabled ?? true) && params.subCategoryId > 0,
  });

export const useConvertToMarkup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      items: ConvertItem[];
      dryRun: boolean;
    }): Promise<ConvertResult> => {
      const res = await http.post("/admin/products/pricing/convert", body);
      return res.data.data;
    },
    onSuccess: (_data, body) => {
      // A dry run changes nothing, so there is nothing to refetch.
      if (!body.dryRun)
        queryClient.invalidateQueries({ queryKey: ["products", "bales"] });
    },
  });
};

export const useSwitchToManual = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      productIds: number[],
    ): Promise<{ updated: number[]; skipped: number[] }> => {
      const res = await http.post("/admin/products/pricing/manual", {
        productIds,
      });
      return res.data.data ?? res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products", "bales"] }),
  });
};
