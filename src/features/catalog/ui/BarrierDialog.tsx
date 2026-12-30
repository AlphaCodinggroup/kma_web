"use client";

import React from "react";
import type {
  Barrier,
  CreateBarrierInput,
  Mitigation,
  MitigationRefInput,
  UpdateBarrierInput,
} from "@entities/catalog/model/catalog-abm";
import { CATALOG_UNIT_OPTIONS, parseNullableCost } from "./MitigationDialog";
import { formatCatalogCost } from "./MitigationsTab";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@shared/ui/modal";
import { Button, Input, Label, Textarea } from "@shared/ui/controls";
import { Loader2, Plus, Trash2, X } from "lucide-react";

export interface FlowCodeOption {
  code: string;
  label: string;
}

export function buildFlowCodeOptions(
  flows: ReadonlyArray<{ code?: string | undefined; title?: string | undefined }>
): FlowCodeOption[] {
  const byCode = new Map<string, string>();
  for (const flow of flows) {
    const code = flow.code?.trim();
    if (!code || byCode.has(code)) continue;
    const title = flow.title?.trim();
    byCode.set(code, title ? `${code} — ${title}` : code);
  }
  return Array.from(byCode.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, label]) => ({ code, label }));
}

export interface BarrierDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  barrier?: Barrier | null | undefined;
  mitigationsCatalog: Mitigation[];
  flowOptions?: readonly FlowCodeOption[] | undefined;
  flowsLoading?: boolean | undefined;
  mitigationsLoading?: boolean | undefined;
  isSubmitting?: boolean | undefined;
  error?: string | null | undefined;
  onSubmit: (values: CreateBarrierInput | UpdateBarrierInput) => Promise<void> | void;
}

interface DraftMitigationRow {
  mitigationId: string;
  costOverrideRaw: string;
  unitOverride: string;
}

export const BarrierDialog: React.FC<BarrierDialogProps> = ({
  open,
  onOpenChange,
  barrier,
  mitigationsCatalog,
  flowOptions = [],
  flowsLoading = false,
  mitigationsLoading = false,
  isSubmitting = false,
  error,
  onSubmit,
}) => {
  const isEditing = Boolean(barrier);
  const idPrefix = React.useId();

  const [code, setCode] = React.useState("");
  const [flowCode, setFlowCode] = React.useState("");
  const [statement, setStatement] = React.useState("");
  const [adasReference, setAdasReference] = React.useState("");
  const [rows, setRows] = React.useState<DraftMitigationRow[]>([]);
  const [validationError, setValidationError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setCode(barrier?.code ?? "");
    setFlowCode(barrier?.flowCode ?? "");
    setStatement(barrier?.statement ?? "");
    setAdasReference(barrier?.adasReference ?? "");
    setRows(
      (barrier?.mitigations ?? []).map((m) => ({
        mitigationId: m.mitigationId,
        costOverrideRaw: m.costOverride !== null && m.costOverride !== undefined ? String(m.costOverride) : "",
        unitOverride: m.unitOverride ?? "",
      }))
    );
    setValidationError(null);
  }, [open, barrier]);

  const mitigationsById = React.useMemo(() => {
    const map = new Map<string, Mitigation>();
    mitigationsCatalog.forEach((m) => map.set(m.id, m));
    return map;
  }, [mitigationsCatalog]);

  const addRow = () => {
    setRows((prev) => [...prev, { mitigationId: "", costOverrideRaw: "", unitOverride: "" }]);
  };

  const updateRow = (index: number, patch: Partial<DraftMitigationRow>) => {
    setRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  };

  const removeRow = (index: number) => {
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!code.trim()) {
      setValidationError("Barrier code is required.");
      return;
    }
    if (!flowCode.trim()) {
      setValidationError("Flow code is required.");
      return;
    }
    if (!statement.trim()) {
      setValidationError("Barrier statement is required.");
      return;
    }

    const mitigations: MitigationRefInput[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row.mitigationId) {
        setValidationError(`Select a mitigation for row ${i + 1}.`);
        return;
      }
      if (seen.has(row.mitigationId)) {
        setValidationError("Each mitigation can only be linked once per barrier.");
        return;
      }
      seen.add(row.mitigationId);
      const costRes = parseNullableCost(row.costOverrideRaw);
      if (!costRes.ok) {
        setValidationError(`Row ${i + 1}: ${costRes.error}`);
        return;
      }
      mitigations.push({
        mitigationId: row.mitigationId,
        costOverride: costRes.value,
        unitOverride: row.unitOverride.trim(),
      });
    }

    setValidationError(null);
    const base: CreateBarrierInput = {
      code: code.trim(),
      flowCode: flowCode.trim(),
      statement: statement.trim(),
      adasReference: adasReference.trim(),
      mitigations,
    };
    if (barrier) {
      await onSubmit({ ...base, expectedRevision: barrier.revision });
    } else {
      await onSubmit(base);
    }
  };

  const displayError = validationError ?? error;

  return (
    <Modal open={open} onOpenChange={(next) => { if (!isSubmitting) onOpenChange(next); }}>
      <ModalContent className="max-h-[90vh] max-w-2xl overflow-y-auto p-6">
        <ModalHeader className="flex items-start justify-between gap-3">
          <div>
            <ModalTitle>{isEditing ? "Edit barrier" : "Create barrier"}</ModalTitle>
            <ModalDescription className="mt-1">
              Link reusable mitigations and optionally override their base cost or unit for this barrier.
            </ModalDescription>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            aria-label="Close dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded text-[var(--kma-muted)] hover:bg-[var(--kma-subtle)] hover:text-[var(--kma-fg)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </ModalHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor={`${idPrefix}-code`}>Code</Label>
              <Input
                id={`${idPrefix}-code`}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. D-B03"
                required
                disabled={isSubmitting}
              />
            </div>
            <div>
              <Label htmlFor={`${idPrefix}-flow-code`}>Flow</Label>
              <select
                id={`${idPrefix}-flow-code`}
                aria-label="Flow code"
                value={flowCode}
                onChange={(e) => setFlowCode(e.target.value)}
                required
                disabled={isSubmitting}
                className="kma-field min-h-10 w-full rounded border border-[var(--kma-border)] bg-[var(--kma-surface)] px-2.5 text-sm text-[var(--kma-fg)]"
              >
                <option value="">
                  {flowsLoading && flowOptions.length === 0 ? "Loading flows…" : "Select flow…"}
                </option>
                {flowCode && !flowOptions.some((opt) => opt.code === flowCode) ? (
                  <option value={flowCode}>{flowCode} (unlisted)</option>
                ) : null}
                {flowOptions.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor={`${idPrefix}-adas`}>ADAS reference</Label>
              <Input
                id={`${idPrefix}-adas`}
                value={adasReference}
                onChange={(e) => setAdasReference(e.target.value)}
                placeholder="e.g. 2010 ADAS 404.2.3"
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div>
            <Label htmlFor={`${idPrefix}-statement`}>Barrier statement</Label>
            <Textarea
              id={`${idPrefix}-statement`}
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              placeholder="Describe the accessibility barrier..."
              rows={3}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-3 rounded-lg border border-[var(--kma-border)] bg-[var(--kma-subtle)] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--kma-fg)]">Linked mitigations</h3>
                <p className="text-xs text-[var(--kma-muted)]">
                  Leave override blank to inherit the mitigation&apos;s base cost and unit.
                </p>
              </div>
              <Button type="button" variant="secondary" fullWidth={false} onClick={addRow} disabled={isSubmitting} className="gap-1.5">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add mitigation</span>
              </Button>
            </div>

            {rows.length === 0 ? (
              <p className="text-xs text-[var(--kma-muted)]">No mitigations linked yet.</p>
            ) : (
              <div className="space-y-3">
                {rows.map((row, index) => {
                  const selected = mitigationsById.get(row.mitigationId);
                  return (
                    <div
                      key={index}
                      className="grid gap-2 rounded border border-[var(--kma-border)] bg-[var(--kma-surface)] p-3 sm:grid-cols-[minmax(0,1fr)_8rem_7rem_2.5rem]"
                    >
                      <div>
                        <Label htmlFor={`${idPrefix}-mit-${index}`} className="text-xs">Mitigation</Label>
                        <select
                          id={`${idPrefix}-mit-${index}`}
                          aria-label={`Mitigation ${index + 1}`}
                          value={row.mitigationId}
                          onChange={(e) => updateRow(index, { mitigationId: e.target.value })}
                          disabled={isSubmitting}
                          className="kma-field min-h-10 w-full rounded border border-[var(--kma-border)] bg-[var(--kma-surface)] px-2.5 text-sm text-[var(--kma-fg)]"
                        >
                          <option value="">
                            {mitigationsLoading && mitigationsCatalog.length === 0
                              ? "Loading mitigations…"
                              : "Select mitigation…"}
                          </option>
                          {mitigationsCatalog
                            .filter((m) => m.status === "active" || m.id === row.mitigationId)
                            .map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.code ? `${m.code} — ` : ""}
                                {m.statement.slice(0, 60)}
                                {m.status === "archived" ? " (Archived)" : ""}
                              </option>
                            ))}
                        </select>
                        {selected ? (
                          <p className="mt-1 text-xs text-[var(--kma-muted)]">
                            Base: {formatCatalogCost(selected.unitCost)} {selected.unit ? `/ ${selected.unit}` : ""}
                          </p>
                        ) : null}
                      </div>
                      <div>
                        <Label htmlFor={`${idPrefix}-cost-${index}`} className="text-xs">Cost override</Label>
                        <Input
                          id={`${idPrefix}-cost-${index}`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={row.costOverrideRaw}
                          onChange={(e) => updateRow(index, { costOverrideRaw: e.target.value })}
                          placeholder="Inherit"
                          disabled={isSubmitting}
                        />
                      </div>
                      <div>
                        <Label htmlFor={`${idPrefix}-unit-${index}`} className="text-xs">Unit override</Label>
                        <select
                          id={`${idPrefix}-unit-${index}`}
                          value={row.unitOverride}
                          onChange={(e) => updateRow(index, { unitOverride: e.target.value })}
                          disabled={isSubmitting}
                          className="kma-field min-h-10 w-full rounded border border-[var(--kma-border)] bg-[var(--kma-surface)] px-2 text-sm text-[var(--kma-fg)]"
                        >
                          <option value="">Inherit</option>
                          {row.unitOverride && !CATALOG_UNIT_OPTIONS.some((opt) => opt.value === row.unitOverride) ? (
                            <option value={row.unitOverride}>{row.unitOverride}</option>
                          ) : null}
                          {CATALOG_UNIT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-end justify-end">
                        <button
                          type="button"
                          onClick={() => removeRow(index)}
                          disabled={isSubmitting}
                          aria-label={`Remove mitigation ${index + 1}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded text-[var(--kma-muted)] hover:bg-[color-mix(in_srgb,var(--kma-danger)_10%,transparent)] hover:text-[var(--kma-danger)]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {displayError ? (
            <p role="alert" className="text-sm text-[var(--kma-danger)]">
              {displayError}
            </p>
          ) : null}

          <ModalFooter className="pt-2">
            <Button type="button" variant="secondary" fullWidth={false} onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" fullWidth={false} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : isEditing ? "Save changes" : "Create barrier"}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
};

export default BarrierDialog;
