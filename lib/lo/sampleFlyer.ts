import type { LoPickInput } from '@/lib/lo/calculatorNav';
import { toPublicLoProfile, type PublicLoProfile } from '@/lib/lo/display';
import type { FlyerData } from '@/lib/lo/flyer';
import { LO_PUBLIC_ORIGIN } from '@/lib/lo/publicUrls';

/**
 * The example property flyer at /sample-flyer, linked from the loan officer
 * and Realtor pages. It lives in code, not the database, so it never expires
 * and never costs a credit. The home, loan officer and agent are fictional:
 * the phone numbers are in the reserved 555-01xx range, the emails use
 * example.com, and nothing on the page sends a message.
 * Photos are free stock photos from Unsplash, hosted in public/sample-flyer.
 */
export const SAMPLE_FLYER_PATH = '/sample-flyer';
export const SAMPLE_FLYER_PRINT_PATH = `${SAMPLE_FLYER_PATH}/print`;
export const SAMPLE_FLYER_URL = `${LO_PUBLIC_ORIGIN}${SAMPLE_FLYER_PATH}`;

export const SAMPLE_FLYER_PRICE = 485_000;

export const SAMPLE_FLYER: FlyerData = {
  address: '1200 Sample Street, Austin, TX 78701',
  mlsNumber: 'DEMO-1200',
  listPrice: SAMPLE_FLYER_PRICE,
  annualPropertyTax: 9_200,
  hoaMonthly: 45,
  insuranceAnnual: 2_400,
  downPaymentPercent: 10,
  bedrooms: 4,
  bathrooms: 2.5,
  squareFootage: 2_310,
  yearBuilt: 2008,
  headline: 'Sample home with a wraparound porch, open living room and updated kitchen. Not a real listing.',
  photos: ['front', 'living-room', 'kitchen', 'dining-room', 'bathroom'].map((name) => `/sample-flyer/${name}.jpg`),
  realtor: {
    name: 'Sarah Mitchell',
    brokerage: 'Fictional Bluebonnet Realty',
    phone: '512-555-0141',
    email: 'sarah.mitchell@example.com',
    license: '0000000',
    photoUrl: null,
    bio: 'A made-up listing agent. On a real flyer, the agent’s own photo and bio go here.',
  },
  photoSource: 'upload',
  details: { propertyType: 'Single Family', lotSize: 9_600, stories: 2, garageSpaces: 2, pool: false, daysOnMarket: 6 },
  market: null,
  printPhotos: [],
  printGallery: false,
  galleryPhotos: [],
};

export const SAMPLE_FLYER_PICKS: LoPickInput[] = ['affordability', 'mortgage-cost', 'rent-vs-buy'].map((slug, sortOrder) => ({
  slug,
  sortOrder,
}));

/** Built through the same rules as a real page, so the licensing footer looks like a real one. */
export function sampleFlyerProfile(): PublicLoProfile {
  const profile = toPublicLoProfile({
    nmls_manually_verified: true,
    published: true,
    billing_exempt: true,
    subscription_status: null,
    full_name: 'Casey Rivera',
    photo_url: null,
    tagline: 'Sample loan officer. Not a real originator.',
    individual_nmls_id: '0000001',
    company_legal_name: 'Fictional Harbor Mortgage LLC',
    company_dba: null,
    company_nmls_id: '0000002',
    phone: '512-555-0199',
    email: 'casey.rivera@example.com',
    preapproval_url: 'https://example.com/apply',
    primary_color: '#196bc0',
    licensed_states: ['TX'],
    address: '100 Sample Street, Suite 200, Austin, TX 78701',
    state_disclosures: {},
    state_license_info: { TX: { license_type: 'mortgage_company' } },
    equal_housing_variant: 'opportunity',
  });
  if (!profile) throw new Error('The sample flyer profile is incomplete.');
  // Save and share stores a result under a real page, so the sample leaves it out.
  return { ...profile, canShare: false };
}

/** What a contact link would do on a real flyer, or null when the link is safe to follow. */
export function sampleLinkNote(href: string): string | null {
  if (href.startsWith('tel:')) return 'Sample only, so no call was made. On a real flyer, this dials the number.';
  if (href.startsWith('mailto:')) return 'Sample only, so no email was started. On a real flyer, this writes to the contact.';
  if (/^https?:\/\/(?:www\.)?nmlsconsumeraccess\.org\//i.test(href)) {
    return 'Sample only. On a real flyer, this opens the public NMLS record.';
  }
  if (/^https?:\/\/example\.com\//i.test(href)) return "Sample only. On a real flyer, this opens the loan officer's application.";
  return null;
}
