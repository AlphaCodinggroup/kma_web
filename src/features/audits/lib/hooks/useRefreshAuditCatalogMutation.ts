"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { RefreshAuditCatalogResult } from "@entities/catalog/model/catalog-abm";
import { httpClient } from "@shared/api/http.client";

interface RefreshCatalogDTO {
  audit_id?: string;
  status?: string;
  findings_revision?: number;
  updated_findings?: number;
  total_findings?: number;
  total_cost?: number;
}

export function useRefreshAuditCatalogMutation(auditId: string) {
  const queryClient = useQueryClient();
  return useMutation<RefreshAuditCatalogResult, Error, void>({
    mutationFn: async () => {
      const { data } = await httpClient.post<RefreshCatalogDTO>(
        `/api/audits-review/${encodeURIComponent(auditId)}/refresh-catalog`
      );
      return {
        auditId: data?.audit_id ?? auditId,
        status: data?.status ?? "",
        findingsRevision: data?.findings_revision ?? 0,
        updatedFindings: data?.updated_findings ?? 0,
        totalFindings: data?.total_findings ?? 0,
        totalCost: data?.total_cost ?? 0,
      };
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["audits", "review", "detail", auditId],
      });
    },
  });
}
