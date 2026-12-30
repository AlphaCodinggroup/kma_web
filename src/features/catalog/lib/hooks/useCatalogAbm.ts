"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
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
import type {
  ListBarriersParams,
  ListCostsParams,
  ListMitigationsParams,
} from "@features/catalog/api/catalog-abm.repo";
import { catalogAbmRepo } from "@features/catalog/api/catalog-abm.repo.impl";
import { PublicEnv } from "@shared/config/env";

export const catalogAbmKeys = {
  all: ["catalog-abm"] as const,
  mitigations: () => ["catalog-abm", "mitigations"] as const,
  mitigationsList: (params?: ListMitigationsParams) =>
    ["catalog-abm", "mitigations", params?.status ?? "", params?.q ?? ""] as const satisfies QueryKey,
  mitigationUsage: (id: string) =>
    ["catalog-abm", "mitigations", "usage", id] as const satisfies QueryKey,
  barriers: () => ["catalog-abm", "barriers"] as const,
  barriersList: (params?: ListBarriersParams) =>
    [
      "catalog-abm",
      "barriers",
      params?.flowCode ?? "",
      params?.status ?? "",
      params?.q ?? "",
    ] as const satisfies QueryKey,
  costs: () => ["catalog-abm", "costs"] as const,
  costsList: (params?: ListCostsParams) =>
    ["catalog-abm", "costs", params?.flowCode ?? "", params?.q ?? ""] as const satisfies QueryKey,
} as const;

export function useMitigationsQuery(
  params?: ListMitigationsParams,
  enabled = true
) {
  return useQuery<MitigationList, Error>({
    queryKey: catalogAbmKeys.mitigationsList(params),
    queryFn: () => catalogAbmRepo.listMitigations(params),
    staleTime: PublicEnv.queryStaleTimeMs,
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useMitigationUsageQuery(id: string | null, enabled = true) {
  return useQuery<MitigationUsage, Error>({
    queryKey: catalogAbmKeys.mitigationUsage(id ?? ""),
    queryFn: () => catalogAbmRepo.getMitigationUsage(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useBarriersQuery(params?: ListBarriersParams, enabled = true) {
  return useQuery<BarrierList, Error>({
    queryKey: catalogAbmKeys.barriersList(params),
    queryFn: () => catalogAbmRepo.listBarriers(params),
    staleTime: PublicEnv.queryStaleTimeMs,
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCatalogCostsQuery(params?: ListCostsParams, enabled = true) {
  return useQuery<CostList, Error>({
    queryKey: catalogAbmKeys.costsList(params),
    queryFn: () => catalogAbmRepo.listCosts(params),
    staleTime: PublicEnv.queryStaleTimeMs,
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCreateMitigation() {
  const qc = useQueryClient();
  return useMutation<Mitigation, Error, CreateMitigationInput>({
    mutationFn: (input) => catalogAbmRepo.createMitigation(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogAbmKeys.all });
    },
  });
}

export function useUpdateMitigation() {
  const qc = useQueryClient();
  return useMutation<
    Mitigation,
    Error,
    { id: string; input: UpdateMitigationInput }
  >({
    mutationFn: ({ id, input }) => catalogAbmRepo.updateMitigation(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogAbmKeys.all });
    },
  });
}

export function useArchiveMitigation() {
  const qc = useQueryClient();
  return useMutation<Mitigation, Error, { id: string; expectedRevision: number }>({
    mutationFn: ({ id, expectedRevision }) =>
      catalogAbmRepo.archiveMitigation(id, expectedRevision),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogAbmKeys.all });
    },
  });
}

export function useRestoreMitigation() {
  const qc = useQueryClient();
  return useMutation<Mitigation, Error, { id: string; expectedRevision: number }>({
    mutationFn: ({ id, expectedRevision }) =>
      catalogAbmRepo.restoreMitigation(id, expectedRevision),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogAbmKeys.all });
    },
  });
}

export function useCreateBarrier() {
  const qc = useQueryClient();
  return useMutation<Barrier, Error, CreateBarrierInput>({
    mutationFn: (input) => catalogAbmRepo.createBarrier(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogAbmKeys.all });
    },
  });
}

export function useUpdateBarrier() {
  const qc = useQueryClient();
  return useMutation<Barrier, Error, { id: string; input: UpdateBarrierInput }>({
    mutationFn: ({ id, input }) => catalogAbmRepo.updateBarrier(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogAbmKeys.all });
    },
  });
}

export function useArchiveBarrier() {
  const qc = useQueryClient();
  return useMutation<Barrier, Error, { id: string; expectedRevision: number }>({
    mutationFn: ({ id, expectedRevision }) =>
      catalogAbmRepo.archiveBarrier(id, expectedRevision),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogAbmKeys.all });
    },
  });
}

export function useRestoreBarrier() {
  const qc = useQueryClient();
  return useMutation<Barrier, Error, { id: string; expectedRevision: number }>({
    mutationFn: ({ id, expectedRevision }) =>
      catalogAbmRepo.restoreBarrier(id, expectedRevision),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogAbmKeys.all });
    },
  });
}
