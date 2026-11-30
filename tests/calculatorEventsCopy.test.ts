import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '..');

function read(rel: string) {
  return readFileSync(path.join(root, rel), 'utf8').replace(/&apos;/g, "'");
}

const FAQ_QUESTION = 'Do you collect what I type into the calculators?';
const FAQ_ANSWER =
  "We keep anonymous usage data, such as which calculator was used and the numbers entered, rounded into ranges, so we can improve our tools. We don't ask for your name or email, we don't store your IP address with this data, and we don't use cookies or IDs to connect your visits. We never sell this data or use it for advertising. Consumers can use the calculators without signing up. Loan officers who create a page sign up with a business account.";

describe('ENG-604 copy', () => {
  it('replaces the embed FAQ and keeps JSON-LD on the same list', () => {
    const faq = read('components/embed/EmbedBuilder.tsx');
    expect(faq).toContain(`q: '${FAQ_QUESTION}'`);
    expect(faq).toContain(`a: "${FAQ_ANSWER}"`);
    expect(faq).not.toContain('Do you track my visitors or their numbers?');
    expect(faq).not.toContain('We do not collect names, emails, or the numbers they type');
    expect(faq).toContain('FAQJsonLd questions={FAQ_ITEMS.map');
  });

  it('updates the privacy policy and the About bullet', () => {
    const privacy = read('app/privacy/page.tsx');
    const about = read('app/about/page.tsx');

    expect(privacy).toContain("const effectiveDate = 'November 30, 2026'");
    expect(privacy).toContain('<h2>Calculator usage data</h2>');
    expect(privacy).toContain('Which calculator was used');
    expect(privacy).toContain('rounded or grouped into ranges');
    expect(privacy).toContain('The date of the use, not the exact time');
    expect(privacy).toContain('name, email, phone, IP address, device or advertising IDs, or cookies that link your visits');
    expect(privacy).toContain('advertising, profiling, sale, or sharing');
    expect(privacy).toContain(
      'We maintain this data in deidentified form, will not attempt to reidentify it, and require anyone we share it with to do the same.'
    );
    expect(privacy).toContain('Raw events are deleted after 24 months. Aggregate statistics may be kept longer.');
    expect(privacy).toContain(
      "When our calculator appears on another company's website, that company's privacy policy also applies to their site."
    );
    expect(privacy).toContain('Credit reports or exact credit scores');
    expect(privacy).not.toContain('Credit reports or credit scores');
    expect(privacy).not.toContain('is not stored on our servers');
    expect(privacy).not.toContain('are not sent to us');
    expect(privacy).not.toContain('Processed in real-time in your browser');

    const usage = privacy.slice(
      privacy.indexOf('<h2>Calculator usage data</h2>'),
      privacy.indexOf('<h2>3. How We Use Your Information</h2>')
    );
    expect(usage).not.toMatch(/guaranteed approval|guarantee[sd]? a rate|closing time/i);

    expect(about).toContain('rounded into ranges');
    expect(about).not.toContain('are not stored on our servers');
  });
});
