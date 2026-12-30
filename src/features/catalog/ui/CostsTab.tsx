"use client";

import React from "react";
import type {
  CreateMitigationInput,
  Mitigation,
  UpdateMitigationInput,
} from "@entities/catalog/model/catalog-abm";
import {
  useCatalogCostsQuery,
  useUpdateMitigation,
} from "../lib/hooks/useCatalogAbm";
import { catalogAbmRepo } from "../api/catalog-abm.repo.impl";
import { MitigationDialog } from "./MitigationDialog";
import { buildFlowCodeOptions } from "./BarrierDialog";
import { formatCatalogCost } from "./MitigationsTab";
import { useFlowsQuery } from "@features/flows/lib/useFlowsQuery";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/controls";
import { FilterSelect, type FilterOption } from "@shared/ui/filter-select";
import SearchInput from "@shared/ui/search-input";
import { Loading } from "@shared/ui/Loading";
import Pagination from "@shared/ui/Pagination";
import { Pencil } from "lucide-react";
import { errorMessage } from "@shared/lib/error-message";

const DEFAULT_PAGE_SIZE = 25;

export const CostsTab: React.FC = () => {
  const [search, setSearch] = React.useState("");
  const [flowCode, setFlowCode] = React.useState("");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(DEFAULT_PAGE_SIZE);
  const { data, isLoading, error, refetch } = useCatalogCostsQuery({
    flowCode: flowCode.trim() || undefined,
    q: search.trim() || undefined,
  });
  const { data: flowsData } = useFlowsQuery(true);
  const flowFilterOptions = React.useMemo<readonly FilterOption[]>(
    () => [
      { value: "", label: "All flows" },
      ...buildFlowCodeOptions(flowsData?.flows ?? []).map((opt) => ({
        value: opt.code,
        label: opt.label,
      })),
    ],
    [flowsData?.flows]
  );

  const updateMitigation = useUpdateMitigation();
  const [editing, setEditing] = React.useState<Mitigation | null>(null);
  const [dialogError, setDialogError] = React.useState<string | null>(null);
  const [loadingId, setLoadingId] = React.useState<string | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const items = React.useMemo(() => data?.items ?? [], [data?.items]);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = React.useMemo(
    () => items.slice((safePage - 1) * pageSize, safePage * pageSize),
    [items, safePage, pageSize]
  );

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, flowCode]);

  const handleOpenEdit = async (mitigationId: string) => {
    setLoadError(null);
    setDialogError(null);
    setLoadingId(mitigationId);
    try {
      const full = await catalogAbmRepo.getMitigation(mitigationId);
      setEditing(full);
    } catch (err) {
      setLoadError(errorMessage(err) ?? "Could not load mitigation details.");
    } finally {
      setLoadingId(null);
    }
  };

  const handleSave = async (values: CreateMitigationInput | UpdateMitigationInput) => {
    if (!editing) return;
    setDialogError(null);
    try {
      await updateMitigation.mutateAsync({
        id: editing.id,
        input: values as UpdateMitigationInput,
      });
      setEditing(null);
    } catch (err) {
      setDialogError(errorMessage(err) ?? "Could not update base cost.");
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--kma-border)] bg-[var(--kma-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--kma-border)] px-4 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-[var(--kma-fg)]">Costs overview</h2>
          <p className="mt-1 text-xs text-[var(--kma-muted)]">
            {isLoading
              ? "Loading base unit costs and per-barrier overrides…"
              : `${items.length} ${items.length === 1 ? "mitigation" : "mitigations"} · Base unit costs and per-barrier overrides`}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <FilterSelect
            value={flowCode}
            onChange={setFlowCode}
            options={flowFilterOptions}
            ariaLabel="Filter costs by flow code"
          />
          <div className="w-full sm:w-64">
            <SearchInput
              placeholder="Search costs..."
              aria-label="Search costs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {loadError ? (
        <div role="alert" className="border-b border-[var(--kma-border)] px-4 py-3 text-sm text-[var(--kma-danger)] sm:px-6">
          {loadError}
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--kma-border)] px-4 py-4 sm:px-6">
          <p className="text-sm text-[var(--kma-danger)]">Error loading costs: {error.message}</p>
          <Button type="button" variant="secondary" fullWidth={false} onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : null}

      {isLoading ? (
        <Loading text="Loading costs…" className="px-4 py-6 sm:px-6" />
      ) : items.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <p className="font-semibold">No cost entries found</p>
          <p className="mt-1 text-sm text-[var(--kma-muted)]">
            Create mitigations or adjust your filters.
          </p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-[var(--kma-border)]">
            {paginatedItems.map((item) => (
            <article
              key={item.mitigationId}
              data-testid={`cost-row-${item.mitigationId}`}
              className="space-y-2 px-4 py-4 transition-colors hover:bg-[var(--kma-subtle)] sm:px-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.code ? (
                      <span className="font-mono text-xs font-semibold text-[var(--kma-primary)]">
                        {item.code}
                      </span>
                    ) : null}
                    <Badge tone="neutral">
                      Used in {item.usageCount} {item.usageCount === 1 ? "barrier" : "barriers"}
                    </Badge>
                    {item.overrides.length > 0 ? (
                      <Badge tone="warning">
                        {item.overrides.length} {item.overrides.length === 1 ? "override" : "overrides"}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 break-words text-sm text-[var(--kma-fg)]">{item.statement}</p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right text-sm">
                    <p className="font-semibold tabular-nums text-[var(--kma-fg)]">
                      {formatCatalogCost(item.unitCost)}
                    </p>
                    {item.unit ? (
                      <p className="text-xs text-[var(--kma-muted)]">per {item.unit}</p>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth={false}
                    isLoading={loadingId === item.mitigationId}
                    onClick={() => void handleOpenEdit(item.mitigationId)}
                    aria-label={`Edit base cost for ${item.code || item.statement}`}
                    className="gap-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit cost</span>
                  </Button>
                </div>
              </div>

              {item.overrides.length > 0 ? (
                <ul className="mt-2 space-y-1 rounded border border-[var(--kma-border)] bg-[var(--kma-subtle)] px-3 py-2 text-xs">
                  {item.overrides.map((ov) => (
                    <li key={ov.barrierId} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong className="font-mono text-[var(--kma-fg)]">{ov.barrierCode}</strong>{" "}
                        <span className="text-[var(--kma-muted)]">({ov.flowCode})</span>
                      </span>
                      <span className="font-medium tabular-nums text-[var(--kma-fg)]">
                        {formatCatalogCost(ov.effectiveCost)}
                        {ov.effectiveUnit ? ` / ${ov.effectiveUnit}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))}
          </div>
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={items.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </>
      )}

      <MitigationDialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditing(null);
            setDialogError(null);
          }
        }}
        mitigation={editing}
        isSubmitting={updateMitigation.isPending}
        error={dialogError}
        onSubmit={handleSave}
      />
    </div>
  );
};

export default CostsTab;
