import type { ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import { SessionUnavailable } from "@processes/auth/session-unavailable";
import { getServerSession } from "@processes/auth/session";

export default async function FlowsLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession();
  if (session.membershipUnavailable) return <SessionUnavailable />;
  if (!session.authenticated) redirect("/login");
  const role = session.user?.role.toLowerCase();
  if (role !== "admin" && role !== "administrator") notFound();
  return children;
}
