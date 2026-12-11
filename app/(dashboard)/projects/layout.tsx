import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { SessionUnavailable } from "@processes/auth/session-unavailable";
import { getServerSession } from "@processes/auth/session";

export default async function ProjectsLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession();
  if (session.membershipUnavailable) return <SessionUnavailable />;
  if (!session.user) redirect("/login");
  if (session.user.role !== "admin" && session.user.role !== "administrator") redirect("/dashboard");
  return children;
}
