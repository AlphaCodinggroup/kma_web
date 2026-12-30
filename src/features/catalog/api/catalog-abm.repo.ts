import type {
  Barrier,
  BarrierList,
  CostList,
  CreateBarrierInput,
  CreateMitigationInput,
  Mitigation,
  MitigationList,
  MitigationUsage,
  UpdateBarrierInput,
  UpdateMitigationInput,
} from "@entities/catalog/model/catalog-abm";

export interface ListMitigationsParams {
  status?: string | undefined;
  q?: string | undefined;
}

export interface ListBarriersParams {
  flowCode?: string | undefined;
  status?: string | undefined;
  q?: string | undefined;
}

export interface ListCostsParams {
  flowCode?: string | undefined;
  q?: string | undefined;
}

export interface CatalogAbmRepo {
  listMitigations(params?: ListMitigationsParams): Promise<MitigationList>;
  getMitigation(id: string): Promise<Mitigation>;
  createMitigation(input: CreateMitigationInput): Promise<Mitigation>;
  updateMitigation(id: string, input: UpdateMitigationInput): Promise<Mitigation>;
  archiveMitigation(id: string, expectedRevision: number): Promise<Mitigation>;
  restoreMitigation(id: string, expectedRevision: number): Promise<Mitigation>;
  getMitigationUsage(id: string): Promise<MitigationUsage>;

  listBarriers(params?: ListBarriersParams): Promise<BarrierList>;
  getBarrier(id: string): Promise<Barrier>;
  createBarrier(input: CreateBarrierInput): Promise<Barrier>;
  updateBarrier(id: string, input: UpdateBarrierInput): Promise<Barrier>;
  archiveBarrier(id: string, expectedRevision: number): Promise<Barrier>;
  restoreBarrier(id: string, expectedRevision: number): Promise<Barrier>;

  listCosts(params?: ListCostsParams): Promise<CostList>;
}
