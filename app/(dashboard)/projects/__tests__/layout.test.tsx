import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({
  authenticated: true,
  user: { role: "admin" } as { role: string } | null,
  membershipUnavailable: false,
}));
vi.mock("@processes/auth/session", () => ({ getServerSession: async () => session }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("@processes/auth/session-unavailable", () => ({
  SessionUnavailable: () => "session-unavailable",
}));

import ProjectsLayout from "../layout";

describe("projects and facilities management routes", () => {
  beforeEach(() => {
    session.authenticated = true;
    session.user = { role: "admin" };
    session.membershipUnavailable = false;
  });

  it.each(["admin", "administrator"])("allows %s", async (role) => {
    session.user = { role };
    expect(await ProjectsLayout({ children: "projects" })).toBe("projects");
  });

  it.each(["auditor", "qc", "qc_manager", "viewer", ""])("redirects %s to dashboard", async (role) => {
    session.user = { role };
    await expect(ProjectsLayout({ children: "projects" })).rejects.toThrow("redirect:/dashboard");
  });

  it("redirects missing sessions to login", async () => {
    session.authenticated = false;
    session.user = null;
    await expect(ProjectsLayout({ children: "projects" })).rejects.toThrow("redirect:/login");
  });

  it("renders unavailable notice when membership lookup fails", async () => {
    session.membershipUnavailable = true;
    session.user = null;
    const result = await ProjectsLayout({ children: "projects" });
    expect(result).toBeTruthy();
  });
});
