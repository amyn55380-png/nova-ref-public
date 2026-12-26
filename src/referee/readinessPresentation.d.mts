export type ReadinessTone = 'danger' | 'warning' | 'success' | 'neutral';
export interface ReadinessView {
  status: string;
  labelAr: string;
  explanationAr: string;
  tone: ReadinessTone;
  verdictPermitted: false;
}
export function describeDecisionReadiness(readiness: { status: string } | null | undefined): ReadinessView;
export function localizeEvidenceRequirement(value: string): string;
export function localizeReadinessReason(value: string): string;
