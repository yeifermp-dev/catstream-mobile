import { errorMessage } from '../src/lib/errorMessage';

describe('errorMessage', () => {
  it('uses an Error message and falls back otherwise', () => {
    expect(errorMessage(new Error('Missing event.'), 'fallback')).toBe('Missing event.');
    expect(errorMessage('nope', 'Something went wrong')).toBe('Something went wrong');
    expect(errorMessage(undefined, 'Could not delete events.')).toBe('Could not delete events.');
  });
});
