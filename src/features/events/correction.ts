import type { CorrectionSubmission, EventCorrection, EventRecord } from '../../api/types';

export type CorrectionChoice =
  | { kind: 'label'; label: string }
  | { kind: 'skip' }
  | { kind: 'unclear' };

export const STATUS_CHOICES: { kind: 'skip' | 'unclear'; title: string }[] = [
  { kind: 'skip', title: 'Skip' },
  { kind: 'unclear', title: 'Unclear' },
];

export function initialChoice(event: EventRecord, labels: readonly string[]): CorrectionChoice | null {
  const correction = event.correction;
  if (!correction) return null;
  if (correction.status === 'skip') return { kind: 'skip' };
  if (correction.status === 'unclear') return { kind: 'unclear' };
  if (correction.label && labels.includes(correction.label)) {
    return { kind: 'label', label: correction.label };
  }
  return null;
}

export function submissionFor(choice: CorrectionChoice): CorrectionSubmission {
  if (choice.kind === 'label') return { label: choice.label };
  return { status: choice.kind };
}

export function correctionSummary(correction: EventCorrection): string {
  if (correction.status === 'skip') return 'Current correction: Skip';
  if (correction.status === 'unclear') return 'Current correction: Unclear';
  if (correction.label) return `Current correction: ${correction.label}`;
  return 'Current correction: labeled';
}
