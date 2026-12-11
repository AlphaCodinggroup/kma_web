import { describe, expect, it } from "vitest";
import {
  canCommentAudit,
  canEditAuditAnswers,
  canReviewAudit,
  canReviewReport,
  canViewAudit,
  isOwningAuditor,
  isQcManagerRole,
} from "../audit-permissions";

  describe("audit permissions by role", () => {
    const admin = { id: "u-admin", role: "admin" as const };
    const qc = { id: "u-qc", role: "qc" as const };
    const auditor = { id: "u-aud", role: "auditor" as const };
    const viewer = { id: "u-view", role: "viewer" as const };

    it("identifies QC Manager and owning auditor roles", () => {
      expect(isQcManagerRole(qc)).toBe(true);
      expect(isQcManagerRole({ id: "u-2", role: "qc_manager" as never })).toBe(true);
      expect(isQcManagerRole(auditor)).toBe(false);
      expect(isOwningAuditor(auditor, "u-aud")).toBe(true);
      expect(isOwningAuditor(auditor, "other")).toBe(false);
    });

    it("allows Admin and QC Manager to view any audit, and Auditor only assigned/own audits", () => {
      expect(canViewAudit(true, admin, "other")).toBe(true);
      expect(canViewAudit(false, qc, "other")).toBe(true);
      expect(canViewAudit(false, auditor, "u-aud")).toBe(true);
      expect(canViewAudit(false, auditor, "other")).toBe(false);
      expect(canViewAudit(false, viewer, "u-view")).toBe(false);
    });

    it("allows editing audit answers only for Admin and owning Auditor, never QC Manager", () => {
      expect(canEditAuditAnswers(true, admin, "other")).toBe(true);
      expect(canEditAuditAnswers(false, auditor, "u-aud")).toBe(true);
      expect(canEditAuditAnswers(false, auditor, "other")).toBe(false);
      expect(canEditAuditAnswers(false, qc, "u-qc")).toBe(false);
    });

    it("restricts report review to Admin only", () => {
      expect(canReviewReport(true)).toBe(true);
      expect(canReviewReport(false)).toBe(false);
      expect(canReviewAudit(true, admin, "other")).toBe(true);
      expect(canReviewAudit(false, auditor, "u-aud")).toBe(false);
      expect(canReviewAudit(false, qc, "other")).toBe(false);
    });

    it("allows commenting for Admin and QC Manager only", () => {
      expect(canCommentAudit(true, admin)).toBe(true);
      expect(canCommentAudit(false, qc)).toBe(true);
      expect(canCommentAudit(false, auditor)).toBe(false);
      expect(canCommentAudit(false, viewer)).toBe(false);
    });
  });
