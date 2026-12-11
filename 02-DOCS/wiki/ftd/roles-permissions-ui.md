---
author: Antigravity
branch: new-ui
status: verified
---
# Alineación de roles y permisos en la UI de KMA Web

## Intención y aceptación

Adaptar la interfaz de `kma_web` a la matriz de permisos de los tres roles (`Admin`, `Auditor`, `QC Manager`) definida en `kma-backend/docs/Categorias y roles.pdf`:

- Reconocer el rol `qc` (y alias `qc_manager`) en el modelo de dominio, mappers y `useSession()`.
- Restringir navegación y acceso directo por URL a secciones solo-Admin (`Projects`, `Facilities`, `Users`, `Flows`, `Catalog`).
- Habilitar al `QC Manager` para abrir cualquier auditoría en modo solo lectura y gestionar comentarios, sin poder editar ni aprobar.
- Restringir la revisión de reportes (edición de hallazgos, aprobar, reabrir) exclusivamente a `Admin`.
- Ocultar el filtro de auditor en `/audits` cuando el usuario logueado es `Auditor`.

## Alcance y checklist

- [x] Modelo `Role`, precedencia en `mapCognitoClaimsToUser`/`toRole` y flags `isAdmin`, `isAuditor`, `isQcManager` en `AuthProvider`.
- [x] Ocultar `Projects` y `Facilities` en `SidebarNav` para no-admins y agregar guardas server-side en `app/(dashboard)/users/layout.tsx` y `app/(dashboard)/projects/layout.tsx`, además de proteger `primaryAction` en `app/(dashboard)/projects/page.tsx`.
- [x] Separar permisos en `src/entities/audit/lib/audit-permissions.ts` (`canViewAudit`, `canEditAuditAnswers`, `canReviewReport`, `canCommentAudit`).
- [x] Actualizar `AuditsTable`, `useOpenAuditReview`, `AuditEditContent`, `ReportPreview`, `AuditsFilters`, `AuditsToolBar` y `app/(dashboard)/audits/page.tsx`.
- [x] Tests unitarios nuevos y actualizados.
- [x] Verificación completa (`lint`, `typecheck`, `test:coverage`, `build`).

## Evidencia

- `npm run lint`: PASS (`eslint --max-warnings 0`).
- `npm run typecheck`: PASS (`tsc --noEmit`).
- `npm run test:coverage`: PASS (262 archivos de test, piso de cobertura ≥ 90%).
- `npm run build`: PASS (compilación de producción completa).

## Siguiente

Validar en vivo junto con los ajustes de autorización en `kma-backend`.
