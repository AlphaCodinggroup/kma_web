import React from "react";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";

const postMock = vi.hoisted(() => vi.fn());
vi.mock("@shared/api/http.client", () => ({
  httpClient: { post: postMock },
}));

import { useRefreshAuditCatalogMutation } from "../useRefreshAuditCatalogMutation";

describe("useRefreshAuditCatalogMutation", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls refresh-catalog endpoint and invalidates review detail cache", async () => {
    postMock.mockResolvedValueOnce({
      data: {
        audit_id: "audit-1",
        status: "draft_report_in_review",
        findings_revision: 4,
        updated_findings: 2,
        total_findings: 3,
        total_cost: 1200,
      },
    });
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useRefreshAuditCatalogMutation("audit-1"), { wrapper });
    let res: unknown;
    await act(async () => {
      res = await result.current.mutateAsync();
    });

    expect(postMock).toHaveBeenCalledWith("/api/audits-review/audit-1/refresh-catalog");
    expect(res).toEqual({
      auditId: "audit-1",
      status: "draft_report_in_review",
      findingsRevision: 4,
      updatedFindings: 2,
      totalFindings: 3,
      totalCost: 1200,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["audits", "review", "detail", "audit-1"],
    });
  });
});
