import { describe, expect, it } from 'vitest';
import { callRequestConsentText, normalizeCallbackPhone, parseCallRequest } from '@/lib/lo/callRequest';

describe('normalizeCallbackPhone', () => {
  it('formats 10 and 11 digit US numbers', () => {
    expect(normalizeCallbackPhone('555.123.4567')).toBe('(555) 123-4567');
    expect(normalizeCallbackPhone('+1 (555) 123-4567')).toBe('(555) 123-4567');
  });
  it('rejects short, long and lettered input', () => {
    expect(normalizeCallbackPhone('123-4567')).toBeNull();
    expect(normalizeCallbackPhone('555 123 4567 99')).toBeNull();
    expect(normalizeCallbackPhone('call me maybe')).toBeNull();
  });
});

describe('parseCallRequest', () => {
  const base = { slug: 'jane-doe', to: 'lo', name: ' Pat  Buyer ', phone: '5551234567', consent: true };

  it('accepts an LO page request', () => {
    expect(parseCallRequest(base)).toEqual({ slug: 'jane-doe', pageId: null, to: 'lo', name: 'Pat Buyer', phone: '(555) 123-4567' });
  });
  it('needs consent', () => {
    expect(parseCallRequest({ ...base, consent: 'yes' })).toBeNull();
  });
  it('sends to a listing agent only from a flyer', () => {
    expect(parseCallRequest({ ...base, to: 'realtor' })).toBeNull();
    expect(parseCallRequest({ ...base, to: 'realtor', pageId: 'abc' })?.to).toBe('realtor');
  });
  it('rejects a bad phone or blank name', () => {
    expect(parseCallRequest({ ...base, phone: '12' })).toBeNull();
    expect(parseCallRequest({ ...base, name: '   ' })).toBeNull();
  });
});

describe('callRequestConsentText', () => {
  it('names the contact and topic', () => {
    expect(callRequestConsentText('Jane Doe', '1 Main St')).toContain('ask Jane Doe to call you at this number about 1 Main St');
  });
});
