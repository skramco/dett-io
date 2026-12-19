import { describe, expect, it } from 'vitest';
import {
  cleanMessage,
  defaultFlyerMessage,
  defaultFlyerSubject,
  flyerMessageSubject,
  fromDisplayName,
  parseFlyerMessage,
} from '@/lib/lo/flyerMessage';

const ADDRESS = '12 Oak St, Austin, TX 78701';

describe('flyer email popup defaults', () => {
  it('puts the address in the subject for both contacts', () => {
    expect(defaultFlyerSubject('lo', ADDRESS)).toContain(ADDRESS);
    expect(defaultFlyerSubject('realtor', ADDRESS)).toContain(ADDRESS);
  });
  it('asks the LO about a loan for the home', () => {
    expect(defaultFlyerMessage('lo', ADDRESS)).toContain(`getting a loan for it`);
  });
  it('never mentions referrals to the listing agent', () => {
    const text = `${defaultFlyerSubject('realtor', ADDRESS)} ${defaultFlyerMessage('realtor', ADDRESS)}`.toLowerCase();
    expect(text).not.toMatch(/refer|buyer'?s agent/);
  });
});

describe('flyerMessageSubject', () => {
  it('keeps a subject that names the address', () => {
    expect(flyerMessageSubject(`Loan for ${ADDRESS}`, 'lo', ADDRESS)).toBe(`Loan for ${ADDRESS}`);
  });
  it('adds the address when the buyer removed it', () => {
    expect(flyerMessageSubject('Quick question', 'realtor', ADDRESS)).toBe(`Quick question (${ADDRESS})`);
  });
  it('falls back to the default when blank and drops line breaks', () => {
    expect(flyerMessageSubject('  ', 'lo', ADDRESS)).toBe(defaultFlyerSubject('lo', ADDRESS));
    expect(flyerMessageSubject(`Hi\r\nBcc: x@y.com ${ADDRESS}`, 'lo', ADDRESS)).not.toMatch(/[\r\n]/);
  });
});

describe('cleanMessage', () => {
  it('keeps paragraphs and drops control characters', () => {
    expect(cleanMessage('Hi\r\n\r\n\r\n\r\nThere\u0007  now')).toBe('Hi\n\nThere now');
  });
});

describe('parseFlyerMessage', () => {
  const base = { slug: 'jane-doe', to: 'realtor', name: ' Pat ', email: 'Pat@Example.com ', phone: '', subject: 'Hi', message: 'Is it still available?' };
  it('accepts a message without a phone', () => {
    expect(parseFlyerMessage(base)).toEqual({ slug: 'jane-doe', to: 'realtor', name: 'Pat', email: 'pat@example.com', phone: null, subject: 'Hi', message: 'Is it still available?' });
  });
  it('formats a phone and rejects a bad one', () => {
    expect(parseFlyerMessage({ ...base, phone: '555.123.4567' })?.phone).toBe('(555) 123-4567');
    expect(parseFlyerMessage({ ...base, phone: '12' })).toBeNull();
  });
  it('needs a name, a valid email, a message and a known recipient', () => {
    expect(parseFlyerMessage({ ...base, name: ' ' })).toBeNull();
    expect(parseFlyerMessage({ ...base, email: 'nope' })).toBeNull();
    expect(parseFlyerMessage({ ...base, message: '   ' })).toBeNull();
    expect(parseFlyerMessage({ ...base, to: 'someone@else.com' })).toBeNull();
  });
});

describe('fromDisplayName', () => {
  it('names the LO and strips header characters', () => {
    expect(fromDisplayName('Mark "The Rate" <Guy>')).toBe('Mark The Rate Guy via Dett');
    expect(fromDisplayName('')).toBe('Dett');
  });
});
