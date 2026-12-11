import type { User } from "@entities/user/model/sessions";

type RoleUser = Pick<User, "id" | "role"> | null | undefined;

export function isQcManagerRole(user: RoleUser): boolean {
  const role = user?.role?.toLowerCase();
  return role === "qc" || role === "qc_manager";
}

export function isOwningAuditor(
  user: RoleUser,
  createdBy: string | null | undefined
): boolean {
  return Boolean(
    user?.role?.toLowerCase() === "auditor" &&
    user.id &&
    createdBy &&
    user.id === createdBy
  );
}

/** Puede abrir y ver una auditoría: Admin, QC Manager (todas) o Auditor propietario. */
export function canViewAudit(
  isAdmin: boolean,
  user: RoleUser,
  createdBy: string | null | undefined
): boolean {
  return isAdmin || isQcManagerRole(user) || isOwningAuditor(user, createdBy);
}

/** Puede editar respuestas de una auditoría: Admin o Auditor propietario (QC Manager no edita). */
export function canEditAuditAnswers(
  isAdmin: boolean,
  user: RoleUser,
  createdBy: string | null | undefined
): boolean {
  return isAdmin || isOwningAuditor(user, createdBy);
}

/** Puede revisar/editar el reporte final y aprobarlo: solo Admin. */
export function canReviewReport(isAdmin: boolean): boolean {
  return isAdmin;
}

/** Puede dejar y editar comentarios/observaciones: Admin y QC Manager. */
export function canCommentAudit(isAdmin: boolean, user: RoleUser): boolean {
  return isAdmin || isQcManagerRole(user);
}

/** Alias de compatibilidad para revisión de reportes (solo Admin). */
export function canReviewAudit(
  isAdmin: boolean,
  _user?: RoleUser,
  _createdBy?: string | null | undefined
): boolean {
  return canReviewReport(isAdmin);
}
