import React from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";

const repoMock = vi.hoisted(() => ({
  listMitigations: vi.fn(),
  getMitigationUsage: vi.fn(),
  listBarriers: vi.fn(),
  listCosts: vi.fn(),
  createMitigation: vi.fn(),
  updateMitigation: vi.fn(),
  archiveMitigation: vi.fn(),
  restoreMitigation: vi.fn(),
  createBarrier: vi.fn(),
  updateBarrier: vi.fn(),
  archiveBarrier: vi.fn(),
  restoreBarrier: vi.fn(),
}));

vi.mock("@features/catalog/api/catalog-abm.repo.impl", () => ({
  catalogAbmRepo: repoMock,
}));
vi.mock("@shared/config/env", () => ({
  PublicEnv: { queryStaleTimeMs: 30_000 },
}));

import {
  catalogAbmKeys,
  useArchiveBarrier,
  useArchiveMitigation,
  useBarriersQuery,
  useCatalogCostsQuery,
  useCreateBarrier,
  useCreateMitigation,
  useMitigationsQuery,
  useMitigationUsageQuery,
  useRestoreBarrier,
  useRestoreMitigation,
  useUpdateBarrier,
  useUpdateMitigation,
} from "../useCatalogAbm";

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidateSpy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { wrapper, invalidateSpy };
}

describe("useCatalogAbm hooks", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queries mitigations, usage, barriers, and costs", async () => {
    repoMock.listMitigations.mockResolvedValueOnce({ items: [], total: 0 });
    repoMock.getMitigationUsage.mockResolvedValueOnce({ mitigationId: "m-1", items: [], total: 0 });
    repoMock.listBarriers.mockResolvedValueOnce({ items: [], total: 0 });
    repoMock.listCosts.mockResolvedValueOnce({ items: [], total: 0 });
    const { wrapper } = makeWrapper();

    const m = renderHook(() => useMitigationsQuery({ status: "active" }), { wrapper });
    const u = renderHook(() => useMitigationUsageQuery("m-1"), { wrapper });
    const b = renderHook(() => useBarriersQuery({ flowCode: "DOORS" }), { wrapper });
    const c = renderHook(() => useCatalogCostsQuery({ flowCode: "DOORS" }), { wrapper });

    await waitFor(() => expect(m.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(u.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(b.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(c.result.current.isSuccess).toBe(true));
  });

  it("invalidates catalog-abm cache across all mutations", async () => {
    repoMock.createMitigation.mockResolvedValueOnce({ id: "m-1" });
    repoMock.updateMitigation.mockResolvedValueOnce({ id: "m-1" });
    repoMock.archiveMitigation.mockResolvedValueOnce({ id: "m-1" });
    repoMock.restoreMitigation.mockResolvedValueOnce({ id: "m-1" });
    repoMock.createBarrier.mockResolvedValueOnce({ id: "b-1" });
    repoMock.updateBarrier.mockResolvedValueOnce({ id: "b-1" });
    repoMock.archiveBarrier.mockResolvedValueOnce({ id: "b-1" });
    repoMock.restoreBarrier.mockResolvedValueOnce({ id: "b-1" });
    const { wrapper, invalidateSpy } = makeWrapper();

    const h1 = renderHook(() => useCreateMitigation(), { wrapper });
    const h2 = renderHook(() => useUpdateMitigation(), { wrapper });
    const h3 = renderHook(() => useArchiveMitigation(), { wrapper });
    const h4 = renderHook(() => useRestoreMitigation(), { wrapper });
    const h5 = renderHook(() => useCreateBarrier(), { wrapper });
    const h6 = renderHook(() => useUpdateBarrier(), { wrapper });
    const h7 = renderHook(() => useArchiveBarrier(), { wrapper });
    const h8 = renderHook(() => useRestoreBarrier(), { wrapper });

    await act(async () => {
      await h1.result.current.mutateAsync({ code: "M1", statement: "S", unitCost: 10, unit: "ea." });
      await h2.result.current.mutateAsync({ id: "m-1", input: { code: "M1", statement: "S", unitCost: 20, unit: "ea.", expectedRevision: 1 } });
      await h3.result.current.mutateAsync({ id: "m-1", expectedRevision: 2 });
      await h4.result.current.mutateAsync({ id: "m-1", expectedRevision: 3 });
      await h5.result.current.mutateAsync({ code: "B1", flowCode: "DOORS", statement: "S", adasReference: "", mitigations: [] });
      await h6.result.current.mutateAsync({ id: "b-1", input: { code: "B1", flowCode: "DOORS", statement: "S", adasReference: "", mitigations: [], expectedRevision: 1 } });
      await h7.result.current.mutateAsync({ id: "b-1", expectedRevision: 2 });
      await h8.result.current.mutateAsync({ id: "b-1", expectedRevision: 3 });
    });

    expect(invalidateSpy).toHaveBeenCalledTimes(8);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: catalogAbmKeys.all });
  });
});
