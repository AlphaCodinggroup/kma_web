import type { NextRequest } from "next/server";
import { proxyToBackend } from "@shared/api/backend-proxy";

export async function GET(request: NextRequest) {
  const response = await proxyToBackend(request, {
    path: "/users",
    query: { view: "session" },
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
