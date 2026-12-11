/**
 * getServerSession corre en el servidor: necesita el entorno node.
 *
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { VerificationResult } from "@shared/auth/verify-access-token";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const cookieStore = { value: undefined as string | undefined };

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "kma_access" && cookieStore.value
        ? { name, value: cookieStore.value }
        : undefined,
  }),
}));

const verifyAccessTokenMock = vi.fn();

vi.mock("@shared/auth/verify-access-token", () => ({
  verifyAccessToken: (...args: unknown[]) => verifyAccessTokenMock(...args),
}));

import { getServerSession } from "../session";
const fetchMembership = vi.fn();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Declara todas las variables que zod valida al cargar el entorno. */
function stubEnv() {
  vi.stubEnv("NEXT_PUBLIC_APP_NAME", "KMA");
  vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
  vi.stubEnv("NEXT_PUBLIC_AUTH_BASE_URL", "https://auth.example.com");
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.com/api");
  vi.stubEnv("NEXT_PUBLIC_HTTP_TIMEOUT_MS", "5000");
  vi.stubEnv("NEXT_PUBLIC_QUERY_STALE_TIME", "30000");
  vi.stubEnv("COGNITO_REGION", "us-east-2");
  vi.stubEnv("COGNITO_CLIENT_ID", "client");
  vi.stubEnv("SESSION_COOKIE_NAME", "kma_session");
  vi.stubEnv("ACCESS_TOKEN_COOKIE_NAME", "kma_access");
  vi.stubEnv("REFRESH_TOKEN_COOKIE_NAME", "kma_refresh");
  vi.stubEnv("COOKIE_SECURE", "false");
  vi.stubEnv("COOKIE_SAMESITE", "Lax");
  vi.stubEnv("HTTP_RETRY_MAX_ATTEMPTS", "3");
  vi.stubEnv("HTTP_RETRY_BASE_DELAY_MS", "100");
}

/** Resultado de verificación exitosa con los claims indicados. */
function verified(claims: unknown): VerificationResult {
  return {
    ok: true,
    claims: claims as never,
    verified: true,
  } as VerificationResult;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("getServerSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMembership);
    fetchMembership.mockResolvedValue(Response.json({ sub: "cognito-1", role: "admin" }));
    stubEnv();
    cookieStore.value = "raw.jwt.token";
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  // ---- Sesión ausente ----------------------------------------------------

  it("returns an unauthenticated session when the cookie is missing", async () => {
    cookieStore.value = undefined;

    await expect(getServerSession()).resolves.toEqual({
      user: null,
      authenticated: false,
    });
    expect(verifyAccessTokenMock).not.toHaveBeenCalled();
  });

  it.each<[string, VerificationResult]>([
    ["the signature is invalid", { ok: false, reason: "invalid-signature" }],
    ["the token expired", { ok: false, reason: "expired" }],
    ["the issuer does not match", { ok: false, reason: "invalid-issuer" }],
    ["the pool is not configured", { ok: false, reason: "not-configured" }],
  ])("returns an unauthenticated session when %s", async (_label, result) => {
    verifyAccessTokenMock.mockResolvedValue(result);

    await expect(getServerSession()).resolves.toEqual({
      user: null,
      authenticated: false,
    });
    expect(verifyAccessTokenMock).toHaveBeenCalledWith("raw.jwt.token");
  });

  it("returns an unauthenticated session when the claims cannot be mapped", async () => {
    verifyAccessTokenMock.mockResolvedValue(verified(null));

    await expect(getServerSession()).resolves.toEqual({
      user: null,
      authenticated: false,
    });
  });

  // ---- Derivación de rol -------------------------------------------------

  it("maps the verified claims to an authenticated user", async () => {
    verifyAccessTokenMock.mockResolvedValue(
      verified({
        sub: "cognito-1",
        username: "jane",
        name: "Jane Doe",
        email: "jane@test.com",
        "cognito:groups": ["admin"],
      })
    );

    await expect(getServerSession()).resolves.toEqual({
      authenticated: true,
      user: {
        id: "cognito-1",
        name: "Jane Doe",
        username: "jane",
        email: "jane@test.com",
        role: "admin",
        avatarUrl: null,
        lastLoginAt: null,
      },
    });
  });

  it.each([
    ["admin", "auditor"],
    ["auditor", "admin"],
    ["administrator", "qc_manager"],
    ["admin", "qc"],
    ["admin", "viewer"],
  ])("uses current membership for a token issued as %s after changing to %s", async (issued, current) => {
    verifyAccessTokenMock.mockResolvedValue(verified({ sub: "cognito-1", username: "jane", "cognito:groups": [issued] }));
    fetchMembership.mockResolvedValue(Response.json({ sub: "cognito-1", role: current }));

    expect((await getServerSession()).user).toMatchObject({ id: "cognito-1", username: "jane", role: current });
    expect(fetchMembership).toHaveBeenCalledWith("https://api.example.com/api/users?view=session", expect.objectContaining({
      headers: { Authorization: "Bearer raw.jwt.token" }, cache: "no-store", redirect: "error",
    }));
  });

  it.each([
    ["identity mismatch", { sub: "other", role: "admin" }, 200],
    ["missing role", { sub: "cognito-1" }, 200],
    ["unknown role", { sub: "cognito-1", role: "other" }, 200],
    ["revoked session", {}, 401],
    ["forbidden identity", {}, 403],
  ])("closes the session on %s", async (_name, body, status) => {
    verifyAccessTokenMock.mockResolvedValue(verified({ sub: "cognito-1", "cognito:groups": ["admin"] }));
    fetchMembership.mockResolvedValue(Response.json(body, { status: Number(status) }));
    expect(await getServerSession()).toEqual({ authenticated: false, user: null });
  });

  it.each([429, 500, 503])("offers retry on membership status %d", async status => {
    verifyAccessTokenMock.mockResolvedValue(verified({ sub: "cognito-1" }));
    fetchMembership.mockResolvedValueOnce(new Response(null, { status }));
    expect(await getServerSession()).toEqual({ authenticated: false, user: null, membershipUnavailable: true });
  });

  it("fails closed on a network failure", async () => {
    verifyAccessTokenMock.mockResolvedValue(verified({ sub: "cognito-1", "cognito:groups": ["admin"] }));
    fetchMembership.mockRejectedValueOnce(new Error("timeout"));
    expect(await getServerSession()).toEqual({ authenticated: false, user: null, membershipUnavailable: true });
  });

  it("uses the verified subject when the token carries no username", async () => {
    verifyAccessTokenMock.mockResolvedValue(verified({ sub: "cognito-1" }));
    expect((await getServerSession()).user).toMatchObject({ id: "cognito-1", username: "cognito-1" });
  });

  it("rejects a token without an identity before contacting the directory", async () => {
    verifyAccessTokenMock.mockResolvedValue(verified({ "cognito:groups": ["admin"] }));
    expect((await getServerSession()).authenticated).toBe(false);
    expect(fetchMembership).not.toHaveBeenCalled();
  });
});
