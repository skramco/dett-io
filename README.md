# Dett - Free Debt Education & Calculators

**Understand debt. See the truth. Make better decisions.**

Dett is a 100% free, consumer-first web application dedicated to debt education and transparent calculators. No paywalls, no lead gating, no hidden agendas.

Sister site to [Clozable](https://clozable.com). Both are [Knowe LLC](https://knowe.one) platforms.

## 🎯 Project Philosophy

- **100% Free** - No paywalls, no lead forms, no monetization pressure
- **Transparent** - Show the real cost of debt, not just what lenders want you to see
- **Educational** - Learn as you calculate, understand tradeoffs
- **Consumer-First** - Built to help people make better decisions, not to sell them

## 🚀 Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: MUI (Material UI) with Emotion
- **Charts**: Recharts
- **Icons**: Lucide React
- **Backend**: Supabase (Postgres + Auth)
- **Hosting**: Netlify

## 📊 Features

### Calculators
1. **True Monthly Mortgage Cost** - See your real monthly payment including PITI, HOA, and PMI
2. **Refinance Break-Even** - Compare current loan vs refinancing with total cost analysis
3. **Extra Payment Impact** - See interest savings and compare debt paydown vs investing

### Educational Content
- What debt actually is
- Good debt vs bad debt
- Why interest + time matter more than you think
- How lenders think about debt

### Technical Features
- Modular calculator engine with pure functions
- Scenario comparison (A/B/C)
- Anonymous session storage with Supabase
- Shareable calculator URLs (future)
- Mobile-first responsive design
- Fast, clean, accessible UI

## 🛠️ Setup

### Prerequisites
- Node.js 20+
- npm or yarn
- Supabase account (optional for local dev)
- Resend account (for email functionality)

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd dett

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Add your credentials to .env.local
# NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
# NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
# RESEND_API_KEY=your_resend_api_key
# Server-only property facts. Do not prefix these with NEXT_PUBLIC_.
# RENTCAST_API_KEY=
# SUPABASE_SERVICE_ROLE_KEY=

# Optional — Clozable CTA on calculators (defaults shown)
# NEXT_PUBLIC_CLOZABLE_CTA_ENABLED=true
# NEXT_PUBLIC_CLOZABLE_WAITLIST_URL=https://clozable.com
```

### Database Setup

1. Create a new Supabase project
2. Run the SQL schema in `lib/supabase/schema.sql` in your Supabase SQL editor
3. Copy your project URL and anon key to `.env.local`

### Property facts (RentCast)

Beds, baths, square feet, lot size, year built, monthly HOA, and last sale are loaded on the server from RentCast `GET /v1/properties`. Set `RENTCAST_API_KEY` for that call. The per-address cache is written with `SUPABASE_SERVICE_ROLE_KEY` (the anon key cannot write it). Both names are server-only. Do not put the RentCast key in client code, a `NEXT_PUBLIC_` variable, or the repo.

The property-facts tables are at the bottom of `lib/supabase/schema.sql`. A normalized address, including a not-found result, is reused for 30 days. Outbound RentCast calls stop at 50 per UTC calendar month. `/property-facts` is a review page for the facts row.

### Loan officer sign-in

Loan officers sign in at `/lo/start` with a 6-digit email code or Google. There is no password field. After sign-in they claim one page slug at `/lo/claim` and edit the draft at `/lo/edit`. The owner can preview that draft at `/lo/<slug>`. Everyone else still gets a not-found page until the profile is verified, complete, published, and the subscription is active. Seeded sample pages stay public without a Stripe customer.

NMLS verification (ENG-676) runs once at sign-up. After the loan officer first saves a full name and an individual NMLS ID, the server looks the ID up once in a licensed NMLS data feed, checks that the first and last names match, and stores the result, the date, the source and the matched name in `lo_nmls_checks`. A match sets `nmls_verified_id`. Page views never run the check. A mismatch, a missing record, an outage or a timeout keeps the page private and shows a retry button and the support email. Retries are capped at 3 per rolling day. One NMLS ID can back only one profile (unique index on `nmls_verified_id`). Changing the NMLS ID or the name clears verification and unpublishes the page. The public NMLS Consumer Access site is never fetched: its Terms of Use bar scraping. Until `NMLS_LOOKUP_URL` and `NMLS_LOOKUP_TOKEN` point at a licensed feed, every check is "unavailable" and fails closed. `nmls_manually_verified` stays the support override. Publish stays off until the NMLS ID is verified and the required fields, state disclosures, and calculator picks are in place. A subscription is not required: a page without an active subscription is on the free plan. Unpublish hides the page again. The owner can still preview it. Calculator results stay estimates. The editor does not promise rates, approvals, or closing times.

On a database that already has `lo_profiles`, paste `lib/supabase/lo-publish.sql` into the Supabase SQL editor. It is safe to run more than once. It adds `published` (default false). On its first run it marks rows that were already public as published, so seeded `casey-rivera` stays public. `jordan-hale-draft` stays hidden. If the ENG-605 owner policies are not there yet, paste `lib/supabase/lo-owner-auth.sql` after `lo-publish.sql`. To mark a loan officer verified after NMLS Consumer Access review, uncomment the `UPDATE` at the bottom of `lo-publish.sql`, set the slug, and run that statement on its own. The loan officer still has to click Publish.

Then paste `lib/supabase/lo-billing.sql`. It is safe to run more than once. It adds the billing columns, `lo_billing`, the credit ledger, and property pages. It marks `casey-rivera` and `jordan-hale-draft` billing-exempt so those samples do not need a Stripe customer. `jordan-hale-draft` stays hidden. Its owner lock matches `lib/supabase/lo-attestation.sql`, so either file can be pasted last. Re-running `lo-publish.sql` restores the older publish rule. Paste `lo-billing.sql` again after that. The company-approval attestation is in `lib/supabase/lo-attestation.sql`.

Then paste `lib/supabase/lo-free-tier.sql` last (ENG-676). It is safe to run more than once. It adds the free plan pick, the NMLS check columns, `lo_nmls_checks`, `lo_flyer_usage`, the unique verified NMLS ID index and `lo_publish_flyer`. It drops the old credit debit and top-up functions and turns off `auto_top_up`. It backfills `nmls_verified_id` for profiles support already verified by hand. It replaces the owner lock and the publish rule, so paste it again after any re-run of `lo-publish.sql`, `lo-billing.sql` or `lo-attestation.sql`.

Netlify environment variables (never commit the values):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only; the email-code route uses it to ask Supabase Auth for the code)
- `RESEND_API_KEY` (server only; the code is mailed from `Dett <noreply@dett.io>`)
- `STRIPE_SECRET_KEY` (server only)
- `STRIPE_WEBHOOK_SECRET` (server only)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_PRICE_BASE_MONTHLY` (server only; Stripe Price id for the $5/mo base plan)
- `STRIPE_PRICE_BASE_ANNUAL` (server only; Stripe Price id for the $54/yr base plan)
- `STRIPE_PRICE_EXTRA_CALCULATOR` (server only; Stripe Price id, $1/mo, licensed per extra calculator)
- `STRIPE_PRICE_ALL_EXTRAS` (server only; Stripe Price id for all 12 extra calculators at $3/mo)
- `STRIPE_PRICE_REMOVE_BRANDING` (server only; Stripe Price id for Remove branding at $20/mo)
- `NMLS_LOOKUP_URL` (server only; https base URL of a licensed NMLS data feed. Unset means every NMLS check fails closed)
- `NMLS_LOOKUP_TOKEN` (server only; bearer token for that feed)
- `NMLS_LOOKUP_SOURCE` (optional; short label stored with each check)

Supabase Auth settings (manual, not in code):

1. Authentication → Sign In / Providers → Email. Leave the email provider on so one-time codes work. Set **Email OTP expiration** to `600` seconds (10 minutes). Leave the OTP length at 6 digits. Leave sign-ups enabled so a first-time loan officer can request a code. If that page has a password sign-in control, turn it off. This app never calls password sign-up or password sign-in.
2. Automatic identity linking. Supabase Auth links identities that share a verified email to one `auth.users` row. That is the default, so an email code and Google sign-in for the same address become one user and one profile. Confirm the project still uses that default. If a control named automatic linking is shown, leave it on. Manual linking (Authentication → Settings → Allow manual linking) is a separate switch and is not required. See [Identity Linking](https://supabase.com/docs/guides/auth/auth-identity-linking).
3. Google. In Google Cloud Console, create an OAuth client (Web application). Add authorized JavaScript origins for `https://dett.io`, `http://localhost:3000`, and the Netlify preview origins you use. Add one authorized redirect URI: the Supabase callback `https://<project-ref>.supabase.co/auth/v1/callback` (it is also shown on the Google provider page). Paste the client ID and client secret only into Supabase → Authentication → Sign In / Providers → Google. Do not put them in this repo, in Netlify environment variables, or in chat.
4. Supabase → Authentication → URL Configuration. Set the site URL to `https://dett.io`. Add redirect URLs:
   - `https://dett.io/lo/auth/callback`
   - `http://localhost:3000/lo/auth/callback`
   - `https://*.netlify.app/lo/auth/callback` (or each preview origin, if the project does not accept a wildcard)

### Loan officer billing (Stripe)

Every loan officer starts on the free plan. No credit card is needed. A free page is a normal NMLS-verified LO page with the photo, name, contact buttons and 1 calculator of the officer's choice (`free_calculator_slug`, any of the 16). Free pages always show "Powered by Dett.io". Save and share, lead email, analytics, QR codes and property flyers are paid features. The server checks the plan on each of those routes and returns 403 on the free plan. The editor shows an upgrade prompt where a free officer reaches one.

After the NMLS ID is verified, the editor offers Stripe Checkout for the paid plan. Card numbers are entered on Stripe Checkout. This app has no card fields. Checkout success and cancel both return to `/lo/edit`. If the subscription lapses or is canceled, the page falls back to the free plan. It stays public. Saved paid calculator picks stay stored and come back on resubscribe. Billing-exempt sample pages skip checkout, flyer charges and calculator limits.

The paid plan is $5/mo or $54/yr and includes 4 calculators. Extra calculators are $1/mo each, or $3/mo for all 12 extras. At 3 extras the plan uses the all-extras price. Swapping a calculator does not change the price. Remove branding is $20/mo and hides "Powered by Dett.io" only. The line "Dett.io is not a lender" stays. Annual checkout bills the base for the year and the add-ons for the first month. Price ids come from the env vars above.

After signup, plan changes update the Stripe subscription with standard proration (`create_prorations`).

Property flyers last 45 days. When one expires, `/lo/{slug}/p/{pageId}` responds with a 302 redirect to `/lo/{slug}`. The first 2 flyers are free per NMLS ID, counted in `lo_flyer_usage` across every account that ever used that ID. A changed email or a new account does not reset them. After that, any old credit-pack balance is spent first (200 cents per flyer). Then each flyer is a $2 off-session charge to the card saved by Checkout, with an emailed receipt. If the charge fails, the flyer is not published. If the flyer cannot be saved after a charge, the charge is refunded. `lo_publish_flyer` enforces the count under a lock on the NMLS ID. The old $20 opening credit pack and auto top-up are gone. The credit ledger stays as read-only history.

When the Stripe env vars are missing, checkout responds that billing is not available and does not crash. The public sample pages stay readable.

Stripe Dashboard setup (do this in Stripe, then put only the ids and keys in Netlify):

1. Create these Prices and copy each Price id (`price_...`) into the matching Netlify env var. Do not put the ids in the repo.
   - `STRIPE_PRICE_BASE_MONTHLY`: $5.00 USD, monthly
   - `STRIPE_PRICE_BASE_ANNUAL`: $54.00 USD, yearly
   - `STRIPE_PRICE_EXTRA_CALCULATOR`: $1.00 USD, monthly, quantity is the extra calculator count
   - `STRIPE_PRICE_ALL_EXTRAS`: $3.00 USD, monthly
   - `STRIPE_PRICE_REMOVE_BRANDING`: $20.00 USD, monthly
2. Developers, API keys. Put the secret key in `STRIPE_SECRET_KEY` and the publishable key in `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`. The publishable key is not used to collect card data.
3. Developers, Webhooks, Add endpoint.
   - Endpoint URL: `https://dett.io/api/stripe/webhook`
   - Events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
   - Copy the signing secret into `STRIPE_WEBHOOK_SECRET`
4. A preview deploy needs its own endpoint (`https://<deploy-name>.netlify.app/api/stripe/webhook`) and its own signing secret if you want webhooks there. Production uses the `https://dett.io` endpoint above.

Flyer charges use the card saved by Checkout. They do not need a Price id or another webhook event. Canceling or marking a subscription past due in the Stripe Dashboard sends `customer.subscription.updated` or `customer.subscription.deleted`. That moves the page to the free plan. A Customer Portal for self-serve cancel can be added later. Do not put key values in the repo or in chat.

### Email Setup (Resend)

1. Sign up at [resend.com](https://resend.com)
2. Create an API key in your Resend dashboard
3. Add your domain or use Resend's test domain
4. Update the `from` address in `app/api/send-results/route.ts` to match your verified domain
5. Add `RESEND_API_KEY` to `.env.local`

**Note:** With Resend's free tier, you can send up to 100 emails/day for testing.

### Development

```bash
# Run development server
npm run dev

# Open http://localhost:3000
```

### Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

## 📁 Project Structure

```
dett/
├── app/                          # Next.js App Router pages
│   ├── page.tsx                 # Home page
│   ├── learn/                   # Educational content
│   ├── calculators/             # Calculator hub + individual calculators
│   │   ├── page.tsx            # Calculators hub
│   │   ├── mortgage-cost/      # True monthly cost calculator
│   │   ├── refinance/          # Refinance calculator
│   │   └── payoff/             # Pay off faster calculator
├── components/                   # Reusable React components
│   └── CalculatorLayout.tsx    # Shared calculator page layout
├── lib/                         # Core business logic
│   ├── calculators/            # Calculator engine (pure functions)
│   │   ├── types.ts           # TypeScript interfaces
│   │   ├── mortgageCost.ts    # Mortgage calculations
│   │   ├── refinance.ts       # Refinance calculations
│   │   ├── extraPayment.ts    # Extra payment calculations
│   │   └── index.ts           # Exports
│   └── supabase/               # Database client & types
│       ├── client.ts          # Supabase client
│       ├── types.ts           # Database types
│       └── schema.sql         # Database schema
├── .env.example                 # Environment variables template
├── netlify.toml                # Netlify configuration
└── README.md                   # This file
```

## 🧮 Calculator Architecture

Calculators are built with a clean separation of concerns:

1. **Pure calculation functions** (`lib/calculators/*.ts`) - No side effects, fully testable
2. **UI components** (`app/calculators/*/page.tsx`) - Handle user input and display results
3. **Shared types** (`lib/calculators/types.ts`) - Type safety across the app

Each calculator returns a `CalculatorResult` with:
- `summary` - Plain English explanation
- `details` - Key numbers and metrics
- `chartData` - Data for visualizations
- `insights` - Contextual tips and warnings

## 🚢 Deployment

### Netlify (Recommended)

1. Connect your GitHub repo to Netlify
2. Set build command: `npm run build`
3. Set publish directory: `.next`
4. Add environment variables in Netlify dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `RENTCAST_API_KEY` (server-only; property facts)
   - `SUPABASE_SERVICE_ROLE_KEY` (server only; property-facts cache and loan officer email codes)
   - `RESEND_API_KEY` (server only)
   - `STRIPE_SECRET_KEY` (server only)
   - `STRIPE_WEBHOOK_SECRET` (server only)
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - `STRIPE_PRICE_BASE_MONTHLY`, `STRIPE_PRICE_BASE_ANNUAL`, `STRIPE_PRICE_EXTRA_CALCULATOR`, `STRIPE_PRICE_ALL_EXTRAS`, `STRIPE_PRICE_REMOVE_BRANDING` (server only; Stripe Price ids)
   - `NMLS_LOOKUP_URL`, `NMLS_LOOKUP_TOKEN` (server only; licensed NMLS feed for the one-time check)

Google OAuth client secrets go in Supabase Auth settings, not in Netlify. Stripe key values stay in Netlify env vars. See "Loan officer sign-in" and "Loan officer billing (Stripe)" above.
5. Deploy!

Netlify will automatically:
- Build on every push
- Create preview deployments for PRs
- Handle Next.js server-side rendering

### Manual Deployment

```bash
# Build the project
npm run build

# Deploy .next directory to your hosting provider
```

## 🔒 Security & Privacy

- No user tracking or analytics (by design)
- Anonymous calculator sessions (no PII required)
- Row-level security enabled in Supabase
- All calculations happen client-side (no data sent to server during calculation)
- Optional email-based accounts for saving scenarios (future feature)

## 🎨 Design System

- **Colors**: Slate palette (calm, professional)
- **Typography**: System fonts (fast, accessible)
- **Spacing**: Generous whitespace
- **Components**: Rounded corners, subtle shadows, clear hierarchy
- **Tone**: Calm, empowering, educational

## 📝 Future Enhancements

- [ ] Scenario saving and comparison (A/B/C)
- [ ] Shareable calculator URLs
- [ ] More calculators (student loans, credit cards, auto loans)
- [ ] Interactive charts with tooltips
- [ ] PDF export of results
- [ ] Email-based accounts (optional)
- [ ] Calculator history
- [ ] Mobile app

## 🤝 Contributing

This is a consumer education project. Contributions welcome!

## 📄 License

MIT License - See LICENSE file for details

## 💡 Philosophy

Most financial calculators are built by lenders to sell you loans. They hide the true cost, focus on monthly payments, and make refinancing seem like a no-brainer.

Dett exists to show you the truth. Every number explained. Every tradeoff visible. No agenda except helping you make better decisions.

---

Built with ❤️ for consumers who deserve better.
