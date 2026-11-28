export interface AnswerItemUpdate {
  step_id: string;
  type?: string;
  answer?: string;
  values?: Record<string, unknown>;
}

export type UpdateAuditAnswerInput =
  | { auditId: string; answers: AnswerItemUpdate[]; recalculate?: never }
  | { auditId: string; recalculate: true; answers?: never };

export interface AuditAnswerUpdateResult {
  audit_id: string;
  status: string;
  message: string;
  recalculation_id?: string;
}
