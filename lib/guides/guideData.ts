import {
  DOWN_PAYMENT_EXAMPLE_DTI_HREF,
  DOWN_PAYMENT_EXAMPLE_HREF,
  DOWN_PAYMENT_GUIDE_DESCRIPTION,
  DOWN_PAYMENT_GUIDE_REVIEWED_ISO,
  DOWN_PAYMENT_GUIDE_SLUG,
  DOWN_PAYMENT_GUIDE_TITLE,
} from '@/lib/guides/downPaymentGuideExample';
import {
  EXAMPLE_AMORTIZATION_HREF,
  EXAMPLE_DTI_HREF,
  MORTGAGE_INTEREST_GUIDE_DESCRIPTION,
  MORTGAGE_INTEREST_GUIDE_REVIEWED_ISO,
  MORTGAGE_INTEREST_GUIDE_SLUG,
  MORTGAGE_INTEREST_GUIDE_TITLE,
} from '@/lib/guides/mortgageInterestGuideExample';
import {
  RATE_SENSITIVITY_EXAMPLE_DTI_HREF,
  RATE_SENSITIVITY_EXAMPLE_HREF,
  RATE_SENSITIVITY_GUIDE_DESCRIPTION,
  RATE_SENSITIVITY_GUIDE_REVIEWED_ISO,
  RATE_SENSITIVITY_GUIDE_SLUG,
  RATE_SENSITIVITY_GUIDE_TITLE,
} from '@/lib/guides/rateSensitivityGuideExample';
import {
  DTI_BEFORE_BUYING_GUIDE_DESCRIPTION,
  DTI_BEFORE_BUYING_GUIDE_REVIEWED_ISO,
  DTI_BEFORE_BUYING_GUIDE_SLUG,
  DTI_BEFORE_BUYING_GUIDE_TITLE,
  DTI_CAR_PAID_OFF_HREF,
  DTI_TARGET_HREF,
} from '@/lib/guides/dtiBeforeBuyingGuideExample';
import {
  EXAMPLE_FIVE_YEAR_HREF,
  EXAMPLE_TIMELINE_HREF,
  TIMELINE_GUIDE_DESCRIPTION,
  TIMELINE_GUIDE_REVIEWED_ISO,
  TIMELINE_GUIDE_SLUG,
  TIMELINE_GUIDE_TITLE,
} from '@/lib/guides/timelineMoveGuideExample';
import {
  EXAMPLE_FULL_HREF,
  EXAMPLE_RECAST_SAFE_HREF,
  EXAMPLE_REFI_SAFE_HREF,
  RECAST_GUIDE_DESCRIPTION,
  RECAST_GUIDE_REVIEWED_ISO,
  RECAST_GUIDE_SLUG,
  RECAST_GUIDE_TITLE,
} from '@/lib/guides/recastLumpSumGuideExample';
import {
  DTI_CASH_OUT_HREF,
  DTI_EQUITY_HREF,
  DTI_TODAY_HREF,
  EXAMPLE_CASH_OUT_HREF,
  HELOC_VS_CASH_OUT_GUIDE_DESCRIPTION,
  HELOC_VS_CASH_OUT_GUIDE_REVIEWED_ISO,
  HELOC_VS_CASH_OUT_GUIDE_SLUG,
  HELOC_VS_CASH_OUT_GUIDE_TITLE,
} from '@/lib/guides/helocVsCashOutGuideExample';
import {
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_DESCRIPTION,
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_ISO,
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SLUG,
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_TITLE,
  DTI_EXTRA_200_HREF as CAR_LOAN_DTI_EXTRA_200_HREF,
  DTI_EXTRA_600_HREF as CAR_LOAN_DTI_EXTRA_600_HREF,
  DTI_TODAY_HREF as CAR_LOAN_DTI_TODAY_HREF,
  EXAMPLE_PAYOFF_HREF,
} from '@/lib/guides/carLoanPayoffOrInvestGuideExample';
import {
  BUYDOWN_GUIDE_DESCRIPTION,
  BUYDOWN_GUIDE_REVIEWED_ISO,
  BUYDOWN_GUIDE_SLUG,
  BUYDOWN_GUIDE_TITLE,
  DTI_YEAR1_HREF,
  DTI_YEAR2_HREF,
  DTI_YEAR3_HREF,
  EXAMPLE_FIVE_YEAR_HREF as BUYDOWN_FIVE_YEAR_HREF,
  EXAMPLE_TIMELINE_HREF as BUYDOWN_TIMELINE_HREF,
} from '@/lib/guides/buydownGuideExample';
import {
  DTI_CURRENT_HREF as REFINANCE_FIFTEEN_DTI_CURRENT_HREF,
  DTI_FIFTEEN_HREF as REFINANCE_FIFTEEN_DTI_FIFTEEN_HREF,
  EXAMPLE_PAYOFF_HREF as REFINANCE_FIFTEEN_PAYOFF_HREF,
  EXAMPLE_REFINANCE_HREF as REFINANCE_FIFTEEN_REFINANCE_HREF,
  REFINANCE_FIFTEEN_YEAR_GUIDE_DESCRIPTION,
  REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_ISO,
  REFINANCE_FIFTEEN_YEAR_GUIDE_SLUG,
  REFINANCE_FIFTEEN_YEAR_GUIDE_TITLE,
} from '@/lib/guides/refinanceFifteenYearGuideExample';

export interface Guide {
  slug: string;
  title: string;
  description: string;
  category: 'salary' | 'decision' | 'cost';
  readTime: string;
  calculators: { name: string; href: string }[];
  /** ISO publication date for Article JSON-LD. Omit to keep the original guide batch date. */
  datePublished?: string;
  /** ISO date for Article JSON-LD dateModified. Omit to match datePublished. */
  dateModified?: string;
  /** Talking-head intro. When set, the guide layout embeds the player and VideoObject JSON-LD. */
  video?: {
    muxPlaybackId: string;
    title: string;
    description: string;
    durationSeconds: number;
    uploadDate: string; // YYYY-MM-DD
  };
}

export const guides: Guide[] = [
  {
    slug: 'how-much-house-can-i-afford-by-salary',
    title: 'How Much House Can I Afford on My Salary?',
    description:
      "Salary-band estimates from $40K to $200K using Dett's affordability calculator math, illustrative 7.11% PMMS rate (week of Nov 12, 2026), and common DTI guidelines. Estimates only, not a loan offer.",
    category: 'salary',
    readTime: '10 min',
    video: {
      muxPlaybackId: '02m00LA2MnS4jsDeHudKv7AXhY6mCmGEntqEkuqQ7j7Ho',
      title: 'How Much House Can I Afford on My Salary?',
      description:
        'Estimates from $40,000 to $200,000 a year using common debt-to-income guidelines, counting monthly debts, taxes and insurance, with the affordability calculator.',
      durationSeconds: 26,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'How Much House Can I Afford?',
        href: '/calculators/affordability?annualIncome=100000&monthlyDebts=400&downPayment=40000&interestRate=7.11&loanTerm=30&propertyTaxRate=1.2&homeInsuranceAnnual=1800&hoaFees=0&creditScore=740',
      },
      {
        name: 'Mortgage Calculator',
        href: '/calculators/mortgage-cost?homePrice=340500&downPayment=40000&interestRate=7.11&loanTerm=30&propertyTax=4086&homeInsurance=1800&hoaFees=0&creditScore=740&pmi=0',
      },
      {
        name: 'DTI Calculator',
        href: '/calculators/dti?monthlyGrossIncome=8333&mortgagePayment=2021&propertyTax=4086&homeInsurance=1800&hoaFees=0&carPayments=0&studentLoans=0&creditCardMinimums=0&personalLoans=0&childSupport=0&otherDebts=400',
      },
      { name: 'Down Payment Strategy', href: '/calculators/down-payment' },
    ],
  },
  // Decision articles
  {
    slug: 'pay-extra-mortgage-or-invest',
    title: 'Should I Pay Extra on My Mortgage or Invest the Money?',
    description:
      'Compare prepaying principal vs investing the same cash with identical monthly outflow. Worked examples use Dett\'s payoff calculator and a 6.75% illustrative mortgage rate, not investment advice.',
    category: 'decision',
    readTime: '8 min',
    video: {
      muxPlaybackId: 'DRE9xUSqtoxbQT6dNkGBOx5IOU02QWARXE9qnf9rq01fc',
      title: 'Should I Pay Extra on My Mortgage or Invest the Money?',
      description:
        'Compares prepaying principal with investing the same monthly amount and lays out the tradeoffs, with the payoff calculator (not investment advice).',
      durationSeconds: 28,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'Pay Off Faster (prepay vs invest)',
        href: '/calculators/payoff?loanAmount=360000&interestRate=6.75&loanTerm=30&extraMonthlyPayment=300&investmentReturn=7',
      },
      {
        name: 'Pay Off Faster (lump sum)',
        href: '/calculators/payoff?loanAmount=360000&interestRate=6.75&loanTerm=30&lumpSumAmount=10000&lumpSumYear=3&investmentReturn=7',
      },
    ],
  },
  {
    slug: 'cash-out-refinance-pay-credit-card-debt',
    title: 'Is a Cash-Out Refinance Worth It to Pay Off Credit Card Debt?',
    description:
      'Weigh closing costs, payment shock, secured vs unsecured debt, and the risk of running cards back up. Example uses the cash-out refinance calculator, not a loan offer.',
    category: 'decision',
    readTime: '9 min',
    video: {
      muxPlaybackId: 'b6NLJ1Dr01qlDBtOVv2DH72nEQ7vl5BnHM26VAewJ0202o',
      title: 'Is a Cash-Out Refinance Worth It to Pay Off Credit Card Debt?',
      description:
        'Weighs closing costs, the new monthly payment, moving card debt onto your home and the risk of running the cards back up, with the cash-out refinance calculator.',
      durationSeconds: 29,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'Cash-Out Refinance (card payoff example)',
        href: '/calculators/cash-out-refi?currentBalance=280000&currentRate=4.5&yearsRemaining=25&homeValue=500000&cashOutAmount=25000&newRate=6.75&newTerm=30&closingCosts=8000&alternativeRate=22',
      },
      {
        name: 'DTI Calculator',
        href: '/calculators/dti',
      },
    ],
  },
  {
    slug: 'car-student-loans-house-affordability',
    title: 'How Car Payments and Student Loans Change How Much House You Can Afford',
    description:
      'Auto and student loan payments count in DTI and shrink affordability. Worked examples at $100K income with prefilled DTI and affordability calculators.',
    category: 'decision',
    readTime: '8 min',
    video: {
      muxPlaybackId: 'k7wVWteNisMeofnwhAOYhrkDg4GWTHwG2HRJ1ThrStY',
      title: 'How Car Payments and Student Loans Change How Much House You Can Afford',
      description:
        'Auto and student loan payments count in DTI and shrink affordability. Worked examples at $100K income with prefilled DTI and affordability calculators.',
      durationSeconds: 24,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'Affordability (moderate other debts)',
        href: '/calculators/affordability?annualIncome=100000&monthlyDebts=920&downPayment=50000&interestRate=6.75&loanTerm=30&propertyTaxRate=1.2&homeInsuranceAnnual=1800&creditScore=740',
      },
      {
        name: 'DTI (car, student, housing)',
        href: '/calculators/dti?monthlyGrossIncome=8333&carPayments=450&studentLoans=350&creditCardMinimums=120&mortgagePayment=2200&propertyTax=4500&homeInsurance=1800',
      },
      { name: 'Mortgage Calculator', href: '/calculators/mortgage-cost' },
    ],
  },
  {
    slug: 'debt-avalanche-vs-snowball',
    title: 'Debt Avalanche vs. Debt Snowball: Which Payoff Order Fits You?',
    description:
      'Avalanche targets highest APR first; snowball clears the smallest balances for momentum. Examples use the payoff calculator for disciplined extra payments.',
    category: 'decision',
    readTime: '7 min',
    video: {
      muxPlaybackId: 'ay2YKS669O3IDseHE1oEAd3dbqoyU3Pc6grMi1D4T8w',
      title: 'Debt Avalanche vs. Debt Snowball: Which Payoff Order Fits You?',
      description:
        'Avalanche targets highest APR first; snowball clears the smallest balances for momentum. Examples use the payoff calculator for disciplined extra payments.',
      durationSeconds: 27,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'Pay Off Faster (high-rate example)',
        href: '/calculators/payoff?loanAmount=24000&interestRate=22&loanTerm=5&extraMonthlyPayment=400',
      },
      {
        name: 'Pay Off Faster (mortgage habit)',
        href: '/calculators/payoff?loanAmount=200000&interestRate=6.75&loanTerm=30&extraMonthlyPayment=200',
      },
    ],
  },
  {
    slug: 'balance-transfer-vs-personal-loan',
    title: 'Balance Transfer Card vs. Personal Loan for Credit Card Debt',
    description:
      '0% promos vs fixed installment payments: fees, deadlines, and whether the monthly payment fits your budget. DTI examples before and after consolidation.',
    category: 'decision',
    readTime: '8 min',
    video: {
      muxPlaybackId: 'aRMRStB00wDqWQ9zMmWiUDPuZ003l1nSuMWr01N8ygMxiM',
      title: 'Balance Transfer Card vs. Personal Loan for Credit Card Debt',
      description:
        '0% promos vs fixed installment payments: fees, deadlines, and whether the monthly payment fits your budget. DTI examples before and after consolidation.',
      durationSeconds: 27,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'DTI (revolving minimums)',
        href: '/calculators/dti?monthlyGrossIncome=7500&carPayments=350&creditCardMinimums=420',
      },
      {
        name: 'DTI (personal loan payment)',
        href: '/calculators/dti?monthlyGrossIncome=7500&carPayments=350&creditCardMinimums=0&personalLoans=355',
      },
    ],
  },
  {
    slug: 'should-i-refinance',
    title: 'Should I Refinance My Mortgage?',
    description:
      'Refinance break-even is closing costs divided by monthly P&I savings. Then compare how long you will keep the loan. Worked example: a 7.0% to 6.75% refi with $5,000 closing costs. CFPB sources; estimates only.',
    category: 'decision',
    readTime: '9 min',
    video: {
      muxPlaybackId: 'sPBYyKtjMMVUe5V00AblmZRm02AsItUo6th6zs02TSXHnY',
      title: 'Should I Refinance My Mortgage?',
      description:
        "How to find a refinance break-even point (closing costs divided by monthly savings) and compare it to how long you'll keep the loan, with the refinance break-even calculator.",
      durationSeconds: 30,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'Refinance Break-Even (pre-filled)',
        href: '/calculators/refinance?currentBalance=300000&currentRate=7&currentMonthlyPayment=1995&yearsRemaining=28&newRate=6.75&newTerm=30&closingCosts=5000',
      },
      { name: 'Rate Sensitivity', href: '/calculators/interest-sensitivity?loanAmount=300000&baseRate=6.75&loanTerm=30' },
      { name: 'Amortization Schedule', href: '/calculators/amortization?loanAmount=300000&interestRate=6.75&loanTerm=30' },
    ],
  },
  {
    slug: 'rent-vs-buy-guide',
    title: 'Rent vs Buy: The Complete Guide',
    description:
      'Worked rent vs buy example with a pre-filled calculator, crossover year, and links to the comparison page. Full ownership cost vs renting plus invested down payment, not just mortgage payment vs rent.',
    category: 'decision',
    readTime: '10 min',
    video: {
      muxPlaybackId: 'rlpTURMBc02dYm4aIlVeJbnVGkECfrRbv9rOyN200WMYc',
      title: 'Rent vs Buy: The Complete Guide',
      description:
        'Worked rent vs buy example with a pre-filled calculator, crossover year, and links to the comparison page. Full ownership cost vs renting plus invested down payment, not just mortgage payment vs rent.',
      durationSeconds: 27,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'Rent vs Buy (pre-filled)',
        href: '/calculators/rent-vs-buy?homePrice=350000&downPayment=70000&interestRate=6.75&loanTerm=30&monthlyRent=2200&rentInflation=3&homeAppreciation=3&propertyTaxRate=1.2&homeInsuranceAnnual=1800&maintenanceRate=1&pmiRate=0.5&closingCosts=10500&sellingCosts=6&investmentReturn=7&yearsToAnalyze=10',
      },
      {
        name: 'Affordability check',
        href: '/calculators/affordability?annualIncome=95000&monthlyDebts=350&downPayment=70000&interestRate=6.75&loanTerm=30&propertyTaxRate=1.2&homeInsuranceAnnual=1800&creditScore=740',
      },
      {
        name: 'Mortgage Calculator',
        href: '/calculators/mortgage-cost?homePrice=350000&downPayment=70000&interestRate=6.75&loanTerm=30&propertyTaxRate=1.2&homeInsuranceAnnual=1800',
      },
    ],
  },
  {
    slug: 'fha-vs-conventional',
    title: 'FHA vs Conventional: Which Loan Is Right for You?',
    description: 'FHA loans require 3.5% down with a 580 credit score; conventional loans require 3-5% down with a 620+ score. FHA has lifetime mortgage insurance; conventional PMI drops at 80% LTV. Here\'s the full comparison.',
    category: 'decision',
    readTime: '8 min',
    video: {
      muxPlaybackId: 'Urlwi02nRKKMti9iwZ5AV57ipjMeOPqXzSjbD02d75Xss',
      title: 'FHA vs Conventional: Which Loan Is Right for You?',
      description:
        "FHA loans require 3.5% down with a 580 credit score; conventional loans require 3-5% down with a 620+ score. FHA has lifetime mortgage insurance; conventional PMI drops at 80% LTV. Here's the full comparison.",
      durationSeconds: 25,
      uploadDate: '2026-12-11',
    },
    calculators: [
      { name: 'FHA Loan Calculator', href: '/calculators/fha' },
      { name: 'PMI Calculator', href: '/calculators/pmi' },
      { name: 'DTI Calculator', href: '/calculators/dti' },
      { name: 'Mortgage Calculator', href: '/calculators/mortgage-cost' },
    ],
  },
  {
    slug: DOWN_PAYMENT_GUIDE_SLUG,
    title: DOWN_PAYMENT_GUIDE_TITLE,
    description: DOWN_PAYMENT_GUIDE_DESCRIPTION,
    category: 'decision',
    readTime: '9 min',
    datePublished: DOWN_PAYMENT_GUIDE_REVIEWED_ISO,
    dateModified: DOWN_PAYMENT_GUIDE_REVIEWED_ISO,
    video: {
      muxPlaybackId: 'JEWAjKWAatAyjfx8DsdKrHldHe5Uf1vCKHyRrFDE9z00',
      title: 'How Much Should I Put Down on a House?',
      description:
        'Compare 3%, 5%, 10%, and 20% down on one labeled example. It weighs cash left in reserve against the higher payment and PMI, then checks that payment against example income and monthly debts.',
      durationSeconds: 27,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'Down Payment Strategy (labeled example)',
        href: DOWN_PAYMENT_EXAMPLE_HREF,
      },
      {
        name: 'DTI check (10% example)',
        href: DOWN_PAYMENT_EXAMPLE_DTI_HREF,
      },
      { name: 'Mortgage Calculator', href: '/calculators/mortgage-cost' },
    ],
  },
  {
    slug: RATE_SENSITIVITY_GUIDE_SLUG,
    title: RATE_SENSITIVITY_GUIDE_TITLE,
    description: RATE_SENSITIVITY_GUIDE_DESCRIPTION,
    category: 'decision',
    readTime: '8 min',
    datePublished: RATE_SENSITIVITY_GUIDE_REVIEWED_ISO,
    dateModified: RATE_SENSITIVITY_GUIDE_REVIEWED_ISO,
    video: {
      muxPlaybackId: 'w93VbXuXYS39VOs52yeTgJ3zJGAOOi3pJ2atiKTxlWE',
      title: 'How Much Does a Higher Rate Change My Mortgage Payment?',
      description:
        'See how a 0.5% or 1% higher rate changes the monthly payment on one labeled example, then check each payment against example income and monthly debts.',
      durationSeconds: 27,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'Rate Sensitivity (labeled example)',
        href: RATE_SENSITIVITY_EXAMPLE_HREF,
      },
      {
        name: 'DTI check (example default rate)',
        href: RATE_SENSITIVITY_EXAMPLE_DTI_HREF,
      },
      { name: 'Mortgage Calculator', href: '/calculators/mortgage-cost' },
    ],
  },
  // Cost articles
  {
    slug: 'va-funding-fee-and-waiver',
    title: 'How Is the VA Funding Fee Calculated, and When Is It Waived?',
    description:
      'VA funding fee rates by loan purpose, down payment tier, and first vs subsequent use, plus who qualifies for a full waiver. Worked examples match Dett\'s VA calculator and VA.gov charts (effective April 7, 2023). Estimates only.',
    category: 'cost',
    readTime: '8 min',
    video: {
      muxPlaybackId: 'R3glkrT9grjyGjt00u2WxAL101s4Z71vIPk3M00MGjuXg4',
      title: 'How Is the VA Funding Fee Calculated, and When Is It Waived?',
      description:
        "VA funding fee rates by loan purpose, down payment tier, and first vs subsequent use, plus who qualifies for a full waiver. Worked examples match Dett's VA calculator and VA.gov charts (effective April 7, 2023). Estimates only.",
      durationSeconds: 27,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'VA Loan Calculator',
        href: '/calculators/va?homePrice=400000&downPaymentPercent=0&loanPurpose=purchase&firstTimeUse=true&disabilityExempt=false',
      },
      {
        name: 'VA Loan Calculator (5% down)',
        href: '/calculators/va?homePrice=400000&downPaymentPercent=5&loanPurpose=purchase&firstTimeUse=true&disabilityExempt=false',
      },
      {
        name: 'VA Loan Calculator (funding fee waived)',
        href: '/calculators/va?homePrice=400000&downPaymentPercent=0&loanPurpose=purchase&firstTimeUse=true&disabilityExempt=true',
      },
      { name: 'Mortgage Calculator', href: '/calculators/mortgage-cost' },
    ],
  },
  {
    slug: 'what-are-closing-costs',
    title: 'What Are Closing Costs? A Complete Breakdown',
    description: 'Closing costs are 2-5% of the purchase price and include lender fees, title insurance, appraisal, and prepaid taxes/insurance. On a $400K home, expect $8,000-$20,000. Here\'s every fee explained.',
    category: 'cost',
    readTime: '7 min',
    video: {
      muxPlaybackId: 'onxPyHTIt3IPeI2Y4k1D8NZSExjUoYBeLSJNhMxgDCw',
      title: 'What Are Closing Costs? A Complete Breakdown',
      description:
        "Closing costs are 2-5% of the purchase price and include lender fees, title insurance, appraisal, and prepaid taxes/insurance. On a $400K home, expect $8,000-$20,000. Here's every fee explained.",
      durationSeconds: 26,
      uploadDate: '2026-12-11',
    },
    calculators: [
      { name: 'Closing Cost Estimator', href: '/calculators/closing-costs' },
      { name: 'Down Payment Strategy', href: '/calculators/down-payment' },
      { name: 'Mortgage Calculator', href: '/calculators/mortgage-cost' },
    ],
  },
  {
    slug: 'how-much-is-pmi',
    title: 'How Much Is PMI and How to Avoid It',
    description:
      'What PMI costs, when it ends at 78% and 80% LTV (CFPB / Homeowners Protection Act), how FHA MIP differs (HUD), and a pre-filled calculator example on a $400,000 home with 10% down.',
    category: 'cost',
    readTime: '9 min',
    video: {
      muxPlaybackId: 'qykgpgaBBeSD4HXdBOw3XXuv2ysMR1nY0100Y42MdVzMc',
      title: 'How Much Is PMI and How to Avoid It',
      description:
        'What PMI costs, when it ends at 78% and 80% LTV (CFPB / Homeowners Protection Act), how FHA MIP differs (HUD), and a pre-filled calculator example on a $400,000 home with 10% down.',
      durationSeconds: 26,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'PMI Calculator (pre-filled)',
        href: '/calculators/pmi?homePrice=400000&downPaymentPercent=10&loanAmount=360000&interestRate=6.75&loanTerm=30&creditScore=720&pmiType=borrower-paid',
      },
      { name: 'Down Payment Strategy', href: '/calculators/down-payment' },
      {
        name: 'Pay Off Faster (reach 80% sooner)',
        href: '/calculators/payoff?loanAmount=360000&interestRate=6.75&loanTerm=30&extraMonthlyPayment=200',
      },
      { name: 'Mortgage Calculator', href: '/calculators/mortgage-cost' },
    ],
  },
  {
    slug: 'true-monthly-mortgage-payment',
    title: 'Understanding Your True Monthly Mortgage Payment',
    description: 'Your true monthly mortgage payment is 25-40% higher than the principal and interest your lender quotes. Property taxes, insurance, PMI, and HOA fees add $500-$1,500/month. Here\'s the full breakdown.',
    category: 'cost',
    readTime: '7 min',
    video: {
      muxPlaybackId: 'KW2qmaSsQglu5MlVTQ9ki02NrrJ3fP02d1EE6Vyx5ul6g',
      title: 'Understanding Your True Monthly Mortgage Payment',
      description:
        "Your true monthly mortgage payment is 25-40% higher than the principal and interest your lender quotes. Property taxes, insurance, PMI, and HOA fees add $500-$1,500/month. Here's the full breakdown.",
      durationSeconds: 27,
      uploadDate: '2026-12-11',
    },
    calculators: [
      { name: 'Mortgage Calculator', href: '/calculators/mortgage-cost' },
      { name: 'PMI Calculator', href: '/calculators/pmi' },
      { name: 'Closing Cost Estimator', href: '/calculators/closing-costs' },
    ],
  },
  {
    slug: MORTGAGE_INTEREST_GUIDE_SLUG,
    title: MORTGAGE_INTEREST_GUIDE_TITLE,
    description: MORTGAGE_INTEREST_GUIDE_DESCRIPTION,
    category: 'cost',
    readTime: '9 min',
    datePublished: MORTGAGE_INTEREST_GUIDE_REVIEWED_ISO,
    dateModified: MORTGAGE_INTEREST_GUIDE_REVIEWED_ISO,
    video: {
      muxPlaybackId: 'mNCW34ipZCVljBp9CFvFvJN8cbAqFxFWMHkUPxV4m6E',
      title: 'Why Is Most of My Mortgage Payment Going to Interest?',
      description:
        'On one labeled loan, see why early payments are mostly interest, when principal passes interest, and whether that payment fits example income and monthly debts.',
      durationSeconds: 28,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'Amortization Schedule (labeled example)',
        href: EXAMPLE_AMORTIZATION_HREF,
      },
      {
        name: 'DTI check (example household)',
        href: EXAMPLE_DTI_HREF,
      },
      { name: 'Mortgage Calculator', href: '/calculators/mortgage-cost' },
    ],
  },
  {
    slug: DTI_BEFORE_BUYING_GUIDE_SLUG,
    title: DTI_BEFORE_BUYING_GUIDE_TITLE,
    description: DTI_BEFORE_BUYING_GUIDE_DESCRIPTION,
    category: 'decision',
    readTime: '8 min',
    datePublished: DTI_BEFORE_BUYING_GUIDE_REVIEWED_ISO,
    dateModified: DTI_BEFORE_BUYING_GUIDE_REVIEWED_ISO,
    video: {
      muxPlaybackId: '8hOe1OnZxnGlSg7veuKrC4az3dEC5PdqnpBVd3002cjk',
      title: 'What Debt-to-Income Ratio Should I Have Before Buying a House?',
      description:
        'One labeled example household walks a target house payment through front-end and back-end debt-to-income, then shows how paying off the car payment or lowering the card minimum changes the ratios.',
      durationSeconds: 29,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'DTI calculator (labeled example)',
        href: DTI_TARGET_HREF,
      },
      {
        name: 'DTI calculator (car payment removed)',
        href: DTI_CAR_PAID_OFF_HREF,
      },
      { name: 'Mortgage Calculator', href: '/calculators/mortgage-cost' },
    ],
  },
  {
    slug: TIMELINE_GUIDE_SLUG,
    title: TIMELINE_GUIDE_TITLE,
    description: TIMELINE_GUIDE_DESCRIPTION,
    category: 'decision',
    readTime: '9 min',
    datePublished: TIMELINE_GUIDE_REVIEWED_ISO,
    dateModified: TIMELINE_GUIDE_REVIEWED_ISO,
    video: {
      muxPlaybackId: '3dYCdJhnIjP1UjBKSRNsbFOC00Ihtkx1QqTnkYzfoXwQ',
      title: 'If I Plan to Move in Five to Seven Years, How Do a 30-Year Fixed, a 15-Year Fixed, an ARM, and Points Compare?',
      description:
        'One labeled household compares a 30-year fixed, the same loan with discount points, a 5/6 ARM, and a 15-year fixed over a seven-year stay, including upfront points and the balance left at sale, then checks each payment against income and other monthly debts.',
      durationSeconds: 27,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'Which Loan Fits My Timeline? (seven-year example)',
        href: EXAMPLE_TIMELINE_HREF,
      },
      {
        name: 'Which Loan Fits My Timeline? (five-year example)',
        href: EXAMPLE_FIVE_YEAR_HREF,
      },
    ],
  },
  {
    slug: RECAST_GUIDE_SLUG,
    title: RECAST_GUIDE_TITLE,
    description: RECAST_GUIDE_DESCRIPTION,
    category: 'decision',
    readTime: '9 min',
    datePublished: RECAST_GUIDE_REVIEWED_ISO,
    dateModified: RECAST_GUIDE_REVIEWED_ISO,
    video: {
      muxPlaybackId: 'TOVTLtyaFAJLNOyfP7X9YUTlPVNOVOBQcCeV5DODwZA',
      title: 'Recast, Refinance, or Prepay a Lump Sum on Your Mortgage',
      description:
        'A 30-second overview comparing a mortgage recast, refinance, principal prepayment, and keeping cash in reserves for a lump sum.',
      durationSeconds: 29,
      uploadDate: '2026-12-11',
    },
    calculators: [
      {
        name: 'Recast vs Refinance (full lump sum)',
        href: EXAMPLE_FULL_HREF,
      },
      {
        name: 'Recast vs Refinance (reserve-safe recast)',
        href: EXAMPLE_RECAST_SAFE_HREF,
      },
      {
        name: 'Recast vs Refinance (reserve-safe refinance)',
        href: EXAMPLE_REFI_SAFE_HREF,
      },
    ],
  },
  {
    slug: HELOC_VS_CASH_OUT_GUIDE_SLUG,
    title: HELOC_VS_CASH_OUT_GUIDE_TITLE,
    description: HELOC_VS_CASH_OUT_GUIDE_DESCRIPTION,
    category: 'decision',
    readTime: '8 min',
    datePublished: HELOC_VS_CASH_OUT_GUIDE_REVIEWED_ISO,
    dateModified: HELOC_VS_CASH_OUT_GUIDE_REVIEWED_ISO,
    video: {
      muxPlaybackId: 'jALwNaOIXX2ECDUgxYXLny6D2fVO5j6PURGSuqOIlhQ',
      title: 'HELOC vs Cash-Out Refinance: Which Fits When You Want to Keep Your Low Mortgage Rate?',
      description:
        'One labeled household with a 3.25% mortgage compares a cash-out refinance with a fixed home equity loan for $40,000 of card debt, including monthly payments, total paid, and whether each payment fits example income and monthly debts.',
      durationSeconds: 29,
      uploadDate: '2026-12-15',
    },
    calculators: [
      {
        name: 'Cash-Out Refinance (labeled example)',
        href: EXAMPLE_CASH_OUT_HREF,
      },
      {
        name: 'DTI check (today, with card minimums)',
        href: DTI_TODAY_HREF,
      },
      {
        name: 'DTI check (after cash-out refinance)',
        href: DTI_CASH_OUT_HREF,
      },
      {
        name: 'DTI check (after home equity loan)',
        href: DTI_EQUITY_HREF,
      },
    ],
  },
  {
    slug: CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SLUG,
    title: CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_TITLE,
    description: CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_DESCRIPTION,
    category: 'decision',
    readTime: '8 min',
    datePublished: CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_ISO,
    dateModified: CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_ISO,
    video: {
      muxPlaybackId: '601J8s9rYLXJ9eGDQ1QVfeNT9bQU1sRvXxTshs3ZJwOU',
      title: 'Should I Pay Off My Car Loan Early or Invest the Extra Money?',
      description:
        'One labeled household with a $24,000 car loan at a 6.5% example rate compares paying $200 a month extra with investing that money, including interest saved, months to payoff, and whether the bigger payment fits example income and monthly debts.',
      durationSeconds: 29,
      uploadDate: '2026-12-18',
    },
    calculators: [
      {
        name: 'Pay Off Faster (prepay vs invest)',
        href: EXAMPLE_PAYOFF_HREF,
      },
      {
        name: 'DTI check (today)',
        href: CAR_LOAN_DTI_TODAY_HREF,
      },
      {
        name: 'DTI check (with $200 a month extra)',
        href: CAR_LOAN_DTI_EXTRA_200_HREF,
      },
      {
        name: 'DTI check (with $600 a month extra)',
        href: CAR_LOAN_DTI_EXTRA_600_HREF,
      },
    ],
  },
  {
    slug: BUYDOWN_GUIDE_SLUG,
    title: BUYDOWN_GUIDE_TITLE,
    description: BUYDOWN_GUIDE_DESCRIPTION,
    category: 'decision',
    readTime: '8 min',
    datePublished: BUYDOWN_GUIDE_REVIEWED_ISO,
    dateModified: BUYDOWN_GUIDE_REVIEWED_ISO,
    video: {
      muxPlaybackId: '6zRN5yQdDTJG6p7i021LvGGzYotr9ElIGfHm9BLz5q3s',
      title: 'Is a 2-1 Buydown Worth It? What the Payment Does After Year Two',
      description:
        'One labeled household offered a 2-1 buydown on a $320,000 loan at a 6.75% example note rate sees how the payment starts lower, steps up each year, and returns to the full note payment, what the buydown costs, and whether the full payment fits example income and monthly debts.',
      durationSeconds: 30,
      uploadDate: '2026-12-22',
    },
    calculators: [
      {
        name: 'Which Loan Fits My Timeline? (seven-year example)',
        href: BUYDOWN_TIMELINE_HREF,
      },
      {
        name: 'Which Loan Fits My Timeline? (five-year example)',
        href: BUYDOWN_FIVE_YEAR_HREF,
      },
      {
        name: 'DTI check (year 1 of the buydown)',
        href: DTI_YEAR1_HREF,
      },
      {
        name: 'DTI check (year 2 of the buydown)',
        href: DTI_YEAR2_HREF,
      },
      {
        name: 'DTI check (year 3 and after, full note payment)',
        href: DTI_YEAR3_HREF,
      },
    ],
  },
  {
    slug: REFINANCE_FIFTEEN_YEAR_GUIDE_SLUG,
    title: REFINANCE_FIFTEEN_YEAR_GUIDE_TITLE,
    description: REFINANCE_FIFTEEN_YEAR_GUIDE_DESCRIPTION,
    category: 'decision',
    readTime: '8 min',
    datePublished: REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_ISO,
    dateModified: REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_ISO,
    video: {
      muxPlaybackId: 'RiqcLWJpRAu6K101fLhm00lJqFklSg4MEFZpfls01kJJHs',
      title:
        'Should I Refinance My 30-Year Mortgage Into a 15-Year Loan? The Higher Payment and the Extra-Payment Alternative',
      description:
        'One labeled household with a $310,000 balance and 27 years left compares refinancing into a 15-year loan at a 6.0% example rate with keeping the current loan and paying $585 a month extra, including the higher payment, the closing costs, the total cost, and whether the new payment fits example income and monthly debts.',
      durationSeconds: 30,
      uploadDate: '2026-12-25',
    },
    calculators: [
      {
        name: 'Refinance break-even (15-year example)',
        href: REFINANCE_FIFTEEN_REFINANCE_HREF,
      },
      {
        name: 'Payoff calculator (keep the loan and pay extra)',
        href: REFINANCE_FIFTEEN_PAYOFF_HREF,
      },
      {
        name: 'DTI check (current loan)',
        href: REFINANCE_FIFTEEN_DTI_CURRENT_HREF,
      },
      {
        name: 'DTI check (15-year refinance)',
        href: REFINANCE_FIFTEEN_DTI_FIFTEEN_HREF,
      },
    ],
  },
];

export const guideCategories = [
  { key: 'salary' as const, label: 'Salary Guides', description: 'Can I afford a house on my salary?' },
  { key: 'decision' as const, label: 'Decision Guides', description: 'Should I rent, buy, or refinance?' },
  { key: 'cost' as const, label: 'Cost Guides', description: 'What does it really cost?' },
];

export function getGuideBySlug(slug: string): Guide | undefined {
  return guides.find(g => g.slug === slug);
}