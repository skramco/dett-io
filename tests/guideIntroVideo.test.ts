import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { guides } from '../lib/guides/guideData';
import { RECAST_GUIDE_SLUG } from '../lib/guides/recastLumpSumGuideExample';
import {
  buildVideoObjectJsonLd,
  formatGuideVideoLength,
  iso8601Duration,
  muxPlaybackUrls,
} from '../lib/guides/guideVideo';

const root = path.resolve(__dirname, '..');
const PLAYBACK_ID = 'TOVTLtyaFAJLNOyfP7X9YUTlPVNOVOBQcCeV5DODwZA';

function readRepo(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

describe('guide intro video', () => {
  it('formats durations as ISO-8601', () => {
    expect(iso8601Duration(29)).toBe('PT29S');
    expect(iso8601Duration(0)).toBe('PT0S');
    expect(iso8601Duration(59)).toBe('PT59S');
    expect(iso8601Duration(60)).toBe('PT1M');
    expect(iso8601Duration(90)).toBe('PT1M30S');
    expect(iso8601Duration(90.4)).toBe('PT1M30S');
    expect(iso8601Duration(3600)).toBe('PT1H');
    expect(iso8601Duration(3601)).toBe('PT1H1S');
    expect(iso8601Duration(3661)).toBe('PT1H1M1S');
    expect(() => iso8601Duration(-1)).toThrow(RangeError);
    expect(() => iso8601Duration(Number.NaN)).toThrow(RangeError);
  });

  it('builds VideoObject JSON-LD from guide video metadata', () => {
    const video = {
      muxPlaybackId: 'playback123',
      title: 'Recast, Refinance, or Prepay a Lump Sum on Your Mortgage',
      description:
        'A 30-second overview comparing a mortgage recast, refinance, principal prepayment, and keeping cash in reserves for a lump sum.',
      durationSeconds: 29,
      uploadDate: '2026-12-11',
    };

    expect(muxPlaybackUrls(video.muxPlaybackId)).toEqual({
      player: 'https://player.mux.com/playback123',
      thumbnail: 'https://image.mux.com/playback123/thumbnail.jpg',
      stream: 'https://stream.mux.com/playback123.m3u8',
    });

    expect(buildVideoObjectJsonLd(video)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: video.title,
      description: video.description,
      thumbnailUrl: 'https://image.mux.com/playback123/thumbnail.jpg',
      uploadDate: '2026-12-11',
      duration: 'PT29S',
      embedUrl: 'https://player.mux.com/playback123',
      contentUrl: 'https://stream.mux.com/playback123.m3u8',
    });
  });

  it('attaches a valid intro video to every published guide', () => {
    const guide = guides.find((item) => item.slug === RECAST_GUIDE_SLUG);
    expect(guide?.video).toEqual({
      muxPlaybackId: PLAYBACK_ID,
      title: 'Recast, Refinance, or Prepay a Lump Sum on Your Mortgage',
      description:
        'A 30-second overview comparing a mortgage recast, refinance, principal prepayment, and keeping cash in reserves for a lump sum.',
      durationSeconds: 29,
      uploadDate: '2026-12-11',
    });
    expect(guide?.video?.muxPlaybackId).toBe(PLAYBACK_ID);

    const jsonLd = buildVideoObjectJsonLd(guide!.video!);
    expect(jsonLd.duration).toBe('PT29S');
    expect(jsonLd.thumbnailUrl).toBe(`https://image.mux.com/${PLAYBACK_ID}/thumbnail.jpg`);
    expect(jsonLd.embedUrl).toBe(`https://player.mux.com/${PLAYBACK_ID}`);
    expect(jsonLd.contentUrl).toBe(`https://stream.mux.com/${PLAYBACK_ID}.m3u8`);
    expect(jsonLd.uploadDate).toBe('2026-12-11');

    const batch1Videos = {
      'should-i-refinance': {
        muxPlaybackId: 'sPBYyKtjMMVUe5V00AblmZRm02AsItUo6th6zs02TSXHnY',
        title: 'Should I Refinance My Mortgage?',
        description:
          "How to find a refinance break-even point (closing costs divided by monthly savings) and compare it to how long you'll keep the loan, with the refinance break-even calculator.",
        durationSeconds: 30,
        uploadDate: '2026-12-11',
      },
      'how-much-house-can-i-afford-by-salary': {
        muxPlaybackId: '02m00LA2MnS4jsDeHudKv7AXhY6mCmGEntqEkuqQ7j7Ho',
        title: 'How Much House Can I Afford on My Salary?',
        description:
          'Estimates from $40,000 to $200,000 a year using common debt-to-income guidelines, counting monthly debts, taxes and insurance, with the affordability calculator.',
        durationSeconds: 26,
        uploadDate: '2026-12-11',
      },
      'pay-extra-mortgage-or-invest': {
        muxPlaybackId: 'DRE9xUSqtoxbQT6dNkGBOx5IOU02QWARXE9qnf9rq01fc',
        title: 'Should I Pay Extra on My Mortgage or Invest the Money?',
        description:
          'Compares prepaying principal with investing the same monthly amount and lays out the tradeoffs, with the payoff calculator (not investment advice).',
        durationSeconds: 28,
        uploadDate: '2026-12-11',
      },
      'cash-out-refinance-pay-credit-card-debt': {
        muxPlaybackId: 'b6NLJ1Dr01qlDBtOVv2DH72nEQ7vl5BnHM26VAewJ0202o',
        title: 'Is a Cash-Out Refinance Worth It to Pay Off Credit Card Debt?',
        description:
          'Weighs closing costs, the new monthly payment, moving card debt onto your home and the risk of running the cards back up, with the cash-out refinance calculator.',
        durationSeconds: 29,
        uploadDate: '2026-12-11',
      },
    } as const;

    const batch2Videos = {
      'car-student-loans-house-affordability': {
        muxPlaybackId: 'k7wVWteNisMeofnwhAOYhrkDg4GWTHwG2HRJ1ThrStY',
        title: 'How Car Payments and Student Loans Change How Much House You Can Afford',
        description:
          'Auto and student loan payments count in DTI and shrink affordability. Worked examples at $100K income with prefilled DTI and affordability calculators.',
        durationSeconds: 24,
        uploadDate: '2026-12-11',
      },
      'debt-avalanche-vs-snowball': {
        muxPlaybackId: 'ay2YKS669O3IDseHE1oEAd3dbqoyU3Pc6grMi1D4T8w',
        title: 'Debt Avalanche vs. Debt Snowball: Which Payoff Order Fits You?',
        description:
          'Avalanche targets highest APR first; snowball clears the smallest balances for momentum. Examples use the payoff calculator for disciplined extra payments.',
        durationSeconds: 27,
        uploadDate: '2026-12-11',
      },
      'balance-transfer-vs-personal-loan': {
        muxPlaybackId: 'aRMRStB00wDqWQ9zMmWiUDPuZ003l1nSuMWr01N8ygMxiM',
        title: 'Balance Transfer Card vs. Personal Loan for Credit Card Debt',
        description:
          '0% promos vs fixed installment payments: fees, deadlines, and whether the monthly payment fits your budget. DTI examples before and after consolidation.',
        durationSeconds: 27,
        uploadDate: '2026-12-11',
      },
      'rent-vs-buy-guide': {
        muxPlaybackId: 'rlpTURMBc02dYm4aIlVeJbnVGkECfrRbv9rOyN200WMYc',
        title: 'Rent vs Buy: The Complete Guide',
        description:
          'Worked rent vs buy example with a pre-filled calculator, crossover year, and links to the comparison page. Full ownership cost vs renting plus invested down payment, not just mortgage payment vs rent.',
        durationSeconds: 27,
        uploadDate: '2026-12-11',
      },
    } as const;

    const batch3Videos = {
      'fha-vs-conventional': {
        muxPlaybackId: 'Urlwi02nRKKMti9iwZ5AV57ipjMeOPqXzSjbD02d75Xss',
        title: 'FHA vs Conventional: Which Loan Is Right for You?',
        description:
          "FHA loans require 3.5% down with a 580 credit score; conventional loans require 3-5% down with a 620+ score. FHA has lifetime mortgage insurance; conventional PMI drops at 80% LTV. Here's the full comparison.",
        durationSeconds: 25,
        uploadDate: '2026-12-11',
      },
      'va-funding-fee-and-waiver': {
        muxPlaybackId: 'R3glkrT9grjyGjt00u2WxAL101s4Z71vIPk3M00MGjuXg4',
        title: 'How Is the VA Funding Fee Calculated, and When Is It Waived?',
        description:
          "VA funding fee rates by loan purpose, down payment tier, and first vs subsequent use, plus who qualifies for a full waiver. Worked examples match Dett's VA calculator and VA.gov charts (effective April 7, 2023). Estimates only.",
        durationSeconds: 27,
        uploadDate: '2026-12-11',
      },
      'what-are-closing-costs': {
        muxPlaybackId: 'onxPyHTIt3IPeI2Y4k1D8NZSExjUoYBeLSJNhMxgDCw',
        title: 'What Are Closing Costs? A Complete Breakdown',
        description:
          "Closing costs are 2-5% of the purchase price and include lender fees, title insurance, appraisal, and prepaid taxes/insurance. On a $400K home, expect $8,000-$20,000. Here's every fee explained.",
        durationSeconds: 26,
        uploadDate: '2026-12-11',
      },
      'how-much-is-pmi': {
        muxPlaybackId: 'qykgpgaBBeSD4HXdBOw3XXuv2ysMR1nY0100Y42MdVzMc',
        title: 'How Much Is PMI and How to Avoid It',
        description:
          'What PMI costs, when it ends at 78% and 80% LTV (CFPB / Homeowners Protection Act), how FHA MIP differs (HUD), and a pre-filled calculator example on a $400,000 home with 10% down.',
        durationSeconds: 26,
        uploadDate: '2026-12-11',
      },
    } as const;

    const batch4And5Videos = {
      'true-monthly-mortgage-payment': {
        muxPlaybackId: 'KW2qmaSsQglu5MlVTQ9ki02NrrJ3fP02d1EE6Vyx5ul6g',
        title: 'Understanding Your True Monthly Mortgage Payment',
        description:
          "Your true monthly mortgage payment is 25-40% higher than the principal and interest your lender quotes. Property taxes, insurance, PMI, and HOA fees add $500-$1,500/month. Here's the full breakdown.",
        durationSeconds: 27,
        uploadDate: '2026-12-11',
      },
      'how-much-should-i-put-down-on-a-house': {
        muxPlaybackId: 'JEWAjKWAatAyjfx8DsdKrHldHe5Uf1vCKHyRrFDE9z00',
        title: 'How Much Should I Put Down on a House?',
        description:
          'Compare 3%, 5%, 10%, and 20% down on one labeled example. It weighs cash left in reserve against the higher payment and PMI, then checks that payment against example income and monthly debts.',
        durationSeconds: 27,
        uploadDate: '2026-12-11',
      },
      'what-debt-to-income-ratio-should-i-have-before-buying-a-house': {
        muxPlaybackId: '8hOe1OnZxnGlSg7veuKrC4az3dEC5PdqnpBVd3002cjk',
        title: 'What Debt-to-Income Ratio Should I Have Before Buying a House?',
        description:
          'One labeled example household walks a target house payment through front-end and back-end debt-to-income, then shows how paying off the car payment or lowering the card minimum changes the ratios.',
        durationSeconds: 29,
        uploadDate: '2026-12-11',
      },
      'why-is-most-of-my-mortgage-payment-going-to-interest': {
        muxPlaybackId: 'mNCW34ipZCVljBp9CFvFvJN8cbAqFxFWMHkUPxV4m6E',
        title: 'Why Is Most of My Mortgage Payment Going to Interest?',
        description:
          'On one labeled loan, see why early payments are mostly interest, when principal passes interest, and whether that payment fits example income and monthly debts.',
        durationSeconds: 28,
        uploadDate: '2026-12-11',
      },
      'how-much-does-a-higher-rate-change-my-mortgage-payment': {
        muxPlaybackId: 'w93VbXuXYS39VOs52yeTgJ3zJGAOOi3pJ2atiKTxlWE',
        title: 'How Much Does a Higher Rate Change My Mortgage Payment?',
        description:
          'See how a 0.5% or 1% higher rate changes the monthly payment on one labeled example, then check each payment against example income and monthly debts.',
        durationSeconds: 27,
        uploadDate: '2026-12-11',
      },
      'mortgage-if-moving-in-five-to-seven-years': {
        muxPlaybackId: '3dYCdJhnIjP1UjBKSRNsbFOC00Ihtkx1QqTnkYzfoXwQ',
        title:
          'If I Plan to Move in Five to Seven Years, How Do a 30-Year Fixed, a 15-Year Fixed, an ARM, and Points Compare?',
        description:
          'One labeled household compares a 30-year fixed, the same loan with discount points, a 5/6 ARM, and a 15-year fixed over a seven-year stay, including upfront points and the balance left at sale, then checks each payment against income and other monthly debts.',
        durationSeconds: 27,
        uploadDate: '2026-12-11',
      },
      'heloc-vs-cash-out-refinance': {
        muxPlaybackId: 'jALwNaOIXX2ECDUgxYXLny6D2fVO5j6PURGSuqOIlhQ',
        title: 'HELOC vs Cash-Out Refinance: Which Fits When You Want to Keep Your Low Mortgage Rate?',
        description:
          'One labeled household with a 3.25% mortgage compares a cash-out refinance with a fixed home equity loan for $40,000 of card debt, including monthly payments, total paid, and whether each payment fits example income and monthly debts.',
        durationSeconds: 29,
        uploadDate: '2026-12-15',
      },
      'pay-off-car-loan-early-or-invest': {
        muxPlaybackId: '601J8s9rYLXJ9eGDQ1QVfeNT9bQU1sRvXxTshs3ZJwOU',
        title: 'Should I Pay Off My Car Loan Early or Invest the Extra Money?',
        description:
          'One labeled household with a $24,000 car loan at a 6.5% example rate compares paying $200 a month extra with investing that money, including interest saved, months to payoff, and whether the bigger payment fits example income and monthly debts.',
        durationSeconds: 29,
        uploadDate: '2026-12-18',
      },
      'is-a-2-1-buydown-worth-it': {
        muxPlaybackId: '6zRN5yQdDTJG6p7i021LvGGzYotr9ElIGfHm9BLz5q3s',
        title: 'Is a 2-1 Buydown Worth It? What the Payment Does After Year Two',
        description:
          'One labeled household offered a 2-1 buydown on a $320,000 loan at a 6.75% example note rate sees how the payment starts lower, steps up each year, and returns to the full note payment, what the buydown costs, and whether the full payment fits example income and monthly debts.',
        durationSeconds: 30,
        uploadDate: '2026-12-22',
      },
      'should-i-refinance-to-a-15-year-mortgage': {
        muxPlaybackId: 'RiqcLWJpRAu6K101fLhm00lJqFklSg4MEFZpfls01kJJHs',
        title:
          'Should I Refinance My 30-Year Mortgage Into a 15-Year Loan? The Higher Payment and the Extra-Payment Alternative',
        description:
          'One labeled household with a $310,000 balance and 27 years left compares refinancing into a 15-year loan at a 6.0% example rate with keeping the current loan and paying $585 a month extra, including the higher payment, the closing costs, the total cost, and whether the new payment fits example income and monthly debts.',
        durationSeconds: 30,
        uploadDate: '2026-12-25',
      },
    } as const;

    for (const [slug, video] of Object.entries({
      ...batch1Videos,
      ...batch2Videos,
      ...batch3Videos,
      ...batch4And5Videos,
    })) {
      expect(guides.find((item) => item.slug === slug)?.video).toEqual(video);
    }

    const withVideo = new Set<string>([
      RECAST_GUIDE_SLUG,
      ...Object.keys(batch1Videos),
      ...Object.keys(batch2Videos),
      ...Object.keys(batch3Videos),
      ...Object.keys(batch4And5Videos),
    ]);
    expect(guides).toHaveLength(23);
    expect(withVideo.size).toBe(23);
    expect(guides.every((item) => withVideo.has(item.slug))).toBe(true);
    expect(
      guides.every((item) => {
        const video = item.video;
        return (
          video !== undefined &&
          video.muxPlaybackId.length > 0 &&
          video.title.length > 0 &&
          video.description.length > 0 &&
          Number.isFinite(video.durationSeconds) &&
          video.durationSeconds > 0 &&
          /^\d{4}-\d{2}-\d{2}$/.test(video.uploadDate)
        );
      }),
    ).toBe(true);
  });

  it('embeds the player from GuideLayout and keeps the new copy free of dashes and outside links', () => {
    expect(formatGuideVideoLength(29)).toBe('29 sec');
    expect(formatGuideVideoLength(90)).toBe('1 min 30 sec');
    expect(formatGuideVideoLength(60)).toBe('1 min');

    const player = readRepo('components/mui/guides/GuideIntroVideo.tsx');
    const layout = readRepo('components/mui/GuideLayout.tsx');
    const jsonLd = readRepo('components/JsonLd.tsx');
    const helper = readRepo('lib/guides/guideVideo.ts');
    const copy = [player, layout, helper].join('\n');

    expect(player).toContain('aspectRatio: \'16 / 9\'');
    expect(player).toContain('allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"');
    expect(player).toContain('allowFullScreen');
    expect(player).toContain('loading="lazy"');
    expect(player).toContain('title={video.title}');
    expect(player).toContain('muxPlaybackUrls(video.muxPlaybackId).player');
    expect(layout).toContain('guide.video && <GuideIntroVideo video={guide.video} />');
    expect(layout).toContain('guide.video && <VideoObjectJsonLd video={guide.video} />');
    expect(jsonLd).toContain("buildVideoObjectJsonLd(video)");
    expect(helper).toContain('https://player.mux.com/${muxPlaybackId}');

    expect(copy).not.toMatch(/—|–/);
    expect(copy).not.toMatch(/plain english/i);
    expect(copy).not.toMatch(/homeloanagents/i);
  });
});
