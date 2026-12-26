/**
 * Conservative evidence gate for geometric football analysis.
 *
 * This module does not detect objects or calculate offside. It only prevents
 * downstream legal conclusions when required upstream evidence is incomplete.
 * Thresholds must come from a validated, versioned device/model profile.
 */

export type EvidenceStatus = 'valid' | 'missing' | 'invalid' | 'uncertain';

export type MeasurementEvidence = {
  status: EvidenceStatus;
  value: number | null;
  unit: 'px' | 'normalized' | 'm' | 'cm' | null;
  standardUncertainty: number | null;
  coordinateSystem: string | null;
  sourceFrameId: string | null;
  calibrationId: string | null;
};

export type GeometryEvidence = {
  sourceIntegrity: EvidenceStatus;
  exactPresentationTimestamps: boolean;
  eventFrameStatus: EvidenceStatus;
  synchronizedViews: boolean;
  playerIdentityStatus: EvidenceStatus;
  secondLastOpponentStatus: EvidenceStatus;
  relevantBodyPartsStatus: EvidenceStatus;
  cameraCalibrationStatus: EvidenceStatus;
  fieldModelStatus: EvidenceStatus;
  reprojectionErrorPx: number | null;
  maxAllowedReprojectionErrorPx: number | null;
  offsideLineMeasurement: MeasurementEvidence;
  attackerMeasurement: MeasurementEvidence;
  defenderMeasurement: MeasurementEvidence;
  validatedProfileId: string | null;
};

export type GeometryGateResult = {
  eligibleForGeometricComparison: boolean;
  outcome: 'eligible_for_review' | 'insufficient_evidence';
  reasons: string[];
};

const isFiniteNonNegative = (value: number | null): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

function measurementIsUsable(measurement: MeasurementEvidence): boolean {
  return measurement.status === 'valid'
    && typeof measurement.value === 'number'
    && Number.isFinite(measurement.value)
    && measurement.unit !== null
    && typeof measurement.coordinateSystem === 'string'
    && measurement.coordinateSystem.length > 0
    && typeof measurement.sourceFrameId === 'string'
    && measurement.sourceFrameId.length > 0
    && typeof measurement.calibrationId === 'string'
    && measurement.calibrationId.length > 0
    && isFiniteNonNegative(measurement.standardUncertainty);
}

/**
 * This gate is intentionally fail-closed. It never manufactures a threshold,
 * measurement, camera calibration, timestamp, or legal outcome.
 */
export function evaluateOffsideGeometryEvidence(
  evidence: GeometryEvidence,
): GeometryGateResult {
  const reasons: string[] = [];

  const requireValid = (status: EvidenceStatus, label: string) => {
    if (status !== 'valid') reasons.push(label);
  };

  requireValid(evidence.sourceIntegrity, 'سلامة ملف المصدر غير مثبتة');
  if (!evidence.exactPresentationTimestamps) reasons.push('الطوابع الزمنية الدقيقة للإطارات غير متاحة');
  requireValid(evidence.eventFrameStatus, 'لحظة لعب الكرة غير مثبتة بدقة كافية');
  if (!evidence.synchronizedViews) reasons.push('زوايا التصوير غير متزامنة أو لم تثبت مزامنتها');
  requireValid(evidence.playerIdentityStatus, 'هوية اللاعب أو استمرارية التتبع غير مؤكدة');
  requireValid(evidence.secondLastOpponentStatus, 'تحديد ثاني آخر منافس غير مؤكد');
  requireValid(evidence.relevantBodyPartsStatus, 'الأجزاء القانونية ذات الصلة غير مرئية أو غير مؤكدة');
  requireValid(evidence.cameraCalibrationStatus, 'معايرة الكاميرا غير صالحة');
  requireValid(evidence.fieldModelStatus, 'نموذج الملعب أو التحويل الهندسي غير صالح');

  if (!evidence.validatedProfileId) reasons.push('لا يوجد ملف تحقق مُعتمد لهذه المنظومة والجهاز');
  if (!isFiniteNonNegative(evidence.reprojectionErrorPx)
      || !isFiniteNonNegative(evidence.maxAllowedReprojectionErrorPx)) {
    reasons.push('خطأ إعادة الإسقاط أو حد القبول غير متاح');
  } else if (evidence.reprojectionErrorPx > evidence.maxAllowedReprojectionErrorPx) {
    reasons.push('خطأ إعادة الإسقاط يتجاوز حد القبول المعتمد');
  }

  if (!measurementIsUsable(evidence.offsideLineMeasurement)) reasons.push('قياس خط التسلل غير صالح أو غير موثق');
  if (!measurementIsUsable(evidence.attackerMeasurement)) reasons.push('قياس موضع المهاجم غير صالح أو غير موثق');
  if (!measurementIsUsable(evidence.defenderMeasurement)) reasons.push('قياس موضع المدافع غير صالح أو غير موثق');

  const eligible = reasons.length === 0;
  return {
    eligibleForGeometricComparison: eligible,
    outcome: eligible ? 'eligible_for_review' : 'insufficient_evidence',
    reasons,
  };
}

export function buildInsufficientEvidenceOutcome(reasons: string[]): {
  outcome: 'insufficient_evidence';
  outcomeAr: 'أدلة غير كافية للحسم';
  outcomeEn: 'Insufficient evidence to conclude';
  reasons: string[];
} {
  return {
    outcome: 'insufficient_evidence',
    outcomeAr: 'أدلة غير كافية للحسم',
    outcomeEn: 'Insufficient evidence to conclude',
    reasons: [...new Set(reasons.filter(Boolean))],
  };
}
