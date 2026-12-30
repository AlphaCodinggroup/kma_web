"use client";

import React from "react";
import type {
  CreateMitigationInput,
  Mitigation,
  UpdateMitigationInput,
} from "@entities/catalog/model/catalog-abm";
import {
  useArchiveMitigation,
  useCreateMitigation,
  useMitigationsQuery,
  useMitigationUsageQuery,
  useRestoreMitigation,
  useUpdateMitigation,
} from "../lib/hooks/useCatalogAbm";
import { MitigationDialog } from "./MitigationDialog";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/controls";
import SearchInput from "@shared/ui/search-input";
import { FilterSelect, type FilterOption } from "@shared/ui/filter-select";
import { Loading } from "@shared/ui/Loading";
import Pagination from "@shared/ui/Pagination";
import ConfirmDialog from "@shared/ui/confirm-dialog";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@shared/ui/modal";
import { Archive, Link2, Pencil, Plus, RotateCcw } from "lucide-react";
import { PublicEnv } from "@shared/config/env";
import { errorMessage } from "@shared/lib/error-message";

const STATUS_OPTIONS: readonly FilterOption[] = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All statuses" },
];

export function formatCatalogCost(cost: number | null | undefined): string {
  if (cost === null || cost === undefined) return "Unpriced";
  return new Intl.NumberFormat(PublicEnv.locale, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(cost);
}

const DEFAULT_PAGE_SIZE = 25;

interface MitigationsListProps {
  items: readonly Mitigation[];
  onViewUsage: (mitigation: Mitigation) => void;
  onEdit: (mitigation: Mitigation) => void;
  onRequestStatus: (mitigation: Mitigation) => void;
}

/** Lista memoizada para evitar re-renderizar filas al abrir modales */
const MitigationsList = React.memo<MitigationsListProps>(function MitigationsList({
  items,
  onViewUsage,
  onEdit,
  onRequestStatus,
}) {
  return (
    <div className="divide-y divide-[var(--kma-border)]">
      {items.map((m) => (
        <article
          key={m.id}
          data-testid={`mitigation-row-${m.id}`}
          className="grid gap-4 px-4 py-4 transition-colors hover:bg-[var(--kma-subtle)] sm:items-center sm:px-6 lg:grid-cols-[minmax(0,1fr)_11rem_9rem]"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {m.code ? (
                <span className="font-mono text-xs font-semibold text-[var(--kma-primary)]">
                  {m.code}
                </span>
              ) : null}
              <Badge tone={m.status === "active" ? "success" : "neutral"}>
                {m.status === "active" ? "Active" : "Archived"}
              </Badge>
            </div>
            <p className="mt-1 break-words text-sm text-[var(--kma-fg)]">{m.statement}</p>
          </div>

          <div className="text-sm">
            <p className="font-semibold tabular-nums text-[var(--kma-fg)]">
              {formatCatalogCost(m.unitCost)}
            </p>
            {m.unit ? <p className="text-xs text-[var(--kma-muted)]">per {m.unit}</p> : null}
          </div>

          <div className="flex shrink-0 items-center gap-1 lg:justify-end">
            <button
              type="button"
              onClick={() => onViewUsage(m)}
              aria-label={`View usage for ${m.code || m.statement}`}
              title="View barriers using this mitigation"
              className="inline-flex h-10 w-10 items-center justify-center rounded text-[var(--kma-muted)] hover:bg-[var(--kma-subtle)] hover:text-[var(--kma-fg)]"
            >
              <Link2 className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onEdit(m)}
              aria-label={`Edit mitigation ${m.code || m.statement}`}
              title="Edit mitigation"
              className="inline-flex h-10 w-10 items-center justify-center rounded text-[var(--kma-muted)] hover:bg-[var(--kma-subtle)] hover:text-[var(--kma-fg)]"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onRequestStatus(m)}
              aria-label={
                m.status === "active"
                  ? `Archive mitigation ${m.code || m.statement}`
                  : `Restore mitigation ${m.code || m.statement}`
              }
              title={m.status === "active" ? "Archive mitigation" : "Restore mitigation"}
              className="inline-flex h-10 w-10 items-center justify-center rounded text-[var(--kma-muted)] hover:bg-[var(--kma-subtle)] hover:text-[var(--kma-fg)]"
            >
              {m.status === "active" ? (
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

export const MitigationsTab: React.FC = () => {
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("active");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(DEFAULT_PAGE_SIZE);
  const { data, isLoading, error, refetch } = useMitigationsQuery({
    status: status === "all" ? "all" : status,
    q: search.trim() || undefined,
  });

  const createMitigation = useCreateMitigation();
  const updateMitigation = useUpdateMitigation();
  const archiveMitigation = useArchiveMitigation();
  const restoreMitigation = useRestoreMitigation();

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Mitigation | null>(null);
  const [dialogError, setDialogError] = React.useState<string | null>(null);

  const [confirmTarget, setConfirmTarget] = React.useState<{
    mitigation: Mitigation;
    action: "archive" | "restore";
  } | null>(null);
  const [confirmError, setConfirmError] = React.useState<string | null>(null);

  const [usageTarget, setUsageTarget] = React.useState<Mitigation | null>(null);
  const usageQuery = useMitigationUsageQuery(usageTarget?.id ?? null, Boolean(usageTarget));

  const items = React.useMemo(() => data?.items ?? [], [data?.items]);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = React.useMemo(
    () => items.slice((safePage - 1) * pageSize, safePage * pageSize),
    [items, safePage, pageSize]
  );

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, status]);

  const handleViewUsage = React.useCallback((mitigation: Mitigation) => {
    setUsageTarget(mitigation);
  }, []);

  const handleEdit = React.useCallback((mitigation: Mitigation) => {
    setEditing(mitigation);
    setDialogError(null);
    setDialogOpen(true);
  }, []);

  const handleRequestStatus = React.useCallback((mitigation: Mitigation) => {
    setConfirmError(null);
    setConfirmTarget({
      mitigation,
      action: mitigation.status === "active" ? "archive" : "restore",
    });
  }, []);

  const handleSave = async (values: CreateMitigationInput | UpdateMitigationInput) => {
    setDialogError(null);
    try {
      if (editing) {
        await updateMitigation.mutateAsync({
          id: editing.id,
          input: values as UpdateMitigationInput,
        });
      } else {
        await createMitigation.mutateAsync(values as CreateMitigationInput);
      }
      setDialogOpen(false);
      setEditing(null);
    } catch (err) {
      setDialogError(errorMessage(err) ?? "Could not save mitigation.");
    }
  };

  const handleConfirmStatus = async () => {
    if (!confirmTarget) return;
    setConfirmError(null);
    try {
      if (confirmTarget.action === "archive") {
        await archiveMitigation.mutateAsync({
          id: confirmTarget.mitigation.id,
          expectedRevision: confirmTarget.mitigation.revision,
        });
      } else {
        await restoreMitigation.mutateAsync({
          id: confirmTarget.mitigation.id,
          expectedRevision: confirmTarget.mitigation.revision,
        });
      }
      setConfirmTarget(null);
    } catch (err) {
      setConfirmError(errorMessage(err) ?? "Could not update mitigation status.");
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--kma-border)] bg-[var(--kma-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--kma-border)] px-4 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-[var(--kma-fg)]">Mitigations</h2>
          <p className="mt-1 text-xs text-[var(--kma-muted)]">
            {isLoading ? "Loading…" : `${items.length} ${items.length === 1 ? "mitigation" : "mitigations"}`}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <FilterSelect
            value={status}
            onChange={setStatus}
            options={STATUS_OPTIONS}
            ariaLabel="Filter mitigations by status"
          />
          <div className="w-full sm:w-64">
            <SearchInput
              placeholder="Search mitigations..."
              aria-label="Search mitigations"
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
            <span>New Mitigation</span>
          </Button>
        </div>
      </div>

      {error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--kma-border)] px-4 py-4 sm:px-6">
          <p className="text-sm text-[var(--kma-danger)]">Error loading mitigations: {error.message}</p>
          <Button type="button" variant="secondary" fullWidth={false} onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : null}

      {isLoading ? (
        <Loading text="Loading mitigations…" className="px-4 py-6 sm:px-6" />
      ) : items.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <p className="font-semibold">No mitigations found</p>
          <p className="mt-1 text-sm text-[var(--kma-muted)]">
            Create a mitigation or adjust your filters.
          </p>
        </div>
      ) : (
        <>
          <MitigationsList
            items={paginatedItems}
            onViewUsage={handleViewUsage}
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

      <MitigationDialog
        open={dialogOpen}
        onOpenChange={(next) => {
          setDialogOpen(next);
          if (!next) {
            setEditing(null);
            setDialogError(null);
          }
        }}
        mitigation={editing}
        isSubmitting={createMitigation.isPending || updateMitigation.isPending}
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
            ? `Archive ${confirmTarget.mitigation.code || "mitigation"}?`
            : `Restore ${confirmTarget?.mitigation.code || "mitigation"}?`
        }
        description={
          confirmTarget?.action === "archive"
            ? "Archived mitigations cannot be linked to new barriers. If any active barrier still references it, archiving will be blocked."
            : "This mitigation will become active again."
        }
        confirmLabel={confirmTarget?.action === "archive" ? "Archive" : "Restore"}
        onConfirm={handleConfirmStatus}
        loading={archiveMitigation.isPending || restoreMitigation.isPending}
        error={confirmError}
      />

      <Modal open={usageTarget !== null} onOpenChange={(open) => { if (!open) setUsageTarget(null); }}>
        <ModalContent className="max-w-lg p-6">
          <ModalHeader>
            <ModalTitle>Barriers using {usageTarget?.code || "this mitigation"}</ModalTitle>
            <ModalDescription className="mt-1">
              {usageTarget?.statement}
            </ModalDescription>
          </ModalHeader>
          <div className="mt-4 max-h-72 overflow-y-auto">
            {usageQuery.isLoading ? (
              <Loading text="Checking references…" />
            ) : usageQuery.isError ? (
              <p role="alert" className="text-sm text-[var(--kma-danger)]">
                Could not load barrier usage.
              </p>
            ) : (usageQuery.data?.items.length ?? 0) === 0 ? (
              <p className="text-sm text-[var(--kma-muted)]">
                No barriers currently reference this mitigation.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--kma-border)] rounded border border-[var(--kma-border)]">
                {usageQuery.data!.items.map((b) => (
                  <li key={b.id} className="px-3 py-2.5 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--kma-primary)]">
                        {b.code}
                      </span>
                      <span className="text-xs text-[var(--kma-muted)]">{b.flowCode}</span>
                      <Badge tone={b.status === "active" ? "success" : "neutral"}>
                        {b.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--kma-muted)]">{b.statement}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <ModalFooter className="mt-4">
            <Button type="button" variant="secondary" fullWidth={false} onClick={() => setUsageTarget(null)}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
};

export default MitigationsTab;
