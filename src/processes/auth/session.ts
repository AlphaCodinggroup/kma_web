import { cache } from "react";
import { cookies } from "next/headers";
import { PublicEnv, serverEnv } from "@shared/config/env";
import { verifyAccessToken } from "@shared/auth/verify-access-token";
import { mapCognitoClaimsToUser } from "@entities/user/lib/mappers";
import { makeSession, type Session } from "@entities/user/model/sessions";

type ServerSession = Session & { membershipUnavailable?: true };
const unavailable: ServerSession = { user: null, authenticated: false, membershipUnavailable: true };

export const getServerSession = cache(async function getServerSession(): Promise<ServerSession> {
  const jar = await cookies();
  const raw = jar.get(serverEnv().cookies.accessName)?.value;
  if (!raw) return makeSession(null);

  const result = await verifyAccessToken(raw);
  if (!result.ok || !result.claims?.sub) return makeSession(null);

  try {
    const base = PublicEnv.apiBaseUrl.replace(/\/$/, "");
    const response = await fetch(`${base}/users?view=session`, {
      headers: { Authorization: `Bearer ${raw}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(PublicEnv.httpTimeoutMs),
    });
    if (response.status === 401 || response.status === 403) return makeSession(null);
    if (!response.ok) return unavailable;
    const membership = await response.json();
    if (membership.sub !== result.claims.sub ||
      !["admin", "administrator", "auditor", "qc", "qc_manager", "viewer"].includes(membership.role)) {
      return makeSession(null);
    }
    const user = mapCognitoClaimsToUser(result.claims);
    return makeSession({ ...user, role: membership.role });
  } catch {
    return unavailable;
  }
});
