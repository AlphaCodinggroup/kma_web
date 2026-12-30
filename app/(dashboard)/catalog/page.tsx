import { SessionUnavailable } from "@processes/auth/session-unavailable";
import { getServerSession } from "@processes/auth/session";
import CatalogWorkspace from "@features/catalog/ui/CatalogWorkspace";

export default async function CatalogPage() {
  const session = await getServerSession();
  if (session.membershipUnavailable) return <SessionUnavailable />;
  if (
    !session.authenticated ||
    !session.user ||
    !["admin", "administrator"].includes(session.user.role)
  ) {
    return (
      <p role="alert">Catalog management requires an administrator account.</p>
    );
  }
  return <CatalogWorkspace />;
}
