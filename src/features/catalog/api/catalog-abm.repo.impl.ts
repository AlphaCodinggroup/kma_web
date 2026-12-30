import { httpClient } from "@shared/api/http.client";
import type {
  Barrier,
  BarrierList,
  BarrierMitigation,
  BarrierUsage,
  CatalogRecordStatus,
  CostItem,
  CostList,
  CostOverride,
  CreateBarrierInput,
  CreateMitigationInput,
  Mitigation,
  MitigationList,
  MitigationUsage,
  UpdateBarrierInput,
  UpdateMitigationInput,
} from "@entities/catalog/model/catalog-abm";
import type {
  CatalogAbmRepo,
  ListBarriersParams,
  ListCostsParams,
  ListMitigationsParams,
} from "./catalog-abm.repo";

interface MitigationDTO {
  id: string;
  code?: string;
  statement?: string;
  unit_cost?: number | null;
  unit?: string;
  status?: string;
  revision?: number;
  usage_count?: number;
  created_at?: string;
  created_by?: string;
  updated_at?: string;
  updated_by?: string;
  archived_at?: string | null;
  archived_by?: string;
}

interface BarrierUsageDTO {
  id: string;
  code?: string;
  flow_code?: string;
  statement?: string;
  status?: string;
}

interface BarrierMitigationDTO {
  mitigation_id: string;
  code?: string;
  statement?: string;
  default_cost?: number | null;
  default_unit?: string;
  cost_override?: number | null;
  unit_override?: string;
  effective_cost?: number | null;
  effective_unit?: string;
  status?: string;
  missing?: boolean;
}

interface BarrierDTO {
  id: string;
  code?: string;
  flow_code?: string;
  statement?: string;
  adas_reference?: string;
  mitigations?: BarrierMitigationDTO[];
  estimated_cost?: number | null;
  status?: string;
  revision?: number;
  created_at?: string;
  created_by?: string;
  updated_at?: string;
  updated_by?: string;
  archived_at?: string | null;
  archived_by?: string;
}

interface CostOverrideDTO {
  barrier_id: string;
  barrier_code?: string;
  flow_code?: string;
  cost_override?: number | null;
  unit_override?: string;
  effective_cost?: number | null;
  effective_unit?: string;
}

interface CostItemDTO {
  mitigation_id: string;
  code?: string;
  statement?: string;
  unit_cost?: number | null;
  unit?: string;
  usage_count?: number;
  overrides?: CostOverrideDTO[];
}

function toStatus(raw?: string): CatalogRecordStatus {
  return raw === "archived" ? "archived" : "active";
}

export function mapMitigationDTO(dto: MitigationDTO): Mitigation {
  return {
    id: dto.id,
    code: dto.code ?? "",
    statement: dto.statement ?? "",
    unitCost: dto.unit_cost ?? null,
    unit: dto.unit ?? "",
    status: toStatus(dto.status),
    revision: dto.revision ?? 0,
    ...(dto.usage_count !== undefined ? { usageCount: dto.usage_count } : {}),
    createdAt: dto.created_at ?? "",
    ...(dto.created_by !== undefined ? { createdBy: dto.created_by } : {}),
    updatedAt: dto.updated_at ?? "",
    ...(dto.updated_by !== undefined ? { updatedBy: dto.updated_by } : {}),
    ...(dto.archived_at !== undefined ? { archivedAt: dto.archived_at } : {}),
    ...(dto.archived_by !== undefined ? { archivedBy: dto.archived_by } : {}),
  };
}

function mapBarrierMitigationDTO(dto: BarrierMitigationDTO): BarrierMitigation {
  return {
    mitigationId: dto.mitigation_id,
    code: dto.code ?? "",
    statement: dto.statement ?? "",
    defaultCost: dto.default_cost ?? null,
    defaultUnit: dto.default_unit ?? "",
    costOverride: dto.cost_override ?? null,
    unitOverride: dto.unit_override ?? "",
    effectiveCost: dto.effective_cost ?? null,
    effectiveUnit: dto.effective_unit ?? "",
    status: dto.status ?? "active",
    ...(dto.missing !== undefined ? { missing: dto.missing } : {}),
  };
}

export function mapBarrierDTO(dto: BarrierDTO): Barrier {
  return {
    id: dto.id,
    code: dto.code ?? "",
    flowCode: dto.flow_code ?? "",
    statement: dto.statement ?? "",
    adasReference: dto.adas_reference ?? "",
    mitigations: (dto.mitigations ?? []).map(mapBarrierMitigationDTO),
    estimatedCost: dto.estimated_cost ?? null,
    status: toStatus(dto.status),
    revision: dto.revision ?? 0,
    createdAt: dto.created_at ?? "",
    ...(dto.created_by !== undefined ? { createdBy: dto.created_by } : {}),
    updatedAt: dto.updated_at ?? "",
    ...(dto.updated_by !== undefined ? { updatedBy: dto.updated_by } : {}),
    ...(dto.archived_at !== undefined ? { archivedAt: dto.archived_at } : {}),
    ...(dto.archived_by !== undefined ? { archivedBy: dto.archived_by } : {}),
  };
}

function mapBarrierUsageDTO(dto: BarrierUsageDTO): BarrierUsage {
  return {
    id: dto.id,
    code: dto.code ?? "",
    flowCode: dto.flow_code ?? "",
    statement: dto.statement ?? "",
    status: toStatus(dto.status),
  };
}

function mapCostOverrideDTO(dto: CostOverrideDTO): CostOverride {
  return {
    barrierId: dto.barrier_id,
    barrierCode: dto.barrier_code ?? "",
    flowCode: dto.flow_code ?? "",
    costOverride: dto.cost_override ?? null,
    unitOverride: dto.unit_override ?? "",
    effectiveCost: dto.effective_cost ?? null,
    effectiveUnit: dto.effective_unit ?? "",
  };
}

export function mapCostItemDTO(dto: CostItemDTO): CostItem {
  return {
    mitigationId: dto.mitigation_id,
    code: dto.code ?? "",
    statement: dto.statement ?? "",
    unitCost: dto.unit_cost ?? null,
    unit: dto.unit ?? "",
    usageCount: dto.usage_count ?? 0,
    overrides: (dto.overrides ?? []).map(mapCostOverrideDTO),
  };
}

const BASE = "/api/catalog";

export class CatalogAbmHttpRepo implements CatalogAbmRepo {
  async listMitigations(params?: ListMitigationsParams): Promise<MitigationList> {
    const query: Record<string, string> = {};
    if (params?.status) query.status = params.status;
    if (params?.q) query.q = params.q;
    const { data } = await httpClient.get<{ items?: MitigationDTO[]; total?: number }>(
      `${BASE}/mitigations`,
      { params: query }
    );
    const items = (data?.items ?? []).map(mapMitigationDTO);
    return { items, total: data?.total ?? items.length };
  }

  async getMitigation(id: string): Promise<Mitigation> {
    const { data } = await httpClient.get<MitigationDTO>(
      `${BASE}/mitigations/${encodeURIComponent(id)}`
    );
    return mapMitigationDTO(data);
  }

  async createMitigation(input: CreateMitigationInput): Promise<Mitigation> {
    const { data } = await httpClient.post<MitigationDTO>(`${BASE}/mitigations`, {
      code: input.code.trim(),
      statement: input.statement.trim(),
      unit_cost: input.unitCost,
      unit: input.unit.trim(),
    });
    return mapMitigationDTO(data);
  }

  async updateMitigation(id: string, input: UpdateMitigationInput): Promise<Mitigation> {
    const { data } = await httpClient.put<MitigationDTO>(
      `${BASE}/mitigations/${encodeURIComponent(id)}`,
      {
        code: input.code.trim(),
        statement: input.statement.trim(),
        unit_cost: input.unitCost,
        unit: input.unit.trim(),
        expected_revision: input.expectedRevision,
      }
    );
    return mapMitigationDTO(data);
  }

  async archiveMitigation(id: string, expectedRevision: number): Promise<Mitigation> {
    const { data } = await httpClient.post<MitigationDTO>(
      `${BASE}/mitigations/${encodeURIComponent(id)}/archive`,
      { expected_revision: expectedRevision }
    );
    return mapMitigationDTO(data);
  }

  async restoreMitigation(id: string, expectedRevision: number): Promise<Mitigation> {
    const { data } = await httpClient.post<MitigationDTO>(
      `${BASE}/mitigations/${encodeURIComponent(id)}/restore`,
      { expected_revision: expectedRevision }
    );
    return mapMitigationDTO(data);
  }

  async getMitigationUsage(id: string): Promise<MitigationUsage> {
    const { data } = await httpClient.get<{
      mitigation_id?: string;
      items?: BarrierUsageDTO[];
      total?: number;
    }>(`${BASE}/mitigations/${encodeURIComponent(id)}/usage`);
    const items = (data?.items ?? []).map(mapBarrierUsageDTO);
    return {
      mitigationId: data?.mitigation_id ?? id,
      items,
      total: data?.total ?? items.length,
    };
  }

  async listBarriers(params?: ListBarriersParams): Promise<BarrierList> {
    const query: Record<string, string> = {};
    if (params?.flowCode) query.flow_code = params.flowCode;
    if (params?.status) query.status = params.status;
    if (params?.q) query.q = params.q;
    const { data } = await httpClient.get<{ items?: BarrierDTO[]; total?: number }>(
      `${BASE}/barriers`,
      { params: query }
    );
    const items = (data?.items ?? []).map(mapBarrierDTO);
    return { items, total: data?.total ?? items.length };
  }

  async getBarrier(id: string): Promise<Barrier> {
    const { data } = await httpClient.get<BarrierDTO>(
      `${BASE}/barriers/${encodeURIComponent(id)}`
    );
    return mapBarrierDTO(data);
  }

  async createBarrier(input: CreateBarrierInput): Promise<Barrier> {
    const { data } = await httpClient.post<BarrierDTO>(`${BASE}/barriers`, {
      code: input.code.trim(),
      flow_code: input.flowCode.trim(),
      statement: input.statement.trim(),
      adas_reference: input.adasReference.trim(),
      mitigations: input.mitigations.map((m) => ({
        mitigation_id: m.mitigationId,
        cost_override: m.costOverride,
        unit_override: m.unitOverride.trim(),
      })),
    });
    return mapBarrierDTO(data);
  }

  async updateBarrier(id: string, input: UpdateBarrierInput): Promise<Barrier> {
    const { data } = await httpClient.put<BarrierDTO>(
      `${BASE}/barriers/${encodeURIComponent(id)}`,
      {
        code: input.code.trim(),
        flow_code: input.flowCode.trim(),
        statement: input.statement.trim(),
        adas_reference: input.adasReference.trim(),
        mitigations: input.mitigations.map((m) => ({
          mitigation_id: m.mitigationId,
          cost_override: m.costOverride,
          unit_override: m.unitOverride.trim(),
        })),
        expected_revision: input.expectedRevision,
      }
    );
    return mapBarrierDTO(data);
  }

  async archiveBarrier(id: string, expectedRevision: number): Promise<Barrier> {
    const { data } = await httpClient.post<BarrierDTO>(
      `${BASE}/barriers/${encodeURIComponent(id)}/archive`,
      { expected_revision: expectedRevision }
    );
    return mapBarrierDTO(data);
  }

  async restoreBarrier(id: string, expectedRevision: number): Promise<Barrier> {
    const { data } = await httpClient.post<BarrierDTO>(
      `${BASE}/barriers/${encodeURIComponent(id)}/restore`,
      { expected_revision: expectedRevision }
    );
    return mapBarrierDTO(data);
  }

  async listCosts(params?: ListCostsParams): Promise<CostList> {
    const query: Record<string, string> = {};
    if (params?.flowCode) query.flow_code = params.flowCode;
    if (params?.q) query.q = params.q;
    const { data } = await httpClient.get<{ items?: CostItemDTO[]; total?: number }>(
      `${BASE}/costs`,
      { params: query }
    );
    const items = (data?.items ?? []).map(mapCostItemDTO);
    return { items, total: data?.total ?? items.length };
  }
}

export const catalogAbmRepo: CatalogAbmRepo = new CatalogAbmHttpRepo();
