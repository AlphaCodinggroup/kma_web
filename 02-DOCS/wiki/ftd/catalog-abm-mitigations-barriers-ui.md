---
author: Antigravity
branch: main
status: verified
---
# ABM de Mitigaciones, Barreras y Costos en KMA Web

## Intención y aceptación

Adaptar `kma_web` al nuevo modelo normalizado de catálogo en `kma-backend` (`mitigations` + `barriers` con UUID + vista `costs` + `refresh-catalog` en revisiones):

- Exponer las 14 rutas del ABM bajo `app/api/catalog/[...path]/route.ts` y `POST /api/audits-review/[auditId]/refresh-catalog`.
- Incorporar la nueva consola `/catalog` (`CatalogWorkspace`) con pestañas **Barriers**, **Mitigations**, **Costs** y **Legacy XLSX**.
- Permitir elegir barreras por UUID desde `StepDetailInspector` en `FlowEditor` (manteniendo compatibilidad con códigos legacy).
- Agregar el botón **Refresh costs** en `AuditEditContent` / `ReportActionBar` para actualizar costos en revisiones abiertas.

## Alcance y checklist

- [x] BFF routes + validación Zod estricta (`app/api/catalog/[...path]/route.ts`, `app/api/audits-review/[auditId]/refresh-catalog/route.ts`).
- [x] Modelo de dominio, repositorio HTTP y hooks React Query (`catalog-abm.ts`, `catalog-abm.repo.impl.ts`, `useCatalogAbm.ts`, `useRefreshAuditCatalogMutation.ts`).
- [x] UI de `/catalog`: `CatalogWorkspace`, `BarriersTab`, `BarrierDialog`, `MitigationsTab`, `MitigationDialog`, `CostsTab`.
- [x] Selector de barreras del catálogo en `StepDetailInspector`.
- [x] Botón **Refresh costs** en `AuditEditContent` / `ReportActionBar`.
- [x] Tests unitarios de BFF, repositorio, hooks y componentes UI.
- [x] Verificación completa (`lint`, `typecheck`, `test:coverage`, `build`).

## Evidencia

- `npm run lint` (`eslint --max-warnings 0`): OK.
- `npm run typecheck` (`tsc --noEmit`): OK.
- `npm run test:coverage` (`vitest run --coverage`): 264 archivos, 3,723 tests en verde; cobertura global 95.38% statements, 90.59% branches, 91.34% functions, 95.38% lines (por encima del piso de 90%).
- `npm run build` (`next build` con variables de compilación de CI): OK, 22/22 páginas generadas incluyendo `/catalog` y `/api/audits-review/[auditId]/refresh-catalog`.

## Siguiente

Probar contra `kma-backend` local/dev y retirar la pestaña `Legacy XLSX` cuando `flows-catalog` se elimine del backend.
