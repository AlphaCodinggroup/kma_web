import { describe, expect, it, vi, beforeEach } from "vitest";

const { getMock, postMock, putMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  putMock: vi.fn(),
}));

vi.mock("@shared/api/http.client", () => ({
  httpClient: { get: getMock, post: postMock, put: putMock },
}));

import { CatalogAbmHttpRepo } from "../catalog-abm.repo.impl";

describe("CatalogAbmHttpRepo", () => {
  const repo = new CatalogAbmHttpRepo();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists, gets, creates, updates, archives, restores, and fetches usage for mitigations", async () => {
    const rawMitigation = {
      id: "m-1",
      code: "D-M01",
      statement: "Adjust door closer",
      unit_cost: 150,
      unit: "ea.",
      status: "active",
      revision: 1,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    };

    getMock.mockResolvedValueOnce({ data: { items: [rawMitigation], total: 1 } });
    const list = await repo.listMitigations({ status: "active", q: "door" });
    expect(list.items[0]?.unitCost).toBe(150);
    expect(getMock).toHaveBeenCalledWith("/api/catalog/mitigations", {
      params: { status: "active", q: "door" },
    });

    getMock.mockResolvedValueOnce({ data: { ...rawMitigation, usage_count: 2 } });
    const single = await repo.getMitigation("m-1");
    expect(single.usageCount).toBe(2);

    postMock.mockResolvedValueOnce({ data: rawMitigation });
    await repo.createMitigation({ code: " D-M01 ", statement: " Adjust ", unitCost: null, unit: " ea. " });
    expect(postMock).toHaveBeenCalledWith("/api/catalog/mitigations", {
      code: "D-M01",
      statement: "Adjust",
      unit_cost: null,
      unit: "ea.",
    });

    putMock.mockResolvedValueOnce({ data: { ...rawMitigation, revision: 2 } });
    const updated = await repo.updateMitigation("m-1", {
      code: "D-M01",
      statement: "Adjust",
      unitCost: 0,
      unit: "ea.",
      expectedRevision: 1,
    });
    expect(updated.revision).toBe(2);

    postMock.mockResolvedValueOnce({ data: { ...rawMitigation, status: "archived", revision: 3 } });
    expect((await repo.archiveMitigation("m-1", 2)).status).toBe("archived");

    postMock.mockResolvedValueOnce({ data: { ...rawMitigation, status: "active", revision: 4 } });
    expect((await repo.restoreMitigation("m-1", 3)).status).toBe("active");

    getMock.mockResolvedValueOnce({
      data: {
        mitigation_id: "m-1",
        items: [{ id: "b-1", code: "D-B01", flow_code: "DOORS", statement: "Heavy door", status: "active" }],
        total: 1,
      },
    });
    const usage = await repo.getMitigationUsage("m-1");
    expect(usage.items[0]?.code).toBe("D-B01");
  });

  it("lists, gets, creates, updates, archives, restores barriers and lists costs", async () => {
    const rawBarrier = {
      id: "b-1",
      code: "D-B01",
      flow_code: "DOORS",
      statement: "Heavy door",
      adas_reference: "404.2.9",
      mitigations: [
        {
          mitigation_id: "m-1",
          code: "D-M01",
          statement: "Adjust closer",
          default_cost: 150,
          default_unit: "ea.",
          cost_override: 200,
          unit_override: "",
          effective_cost: 200,
          effective_unit: "ea.",
          status: "active",
        },
      ],
      estimated_cost: 200,
      status: "active",
      revision: 1,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    };

    getMock.mockResolvedValueOnce({ data: { items: [rawBarrier], total: 1 } });
    const barriers = await repo.listBarriers({ flowCode: "DOORS", status: "active", q: "heavy" });
    expect(barriers.items[0]?.estimatedCost).toBe(200);

    getMock.mockResolvedValueOnce({ data: rawBarrier });
    expect((await repo.getBarrier("b-1")).code).toBe("D-B01");

    postMock.mockResolvedValueOnce({ data: rawBarrier });
    await repo.createBarrier({
      code: "D-B01",
      flowCode: "DOORS",
      statement: "Heavy door",
      adasReference: "404.2.9",
      mitigations: [{ mitigationId: "m-1", costOverride: 200, unitOverride: "" }],
    });

    putMock.mockResolvedValueOnce({ data: { ...rawBarrier, revision: 2 } });
    expect(
      (
        await repo.updateBarrier("b-1", {
          code: "D-B01",
          flowCode: "DOORS",
          statement: "Heavy door",
          adasReference: "404.2.9",
          mitigations: [],
          expectedRevision: 1,
        })
      ).revision
    ).toBe(2);

    postMock.mockResolvedValueOnce({ data: { ...rawBarrier, status: "archived" } });
    expect((await repo.archiveBarrier("b-1", 2)).status).toBe("archived");

    postMock.mockResolvedValueOnce({ data: { ...rawBarrier, status: "active" } });
    expect((await repo.restoreBarrier("b-1", 3)).status).toBe("active");

    getMock.mockResolvedValueOnce({
      data: {
        items: [
          {
            mitigation_id: "m-1",
            code: "D-M01",
            statement: "Adjust closer",
            unit_cost: 150,
            unit: "ea.",
            usage_count: 1,
            overrides: [
              {
                barrier_id: "b-1",
                barrier_code: "D-B01",
                flow_code: "DOORS",
                cost_override: 200,
                unit_override: "",
                effective_cost: 200,
                effective_unit: "ea.",
              },
            ],
          },
        ],
        total: 1,
      },
    });
    const costs = await repo.listCosts({ flowCode: "DOORS", q: "closer" });
    expect(costs.items[0]?.overrides[0]?.effectiveCost).toBe(200);
  });
});
