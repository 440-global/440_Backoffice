import { keepPreviousData, useQuery } from "@tanstack/react-query";
import http from "@/lib/http";
import type { AuditFilterOptions, AuditLogDetail, AuditLogParams, AuditLogs } from "@/types/types";
import { qk } from "./keys";

/** Super admins only: the server answers 403 to everyone else. */
export const useGetAuditLogs = (params: AuditLogParams) =>
  useQuery<AuditLogs>({
    queryKey: [...qk.auditLogs.all, params],
    queryFn: async () => (await http.get("/admin/audit-logs", { params })).data,
    placeholderData: keepPreviousData,
  });

export const useGetAuditLogFilters = () =>
  useQuery<AuditFilterOptions>({
    queryKey: qk.auditLogs.filters,
    queryFn: async () => (await http.get("/admin/audit-logs/filters")).data.data,
  });

export const useGetAuditLog = (id: number) =>
  useQuery<AuditLogDetail>({
    queryKey: qk.auditLogs.detail(id),
    queryFn: async () => (await http.get(`/admin/audit-logs/${id}`)).data.data,
  });
