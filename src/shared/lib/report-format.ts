/**
 * Formatos del PDF del reporte, copiados de reports-worker
 * (pdf_service.go y report_formatter_service.go) para que la vista previa
 * muestre exactamente lo que se va a imprimir.
 */

export const MAX_REPORT_PHOTOS = 3;

/** Importe con 2 decimales y separador de miles; ".00" se omite. */
export function formatReportAmount(amount: number): string {
  const [intPart = "0", decPart = "00"] = amount.toFixed(2).split(".");
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decPart === "00" ? withCommas : `${withCommas}.${decPart}`;
}

export const formatReportCurrency = (amount: number) =>
  `$${formatReportAmount(amount)}`;

/** Unidad en mayúsculas y sin punto final ("ea." → "EA"). */
export function normalizeUnitLabel(raw: string | null | undefined): string {
  const unit = (raw ?? "").trim().replace(/\.$/, "");
  return unit.toUpperCase();
}

/** Unidad de la mitigación: el PDF usa EA cuando no hay. */
export const mitigationUnitLabel = (unit: string | null | undefined) =>
  unit ? normalizeUnitLabel(unit) : "EA";

/** Número compacto, como `%g` en Go (3, 9.5). */
export const formatCompactNumber = (value: number) => String(value);

const MEASUREMENT_LABELS = ["Measurement", "Measurement 1", "Measurement 2"];

/** Etiqueta de la medición en esa posición: la misma que imprime el PDF. */
export const measurementLabel = (index: number): string =>
  MEASUREMENT_LABELS[index] ?? "Measurement";

/** Unidad de una medición tal como se imprime ("in." → "IN", sin unidad → ""). */
export const measurementUnitLabel = (unit: string | null | undefined): string =>
  normalizeUnitLabel(unit);

/**
 * Líneas de medición del PDF. Las etiquetas son posicionales: la primera es
 * "Measurement", la segunda "Measurement 1", la tercera "Measurement 2".
 * Missing and negative measurements are omitted; zero remains visible.
 */
export function formatMeasurementLines(
  measurements: readonly { value: number | null; unit: string | null }[]
): string[] {
  const lines: string[] = [];
  measurements.forEach((measurement, index) => {
    const line = formatMeasurementLine(measurement, index);
    if (line !== null) lines.push(line);
  });
  return lines;
}

export function formatMeasurementLine(
  measurement: { value: number | null; unit: string | null },
  index: number
): string | null {
  if (measurement.value === null || measurement.value < 0 || !Number.isFinite(measurement.value)) {
    return null;
  }
  return `${measurementLabel(index)}: ${formatMeasurementValue(measurement.value, measurement.unit)}`;
}

export function reportBarrierSections(finding: {
  barrierStatement?: string | null;
  barrierDetails?: readonly { questionCode: string; barrierStatement: string | null }[];
  measurements: readonly { sourceQuestionCode?: string }[];
}): { questionCode: string | null; statement: string; measurementIndexes: number[] }[] {
  if (!finding.barrierDetails?.length) {
    return [{
      questionCode: null,
      statement: finding.barrierStatement ?? "—",
      measurementIndexes: finding.measurements.map((_, index) => index),
    }];
  }
  const used = new Set<number>();
  const sections = finding.barrierDetails.map((barrier) => ({
    questionCode: barrier.questionCode,
    statement: barrier.barrierStatement ?? "",
    measurementIndexes: finding.measurements.flatMap((measurement, index) => {
      if (used.has(index) || measurement.sourceQuestionCode !== barrier.questionCode) return [];
      used.add(index);
      return [index];
    }),
  }));
  const unassigned = finding.measurements.flatMap((_, index) => used.has(index) ? [] : [index]);
  return [
    ...sections,
    ...(unassigned.length ? [{ questionCode: null, statement: "", measurementIndexes: unassigned }] : []),
  ];
}

function formatMeasurementValue(value: number, unit: string | null): string {
  const formatted = formatCompactNumber(value);
  const suffix = normalizeUnitLabel(unit);
  if (suffix === "%" || suffix === '"') return formatted + suffix;
  return suffix ? `${formatted} ${suffix}` : formatted;
}

/** "3" o "3 LF": el PDF omite la unidad EA en la cantidad. */
export function formatQuantityValue(quantity: number, unitLabel: string): string {
  const formatted = formatCompactNumber(quantity);
  return unitLabel === "" || unitLabel === "EA" ? formatted : `${formatted} ${unitLabel}`;
}

/** "Unit Cost: $833.33 EA". */
export function formatUnitCostLine(unitCost: number, unitLabel: string): string {
  const amount = formatReportCurrency(unitCost);
  return unitLabel ? `Unit Cost: ${amount} ${unitLabel}` : `Unit Cost: ${amount}`;
}
