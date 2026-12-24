import { useAdminMutation } from "@/hooks/use-admin-mutation";
import http from "@/lib/http";
import { GlobalMarkupForm, MarkupHistoryParams, MarkupHistoryResponse, MarkupPayload, PricingMarkupResponse } from "@/types/types";
import { useQuery } from "@tanstack/react-query";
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
  useAdminMutation<unknown, { body: MarkupPayload  }>({
    mutationFn: async ({ body }) =>
      await http.put(`/admin/pricing/markups/global`, body),
    invalidate: [qk.markups.all],
    successMessage: "Global markup updated",
    silentError: false,
  });

export const useSetCategoryMarkup = () =>
  useAdminMutation<unknown, { body: MarkupPayload ; categoryId: number }>({
    mutationFn: async ({ body, categoryId }) =>
      await http.put(`/admin/pricing/markups/category/${categoryId}`, body),
    invalidate: [qk.markups.all],
    successMessage: "Category markup updated",
    silentError: false,
  });

export const useSetSubCategoryMarkup = () =>
  useAdminMutation<unknown, { body: MarkupPayload ; subCategoryId: number }>({
    mutationFn: async ({ body, subCategoryId }) =>
      await http.put(
        `/admin/pricing/markups/subcategory/${subCategoryId}`,
        body,
      ),
    invalidate: [qk.markups.all],
    successMessage: "Sub-category markup updated",
    silentError: false,
  });

  export const useResetMarkup = () =>
    useAdminMutation<unknown, { scopeType: "CATEGORY" | "SUBCATEGORY"; scopeId: number; force?: boolean }>({
      mutationFn: async ({ scopeType, scopeId, force }) =>
        await http.delete(`/admin/pricing/markups/${scopeType.toLowerCase()}/${scopeId}`, {
          params: force ? { confirm: true } : undefined,
        }),
      invalidate: [qk.markups.all],
      successMessage: "Markup reset",
      silentError: true,
    });
