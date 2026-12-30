"use client";

import React from "react";
import type {
  Barrier,
  CreateBarrierInput,
  UpdateBarrierInput,
} from "@entities/catalog/model/catalog-abm";
import {
  useArchiveBarrier,
  useBarriersQuery,
  useCreateBarrier,
  useMitigationsQuery,
  useRestoreBarrier,
  useUpdateBarrier,
} from "../lib/hooks/useCatalogAbm";
import { BarrierDialog, buildFlowCodeOptions } from "./BarrierDialog";
import { formatCatalogCost } from "./MitigationsTab";
import { useFlowsQuery } from "@features/flows/lib/useFlowsQuery";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/controls";
import SearchInput from "@shared/ui/search-input";
import { FilterSelect, type FilterOption } from "@shared/ui/filter-select";
import { Loading } from "@shared/ui/Loading";
import Pagination from "@shared/ui/Pagination";
import ConfirmDialog from "@shared/ui/confirm-dialog";
import { Archive, Pencil, Plus, RotateCcw } from "lucide-react";
import { errorMessage } from "@shared/lib/error-message";

const DEFAULT_PAGE_SIZE = 25;

interface BarriersListProps {
  items: readonly Barrier[];
  onEdit: (barrier: Barrier) => void;
  onRequestStatus: (barrier: Barrier) => void;
}

/** Lista memoizada para que abrir o cerrar el modal no re-renderice todas las filas */
const BarriersList = React.memo<BarriersListProps>(function BarriersList({
  items,
  onEdit,
  onRequestStatus,
}) {
  return (
    <div className="divide-y divide-[var(--kma-border)]">
      {items.map((b) => (
        <article
          key={b.id}
          data-testid={`barrier-row-${b.id}`}
          className="grid gap-4 px-4 py-4 transition-colors hover:bg-[var(--kma-subtle)] sm:items-center sm:px-6 lg:grid-cols-[minmax(0,1fr)_10rem_7rem]"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-[var(--kma-primary)]">
                {b.code}
              </span>
              <Badge tone="info">{b.flowCode}</Badge>
              <Badge tone={b.status === "active" ? "success" : "neutral"}>
                {b.status === "active" ? "Active" : "Archived"}
              </Badge>
              {b.adasReference ? (
                <span className="text-xs text-[var(--kma-muted)]">{b.adasReference}</span>
              ) : null}
            </div>
            <p className="mt-1 break-words text-sm text-[var(--kma-fg)]">{b.statement}</p>
            {b.mitigations.length > 0 ? (
              <p className="mt-1 text-xs text-[var(--kma-muted)]">
                Mitigations:{" "}
                {b.mitigations.map((m) => m.code || m.mitigationId).join(", ")}
              </p>
            ) : null}
          </div>

          <div className="text-sm">
            <p className="font-semibold tabular-nums text-[var(--kma-fg)]">
              {formatCatalogCost(b.estimatedCost)}
            </p>
            <p className="text-xs text-[var(--kma-muted)]">
              {b.mitigations.length} {b.mitigations.length === 1 ? "mitigation" : "mitigations"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1 lg:justify-end">
            <button
              type="button"
              onClick={() => onEdit(b)}
              aria-label={`Edit barrier ${b.code}`}
              title="Edit barrier"
              className="inline-flex h-10 w-10 items-center justify-center rounded text-[var(--kma-muted)] hover:bg-[var(--kma-subtle)] hover:text-[var(--kma-fg)]"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onRequestStatus(b)}
              aria-label={
                b.status === "active"
                  ? `Archive barrier ${b.code}`
                  : `Restore barrier ${b.code}`
              }
              title={b.status === "active" ? "Archive barrier" : "Restore barrier"}
              className="inline-flex h-10 w-10 items-center justify-center rounded text-[var(--kma-muted)] hover:bg-[var(--kma-subtle)] hover:text-[var(--kma-fg)]"
            >
              {b.status === "active" ? (
                <Archive className="h-4 w-4" aria-hidden="true" />
              ) : (
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </article>
      ))}
    </div>
  );
});

const STATUS_OPTIONS: readonly FilterOption[] = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All statuses" },
];

export const BarriersTab: React.FC = () => {
  const [search, setSearch] = React.useState("");
  const [flowCode, setFlowCode] = React.useState("");
  const [status, setStatus] = React.useState("active");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(DEFAULT_PAGE_SIZE);

  const { data, isLoading, error, refetch } = useBarriersQuery({
    flowCode: flowCode.trim() || undefined,
    status: status === "all" ? "all" : status,
    q: search.trim() || undefined,
  });
  const { data: mitigationsData, isLoading: isMitigationsLoading } = useMitigationsQuery({
    status: "all",
  });
  const { data: flowsData, isLoading: isFlowsLoading } = useFlowsQuery(true);
  const flowOptions = React.useMemo(
    () => buildFlowCodeOptions(flowsData?.flows ?? []),
    [flowsData?.flows]
  );
  const flowFilterOptions = React.useMemo<readonly FilterOption[]>(
    () => [{ value: "", label: "All flows" }, ...flowOptions.map((opt) => ({ value: opt.code, label: opt.label }))],
    [flowOptions]
  );

  const createBarrier = useCreateBarrier();
  const updateBarrier = useUpdateBarrier();
  const archiveBarrier = useArchiveBarrier();
  const restoreBarrier = useRestoreBarrier();

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Barrier | null>(null);
  const [dialogError, setDialogError] = React.useState<string | null>(null);

  const [confirmTarget, setConfirmTarget] = React.useState<{
    barrier: Barrier;
    action: "archive" | "restore";
  } | null>(null);
  const [confirmError, setConfirmError] = React.useState<string | null>(null);

  const items = React.useMemo(() => data?.items ?? [], [data?.items]);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = React.useMemo(
    () => items.slice((safePage - 1) * pageSize, safePage * pageSize),
    [items, safePage, pageSize]
  );

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, flowCode, status]);

  const handleEdit = React.useCallback((barrier: Barrier) => {
    setEditing(barrier);
    setDialogError(null);
    setDialogOpen(true);
  }, []);

  const handleRequestStatus = React.useCallback((barrier: Barrier) => {
    setConfirmError(null);
    setConfirmTarget({
      barrier,
      action: barrier.status === "active" ? "archive" : "restore",
    });
  }, []);

  const handleSave = async (values: CreateBarrierInput | UpdateBarrierInput) => {
    setDialogError(null);
    try {
      if (editing) {
        await updateBarrier.mutateAsync({
          id: editing.id,
          input: values as UpdateBarrierInput,
        });
      } else {
        await createBarrier.mutateAsync(values as CreateBarrierInput);
      }
      setDialogOpen(false);
      setEditing(null);
    } catch (err) {
      setDialogError(errorMessage(err) ?? "Could not save barrier.");
    }
  };

  const handleConfirmStatus = async () => {
    if (!confirmTarget) return;
    setConfirmError(null);
    try {
      if (confirmTarget.action === "archive") {
        await archiveBarrier.mutateAsync({
          id: confirmTarget.barrier.id,
          expectedRevision: confirmTarget.barrier.revision,
        });
      } else {
        await restoreBarrier.mutateAsync({
          id: confirmTarget.barrier.id,
          expectedRevision: confirmTarget.barrier.revision,
        });
      }
      setConfirmTarget(null);
    } catch (err) {
      setConfirmError(errorMessage(err) ?? "Could not update barrier status.");
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--kma-border)] bg-[var(--kma-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--kma-border)] px-4 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-[var(--kma-fg)]">Barriers</h2>
          <p className="mt-1 text-xs text-[var(--kma-muted)]">
            {isLoading ? "Loading…" : `${items.length} ${items.length === 1 ? "barrier" : "barriers"}`}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <FilterSelect
            value={flowCode}
            onChange={setFlowCode}
            options={flowFilterOptions}
            ariaLabel="Filter barriers by flow code"
          />
          <FilterSelect
            value={status}
            onChange={setStatus}
            options={STATUS_OPTIONS}
            ariaLabel="Filter barriers by status"
          />
          <div className="w-full sm:w-56">
            <SearchInput
              placeholder="Search barriers..."
              aria-label="Search barriers"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button
            type="button"
            fullWidth={false}
            disabled={dialogOpen}
            onClick={() => {
              setEditing(null);
              setDialogError(null);
              setDialogOpen(true);
            }}
            className="gap-2 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Barrier</span>
          </Button>
        </div>
      </div>

      {error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--kma-border)] px-4 py-4 sm:px-6">
          <p className="text-sm text-[var(--kma-danger)]">Error loading barriers: {error.message}</p>
          <Button type="button" variant="secondary" fullWidth={false} onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : null}

      {isLoading ? (
        <Loading text="Loading barriers…" className="px-4 py-6 sm:px-6" />
      ) : items.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <p className="font-semibold">No barriers found</p>
          <p className="mt-1 text-sm text-[var(--kma-muted)]">
            Create a barrier or adjust your filters.
          </p>
        </div>
      ) : (
        <>
          <BarriersList
            items={paginatedItems}
            onEdit={handleEdit}
            onRequestStatus={handleRequestStatus}
          />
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

      <BarrierDialog
        open={dialogOpen}
        onOpenChange={(next) => {
          setDialogOpen(next);
          if (!next) {
            setEditing(null);
            setDialogError(null);
          }
        }}
        barrier={editing}
        mitigationsCatalog={mitigationsData?.items ?? []}
        flowOptions={flowOptions}
        flowsLoading={isFlowsLoading}
        mitigationsLoading={isMitigationsLoading}
        isSubmitting={createBarrier.isPending || updateBarrier.isPending}
        error={dialogError}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmTarget(null);
            setConfirmError(null);
          }
        }}
        title={
          confirmTarget?.action === "archive"
            ? `Archive barrier ${confirmTarget.barrier.code}?`
            : `Restore barrier ${confirmTarget?.barrier.code ?? ""}?`
        }
        description={
          confirmTarget?.action === "archive"
            ? "Archived barriers are hidden from flow selectors but preserved for existing audits."
            : "This barrier will become active again."
        }
        confirmLabel={confirmTarget?.action === "archive" ? "Archive" : "Restore"}
        onConfirm={handleConfirmStatus}
        loading={archiveBarrier.isPending || restoreBarrier.isPending}
        error={confirmError}
      />
    </div>
  );
};

export default BarriersTab;
