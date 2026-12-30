/**
 * Dominio del ABM normalizado de catálogo: mitigaciones, barreras y costos.
 */

export type CatalogRecordStatus = "active" | "archived";

export interface Mitigation {
  id: string;
  code: string;
  statement: string;
  unitCost: number | null;
  unit: string;
  status: CatalogRecordStatus;
  revision: number;
  usageCount?: number | undefined;
  createdAt: string;
  createdBy?: string | undefined;
  updatedAt: string;
  updatedBy?: string | undefined;
  archivedAt?: string | null | undefined;
  archivedBy?: string | undefined;
}

export interface MitigationList {
  items: Mitigation[];
  total: number;
}

export interface BarrierUsage {
  id: string;
  code: string;
  flowCode: string;
  statement: string;
  status: CatalogRecordStatus;
}

export interface MitigationUsage {
  mitigationId: string;
  items: BarrierUsage[];
  total: number;
}

export interface BarrierMitigation {
  mitigationId: string;
  code: string;
  statement: string;
  defaultCost: number | null;
  defaultUnit: string;
  costOverride: number | null;
  unitOverride: string;
  effectiveCost: number | null;
  effectiveUnit: string;
  status: string;
  missing?: boolean | undefined;
}

export interface Barrier {
  id: string;
  code: string;
  flowCode: string;
  statement: string;
  adasReference: string;
  mitigations: BarrierMitigation[];
  estimatedCost: number | null;
  status: CatalogRecordStatus;
  revision: number;
  createdAt: string;
  createdBy?: string | undefined;
  updatedAt: string;
  updatedBy?: string | undefined;
  archivedAt?: string | null | undefined;
  archivedBy?: string | undefined;
}

export interface BarrierList {
  items: Barrier[];
  total: number;
}

export interface CostOverride {
  barrierId: string;
  barrierCode: string;
  flowCode: string;
  costOverride: number | null;
  unitOverride: string;
  effectiveCost: number | null;
  effectiveUnit: string;
}

export interface CostItem {
  mitigationId: string;
  code: string;
  statement: string;
  unitCost: number | null;
  unit: string;
  usageCount: number;
  overrides: CostOverride[];
}

export interface CostList {
  items: CostItem[];
  total: number;
}

export interface CreateMitigationInput {
  code: string;
  statement: string;
  unitCost: number | null;
  unit: string;
}

export interface UpdateMitigationInput extends CreateMitigationInput {
  expectedRevision: number;
}

export interface MitigationRefInput {
  mitigationId: string;
  costOverride: number | null;
  unitOverride: string;
}

export interface CreateBarrierInput {
  code: string;
  flowCode: string;
  statement: string;
  adasReference: string;
  mitigations: MitigationRefInput[];
}

export interface UpdateBarrierInput extends CreateBarrierInput {
  expectedRevision: number;
}

export interface RefreshAuditCatalogResult {
  auditId: string;
  status: string;
  findingsRevision: number;
  updatedFindings: number;
  totalFindings: number;
  totalCost: number;
}
