import { beforeEach, describe, expect, it, vi } from "vitest";
const session = vi.hoisted(() => ({ authenticated: true, membershipUnavailable: false, user: { role: "admin" } }));
vi.mock("@processes/auth/session", () => ({getServerSession: async () => session}));
vi.mock("next/navigation", () => ({
 notFound: () => {throw new Error("not-found");},
 redirect: (path: string) => {throw new Error(`redirect:${path}`);},
}));
import { SessionUnavailable } from "@processes/auth/session-unavailable";
import FlowsLayout from "../layout";

describe("flows management routes", () => {
 beforeEach(()=>{session.authenticated=true;session.membershipUnavailable=false;session.user.role="admin";});
 it.each(["admin","administrator"])("allows %s",async role=>{
  session.user.role=role;
  expect(await FlowsLayout({children:"editor"})).toBe("editor");
 });
 it.each(["auditor","qc","viewer",""])("denies %s on direct URLs",async role=>{
  session.user.role=role;
  await expect(FlowsLayout({children:"editor"})).rejects.toThrow("not-found");
 });
 it("renders retry without exposing the editor or redirecting during a directory outage", async () => {
  session.authenticated = false;
  session.membershipUnavailable = true;
  const result = await FlowsLayout({ children: "editor" });
  expect(result).toMatchObject({ type: SessionUnavailable });
 });
 it("redirects missing sessions", async()=>{
  session.authenticated=false;
  await expect(FlowsLayout({children:"editor"})).rejects.toThrow("redirect:/login");
 });
});
