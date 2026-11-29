import { fixtureEvents } from '../src/api/fixtures';
import type { EventRecord } from '../src/api/types';
import { correctionSummary, initialChoice, submissionFor } from '../src/features/events/correction';

function withCorrection(correction: EventRecord['correction']): EventRecord {
  return { ...fixtureEvents[0], correction };
}

describe('event corrections', () => {
  const labels = ['label-a', 'label-b'];

  it('starts from the saved correction when that choice is still offered', () => {
    expect(initialChoice(withCorrection(null), labels)).toBeNull();
    expect(initialChoice(withCorrection({ label: null, status: 'skip', updatedAt: '' }), labels)).toEqual({
      kind: 'skip',
    });
    expect(initialChoice(withCorrection({ label: null, status: 'unclear', updatedAt: '' }), labels)).toEqual({
      kind: 'unclear',
    });
    expect(
      initialChoice(withCorrection({ label: 'label-b', status: 'labeled', updatedAt: '' }), labels),
    ).toEqual({ kind: 'label', label: 'label-b' });
    expect(
      initialChoice(withCorrection({ label: 'retired', status: 'labeled', updatedAt: '' }), labels),
    ).toBeNull();
  });

  it('turns a choice into the correction body and a summary line', () => {
    expect(submissionFor({ kind: 'label', label: 'label-a' })).toEqual({ label: 'label-a' });
    expect(submissionFor({ kind: 'skip' })).toEqual({ status: 'skip' });
    expect(submissionFor({ kind: 'unclear' })).toEqual({ status: 'unclear' });
    expect(correctionSummary({ label: null, status: 'skip', updatedAt: '' })).toBe('Current correction: Skip');
    expect(correctionSummary({ label: null, status: 'unclear', updatedAt: '' })).toBe(
      'Current correction: Unclear',
    );
    expect(correctionSummary({ label: 'label-a', status: 'labeled', updatedAt: '' })).toBe(
      'Current correction: label-a',
    );
    expect(correctionSummary({ label: null, status: 'labeled', updatedAt: '' })).toBe(
      'Current correction: labeled',
    );
  });
});
