import AuthGuard from "@processes/auth/guard";
import QueryProvider from "@shared/providers/query-provider";
import { SessionRoleSync } from "@processes/auth/session-role-sync";
import { AuthProvider } from "@processes/auth/context";
import { SessionUnavailable } from "@processes/auth/session-unavailable";
import { getServerSession } from "@processes/auth/session";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (session.membershipUnavailable) return <SessionUnavailable />;

  return (
    <AuthGuard>
      <AuthProvider session={session}>
        <SessionRoleSync user={session.user} />
        <QueryProvider key={JSON.stringify([session.user?.id, session.user?.role])}>
          <div className="min-h-screen bg-[var(--kma-bg)]">{children}</div>
        </QueryProvider>
      </AuthProvider>
    </AuthGuard>
  );
}
