import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const repoMock = vi.hoisted(() => ({
  listMitigations: vi.fn(),
  getMitigation: vi.fn(),
  getMitigationUsage: vi.fn(),
  createMitigation: vi.fn(),
  updateMitigation: vi.fn(),
  archiveMitigation: vi.fn(),
  restoreMitigation: vi.fn(),
  listBarriers: vi.fn(),
  createBarrier: vi.fn(),
  updateBarrier: vi.fn(),
  archiveBarrier: vi.fn(),
  restoreBarrier: vi.fn(),
  listCosts: vi.fn(),
}));

vi.mock("@features/catalog/api/catalog-abm.repo.impl", () => ({
  catalogAbmRepo: repoMock,
}));
vi.mock("@features/flows/lib/useFlowsQuery", () => ({
  useFlowsQuery: () => ({
    data: {
      flows: [
        { id: "flow-1", code: "DOORS", title: "Doors", steps: [], version: 1 },
        { id: "flow-2", code: "RAMPS", title: "Ramps", steps: [], version: 1 },
      ],
      total: 2,
      limit: 50,
      offset: 0,
    },
  }),
}));
vi.mock("@shared/config/env", () => ({
  PublicEnv: { locale: "en-US", queryStaleTimeMs: 30_000 },
}));
vi.mock("../CatalogManager", () => ({
  default: () => <div data-testid="legacy-xlsx">Legacy XLSX</div>,
}));

import { CatalogWorkspace } from "../CatalogWorkspace";

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const MITIGATION = {
  id: "m-1",
  code: "D-M03",
  statement: "Adjust door closer",
  unitCost: 250,
  unit: "ea.",
  status: "active" as const,
  revision: 1,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const BARRIER = {
  id: "b-1",
  code: "D-B03",
  flowCode: "DOORS",
  statement: "Door closing force exceeds 5 lbf",
  adasReference: "2010 ADAS 404.2.9",
  mitigations: [
    {
      mitigationId: "m-1",
      code: "D-M03",
      statement: "Adjust door closer",
      defaultCost: 250,
      defaultUnit: "ea.",
      costOverride: 300,
      unitOverride: "",
      effectiveCost: 300,
      effectiveUnit: "ea.",
      status: "active",
    },
  ],
  estimatedCost: 300,
  status: "active" as const,
  revision: 2,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

describe("CatalogWorkspace (Barriers, Mitigations, Costs)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/catalog");
    repoMock.listBarriers.mockResolvedValue({ items: [BARRIER], total: 1 });
    repoMock.listMitigations.mockResolvedValue({ items: [MITIGATION], total: 1 });
    repoMock.getMitigation.mockResolvedValue(MITIGATION);
    repoMock.getMitigationUsage.mockResolvedValue({
      mitigationId: "m-1",
      items: [{ id: "b-1", code: "D-B03", flowCode: "DOORS", statement: BARRIER.statement, status: "active" }],
      total: 1,
    });
    repoMock.listCosts.mockResolvedValue({
      items: [
        {
          mitigationId: "m-1",
          code: "D-M03",
          statement: MITIGATION.statement,
          unitCost: 250,
          unit: "ea.",
          usageCount: 1,
          overrides: [
            {
              barrierId: "b-1",
              barrierCode: "D-B03",
              flowCode: "DOORS",
              costOverride: 300,
              unitOverride: "",
              effectiveCost: 300,
              effectiveUnit: "ea.",
            },
          ],
        },
      ],
      total: 1,
    });
  });

  it("renders Barriers tab by default and creates a new barrier", async () => {
    const user = userEvent.setup();
    repoMock.createBarrier.mockResolvedValueOnce(BARRIER);
    renderWithQuery(<CatalogWorkspace />);

    expect(await screen.findByText("D-B03")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "New Barrier" }));
    await user.type(screen.getByLabelText("Code"), "D-B09");
    await user.selectOptions(screen.getByLabelText("Flow code"), "DOORS");
    await user.type(screen.getByLabelText("Barrier statement"), "Narrow doorway");
    await user.click(screen.getByRole("button", { name: "Add mitigation" }));
    await user.selectOptions(screen.getByLabelText("Mitigation 1"), "m-1");
    await user.click(screen.getByRole("button", { name: "Create barrier" }));

    await waitFor(() => expect(repoMock.createBarrier).toHaveBeenCalledTimes(1));
  });

  it("switches to Mitigations tab, views usage, and creates a mitigation", async () => {
    const user = userEvent.setup();
    repoMock.createMitigation.mockResolvedValueOnce(MITIGATION);
    renderWithQuery(<CatalogWorkspace />);

    await user.click(screen.getByRole("tab", { name: "Mitigations" }));
    expect(await screen.findByText("D-M03")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /View usage for D-M03/i }));
    expect(await screen.findByText("Barriers using D-M03")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));

    await user.click(screen.getByRole("button", { name: "New Mitigation" }));
    await user.type(screen.getByLabelText("Proposed mitigation"), "Install signage");
    await user.click(screen.getByRole("button", { name: "Create mitigation" }));

    await waitFor(() =>
      expect(repoMock.createMitigation).toHaveBeenCalledWith({
        code: "",
        statement: "Install signage",
        unitCost: null,
        unit: "",
      })
    );
  });

  it("switches to Costs tab and edits base cost inline", async () => {
    const user = userEvent.setup();
    repoMock.updateMitigation.mockResolvedValueOnce({ ...MITIGATION, unitCost: 275, revision: 2 });
    renderWithQuery(<CatalogWorkspace />);

    await user.click(screen.getByRole("tab", { name: "Costs" }));
    expect(await screen.findByText("Used in 1 barrier")).toBeInTheDocument();
    expect(screen.getByText("1 override")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Edit base cost for D-M03/i }));
    const costInput = await screen.findByLabelText("Base unit cost (USD)");
    await user.clear(costInput);
    await user.type(costInput, "275");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(repoMock.updateMitigation).toHaveBeenCalledWith("m-1", expect.objectContaining({ unitCost: 275, expectedRevision: 1 }))
    );
  });
});
