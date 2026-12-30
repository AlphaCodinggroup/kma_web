/**
 * @vitest-environment node
 */
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const sessionState = vi.hoisted(() => ({
  authenticated: true,
  user: { id: "u-1", role: "admin" } as { id: string; role: string } | null,
  membershipUnavailable: false,
}));

const proxyMock = vi.hoisted(() =>
  vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } }))
);

vi.mock("@processes/auth/session", () => ({
  getServerSession: async () => sessionState,
}));

vi.mock("@shared/api/backend-proxy", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@shared/api/backend-proxy")>();
  return { ...actual, proxyToBackend: proxyMock };
});

import { GET, POST, PUT } from "../route";

function req(url: string, method = "GET", body?: unknown, headers?: Record<string, string>) {
  return new NextRequest(url, {
    method,
    ...(body !== undefined ? { body: typeof body === "string" ? body : JSON.stringify(body) } : {}),
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...headers,
    },
  });
}

describe("Catalog ABM BFF routes (/api/catalog/{mitigations,barriers,costs})", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionState.authenticated = true;
    sessionState.user = { id: "u-1", role: "admin" };
    sessionState.membershipUnavailable = false;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("proxies GET mitigations, barriers, costs, and usage with allowlisted query params", async () => {
    await GET(req("http://localhost/api/catalog/mitigations?status=active&q=door"), {
      params: Promise.resolve({ path: ["mitigations"] }),
    });
    expect(proxyMock).toHaveBeenLastCalledWith(expect.anything(), {
      path: "/admin/catalog/mitigations",
      forwardQuery: ["status", "q"],
    });

    await GET(req("http://localhost/api/catalog/barriers?flow_code=DOORS&status=active"), {
      params: Promise.resolve({ path: ["barriers"] }),
    });
    expect(proxyMock).toHaveBeenLastCalledWith(expect.anything(), {
      path: "/admin/catalog/barriers",
      forwardQuery: ["flow_code", "status", "q"],
    });

    await GET(req("http://localhost/api/catalog/costs?flow_code=DOORS"), {
      params: Promise.resolve({ path: ["costs"] }),
    });
    expect(proxyMock).toHaveBeenLastCalledWith(expect.anything(), {
      path: "/admin/catalog/costs",
      forwardQuery: ["flow_code", "q"],
    });

    await GET(req("http://localhost/api/catalog/mitigations/m-1/usage"), {
      params: Promise.resolve({ path: ["mitigations", "m-1", "usage"] }),
    });
    expect(proxyMock).toHaveBeenLastCalledWith(expect.anything(), {
      path: "/admin/catalog/mitigations/m-1/usage",
    });
  });

  it("validates strict JSON bodies for POST/PUT/archive/restore on mitigations and barriers", async () => {
    const badRes = await POST(
      req("http://localhost/api/catalog/mitigations", "POST", { statement: "Fix", unknown_field: 1 }),
      { params: Promise.resolve({ path: ["mitigations"] }) }
    );
    expect(badRes.status).toBe(400);
    expect(proxyMock).not.toHaveBeenCalled();

    const okCreate = await POST(
      req("http://localhost/api/catalog/mitigations", "POST", {
        code: "D-M01",
        statement: "Adjust closer",
        unit_cost: 250,
        unit: "ea.",
      }),
      { params: Promise.resolve({ path: ["mitigations"] }) }
    );
    expect(okCreate.status).toBe(200);
    expect(proxyMock).toHaveBeenLastCalledWith(expect.anything(), {
      path: "/admin/catalog/mitigations",
      body: { code: "D-M01", statement: "Adjust closer", unit_cost: 250, unit: "ea." },
    });

    const okUpdate = await PUT(
      req("http://localhost/api/catalog/barriers/b-1", "PUT", {
        code: "D-B01",
        flow_code: "DOORS",
        statement: "Heavy door",
        adas_reference: "404.2.9",
        mitigations: [{ mitigation_id: "m-1", cost_override: null, unit_override: "" }],
        expected_revision: 2,
      }),
      { params: Promise.resolve({ path: ["barriers", "b-1"] }) }
    );
    expect(okUpdate.status).toBe(200);

    const okArchive = await POST(
      req("http://localhost/api/catalog/barriers/b-1/archive", "POST", { expected_revision: 3 }),
      { params: Promise.resolve({ path: ["barriers", "b-1", "archive"] }) }
    );
    expect(okArchive.status).toBe(200);
    expect(proxyMock).toHaveBeenLastCalledWith(expect.anything(), {
      path: "/admin/catalog/barriers/b-1/archive",
      body: { expected_revision: 3 },
    });
  });

  it("rejects invalid methods and unknown ABM actions", async () => {
    const badMethod = await POST(req("http://localhost/api/catalog/costs", "POST", {}), {
      params: Promise.resolve({ path: ["costs"] }),
    });
    expect(badMethod.status).toBe(405);

    const badAction = await POST(req("http://localhost/api/catalog/barriers/b-1/unknown", "POST", {}), {
      params: Promise.resolve({ path: ["barriers", "b-1", "unknown"] }),
    });
    expect(badAction.status).toBe(404);
  });
});
