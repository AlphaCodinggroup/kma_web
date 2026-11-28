import { render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@entities/user/model/sessions";
import { SessionRoleSync } from "../session-role-sync";

const router = { refresh: vi.fn() };
vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => router,
}));

const user: User = { id: "subject", username: "user", name: "User", role: "admin" };
const get = vi.fn();

describe("SessionRoleSync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", get);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("refreshes an open page after another account changes its role", async () => {
    get.mockResolvedValueOnce(Response.json({ sub: user.id, role: "admin" }));
    render(<SessionRoleSync user={user} />);
    await waitFor(() => expect(get).toHaveBeenCalledOnce());
    expect(router.refresh).not.toHaveBeenCalled();
    get.mockResolvedValueOnce(Response.json({ sub: user.id, role: "auditor" }));
    window.dispatchEvent(new Event("focus"));
    await waitFor(() => expect(router.refresh).toHaveBeenCalledOnce());
  });

  it.each([401, 403, 503])("rechecks permissions on HTTP %d without using the old role", async status => {
    get.mockResolvedValueOnce(new Response(null, { status }));
    render(<SessionRoleSync user={user} />);
    await waitFor(() => expect(router.refresh).toHaveBeenCalledOnce());
  });

  it("checks again after a temporary error and stops when unmounted", async () => {
    get.mockRejectedValueOnce(new Error("offline"));
    const { unmount } = render(<SessionRoleSync user={user} />);
    await waitFor(() => expect(get).toHaveBeenCalledOnce());
    get.mockResolvedValueOnce(Response.json({ sub: user.id, role: "admin" }));
    document.dispatchEvent(new Event("visibilitychange"));
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
    expect(router.refresh).toHaveBeenCalledOnce();
    unmount();
    window.dispatchEvent(new Event("focus"));
    expect(get).toHaveBeenCalledTimes(2);
  });
});
