"use client";

import React from "react";
import type {
  CreateMitigationInput,
  Mitigation,
  UpdateMitigationInput,
} from "@entities/catalog/model/catalog-abm";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@shared/ui/modal";
import { Button, Input, Label, Textarea } from "@shared/ui/controls";
import { Loader2, X } from "lucide-react";

export const CATALOG_UNIT_OPTIONS = [
  { value: "ea.", label: "ea. (Each)" },
  { value: "LF", label: "LF (Linear feet)" },
  { value: "SF", label: "SF (Square feet)" },
  { value: "LS", label: "LS (Lump sum)" },
] as const;

export interface MitigationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mitigation?: Mitigation | null | undefined;
  isSubmitting?: boolean | undefined;
  error?: string | null | undefined;
  onSubmit: (
    values: CreateMitigationInput | UpdateMitigationInput
  ) => Promise<void> | void;
}

export function parseNullableCost(raw: string): { ok: true; value: number | null } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (trimmed === "") return { ok: true, value: null };
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { ok: false, error: "Unit cost must be a non-negative number or blank." };
  }
  return { ok: true, value: parsed };
}

export const MitigationDialog: React.FC<MitigationDialogProps> = ({
  open,
  onOpenChange,
  mitigation,
  isSubmitting = false,
  error,
  onSubmit,
}) => {
  const isEditing = Boolean(mitigation);
  const idPrefix = React.useId();

  const [code, setCode] = React.useState("");
  const [statement, setStatement] = React.useState("");
  const [unitCostRaw, setUnitCostRaw] = React.useState("");
  const [unit, setUnit] = React.useState("");
  const [validationError, setValidationError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setCode(mitigation?.code ?? "");
    setStatement(mitigation?.statement ?? "");
    setUnitCostRaw(mitigation?.unitCost !== null && mitigation?.unitCost !== undefined ? String(mitigation.unitCost) : "");
    setUnit(mitigation?.unit ?? "");
    setValidationError(null);
  }, [open, mitigation]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!statement.trim()) {
      setValidationError("Mitigation statement is required.");
      return;
    }
    const costResult = parseNullableCost(unitCostRaw);
    if (!costResult.ok) {
      setValidationError(costResult.error);
      return;
    }
    setValidationError(null);
    const base: CreateMitigationInput = {
      code: code.trim(),
      statement: statement.trim(),
      unitCost: costResult.value,
      unit: unit.trim(),
    };
    if (mitigation) {
      await onSubmit({ ...base, expectedRevision: mitigation.revision });
    } else {
      await onSubmit(base);
    }
  };

  const displayError = validationError ?? error;

  return (
    <Modal open={open} onOpenChange={(next) => { if (!isSubmitting) onOpenChange(next); }}>
      <ModalContent className="max-w-lg p-6">
        <ModalHeader className="flex items-start justify-between gap-3">
          <div>
            <ModalTitle>{isEditing ? "Edit mitigation" : "Create mitigation"}</ModalTitle>
            <ModalDescription className="mt-1">
              {isEditing
                ? "Changes to base cost take effect immediately on new enrichments and cost refreshes."
                : "Define a reusable mitigation with its base unit cost and unit."}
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor={`${idPrefix}-code`}>Code</Label>
              <Input
                id={`${idPrefix}-code`}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. D-M03"
                disabled={isSubmitting}
              />
            </div>
            <div>
              <Label htmlFor={`${idPrefix}-unit`}>Unit</Label>
              <select
                id={`${idPrefix}-unit`}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                disabled={isSubmitting}
                className="kma-field min-h-10 w-full rounded border border-[var(--kma-border)] bg-[var(--kma-surface)] px-2.5 text-sm text-[var(--kma-fg)]"
              >
                <option value="">Default (EA)</option>
                {unit && !CATALOG_UNIT_OPTIONS.some((opt) => opt.value === unit) ? (
                  <option value={unit}>{unit}</option>
                ) : null}
                {CATALOG_UNIT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor={`${idPrefix}-cost`}>Base unit cost (USD)</Label>
            <Input
              id={`${idPrefix}-cost`}
              type="number"
              min="0"
              step="0.01"
              value={unitCostRaw}
              onChange={(e) => {
                setUnitCostRaw(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Leave blank if unpriced"
              disabled={isSubmitting}
            />
          </div>

          <div>
            <Label htmlFor={`${idPrefix}-statement`}>Proposed mitigation</Label>
            <Textarea
              id={`${idPrefix}-statement`}
              value={statement}
              onChange={(e) => {
                setStatement(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Describe the proposed remediation..."
              rows={3}
              required
              disabled={isSubmitting}
            />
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
              ) : isEditing ? "Save changes" : "Create mitigation"}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
};

export default MitigationDialog;
