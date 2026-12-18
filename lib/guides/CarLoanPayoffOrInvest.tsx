'use client';

import Link from 'next/link';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { ExpandMore } from '@mui/icons-material';
import { formatCurrency } from '@/lib/format';
import { ClozableBlurb } from '@/components/mui/ClozableBlurb';
import { guideFaqs } from '@/lib/guides/guideFaqs';
import {
  BUDGET_STAGES,
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_LABEL,
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SLUG,
  CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SOURCES,
  DTI_EXTRA_200_HREF,
  DTI_EXTRA_600_HREF,
  DTI_TODAY_HREF,
  EXAMPLE_ANNUAL_INCOME,
  EXAMPLE_CARD_MINIMUMS,
  EXAMPLE_EXTRA_MONTHLY,
  EXAMPLE_EXTRA_MONTHLY_VARIANT,
  EXAMPLE_INVEST_RETURN,
  EXAMPLE_INVEST_RETURN_LOW,
  EXAMPLE_LOAN_AMOUNT,
  EXAMPLE_MONTHLY_INCOME,
  EXAMPLE_PAYOFF_600_HREF,
  EXAMPLE_PAYOFF_HREF,
  EXAMPLE_PAYOFF_RATE_75_HREF,
  EXAMPLE_PAYOFF_RETURN_5_HREF,
  EXAMPLE_RATE,
  EXAMPLE_RATE_HIGH,
  EXAMPLE_RENT,
  EXAMPLE_STUDENT_LOAN,
  EXAMPLE_TERM_MONTHS,
  EXAMPLE_TERM_YEARS,
  EXTRA_200_BUDGET,
  EXTRA_200_INTEREST_SAVED,
  EXTRA_200_INVEST_AHEAD,
  EXTRA_200_INVEST_PORTFOLIO,
  EXTRA_200_MONTHS,
  EXTRA_200_MONTHS_SAVED,
  EXTRA_200_PAYMENT,
  EXTRA_200_PREPAY_PORTFOLIO,
  EXTRA_600_BUDGET,
  EXTRA_600_INTEREST_SAVED,
  EXTRA_600_INVEST_AHEAD,
  EXTRA_600_MONTHS,
  EXTRA_600_PAYMENT,
  PAYOFF_ROWS,
  RATE_75_PREPAY_AHEAD,
  REGULAR_MONTHS,
  REGULAR_PAYMENT,
  REGULAR_PAYMENT_ROUNDED,
  REGULAR_TOTAL_INTEREST,
  RETURN_5_PREPAY_AHEAD,
  TODAY_BUDGET,
  TOTAL_DEBT_SHARE_LINE,
  formatExampleRate,
  formatShare,
  guideSource,
} from '@/lib/guides/carLoanPayoffOrInvestGuideExample';

const SLUG = CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SLUG;
const faqs = guideFaqs[SLUG] ?? [];

export function CarLoanPayoffOrInvest() {
  return (
    <>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 },
          mb: 4,
          borderRadius: '10px',
          bgcolor: '#F0FDF4',
          border: '1px solid #bbf7d0',
        }}
      >
        <Typography variant="overline" sx={{ fontWeight: 700, color: '#15803D', letterSpacing: 1 }}>
          The short answer
        </Typography>
        <Typography variant="h5" component="p" sx={{ fontWeight: 700, my: 1 }}>
          In this example, investing the extra money is slightly ahead at year {EXAMPLE_TERM_YEARS}, and the{' '}
          {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} extra payment is the one that fits the household budget
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Paying {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month extra pays the loan off in {EXTRA_200_MONTHS} months
          instead of {REGULAR_MONTHS} and saves {formatCurrency(EXTRA_200_INTEREST_SAVED, 2)} of interest. At year{' '}
          {EXAMPLE_TERM_YEARS}, investing that extra at the {formatExampleRate(EXAMPLE_INVEST_RETURN)} example return
          ends {formatCurrency(EXTRA_200_INVEST_AHEAD, 2)} ahead. The {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} plan keeps
          total monthly debts at {formatShare(EXTRA_200_BUDGET.share)} of income, under the {TOTAL_DEBT_SHARE_LINE}%
          planning line. The {formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} plan saves more interest, but it leaves
          debts at {formatShare(EXTRA_600_BUDGET.share)}, above that line, so it does not fit this example budget. The
          year {EXAMPLE_TERM_YEARS} dollar gap is small and flips with the example return and the example loan rate.
          Prepaying gives a certain interest saving. An investment return is not guaranteed. This page does not pick a
          winner for every household.
        </Typography>
      </Paper>

      <p>
        The question is whether to send extra cash to a car loan or invest that same money. Paying extra lowers the
        balance, cuts interest, and ends the loan sooner. Investing puts the same money where a return can be higher,
        and where the result is not guaranteed. For this labeled household, the {formatCurrency(EXAMPLE_EXTRA_MONTHLY)}{' '}
        extra payment fits the {TOTAL_DEBT_SHARE_LINE}% planning line. The {formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)}{' '}
        extra payment does not.
      </p>
      <p>
        <strong>Example household (illustrative, not a quote).</strong> Gross income is{' '}
        {formatCurrency(EXAMPLE_MONTHLY_INCOME)} a month ({formatCurrency(EXAMPLE_ANNUAL_INCOME)} a year). Rent is{' '}
        {formatCurrency(EXAMPLE_RENT)}. The car loan balance is {formatCurrency(EXAMPLE_LOAN_AMOUNT)} at{' '}
        {formatExampleRate(EXAMPLE_RATE)} with {EXAMPLE_TERM_YEARS} years left ({EXAMPLE_TERM_MONTHS} months). Simple
        interest is assumed. The regular car payment is {formatCurrency(REGULAR_PAYMENT, 2)}, shown as{' '}
        {formatCurrency(REGULAR_PAYMENT_ROUNDED)}. Other debts are a {formatCurrency(EXAMPLE_STUDENT_LOAN)} student loan
        and {formatCurrency(EXAMPLE_CARD_MINIMUMS)} of credit card minimums. The extra money to direct each month is{' '}
        {formatCurrency(EXAMPLE_EXTRA_MONTHLY)}, with a {formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} variant. The
        investment return is {formatExampleRate(EXAMPLE_INVEST_RETURN)} a year. The {formatExampleRate(EXAMPLE_RATE)}{' '}
        rate and the {formatExampleRate(EXAMPLE_INVEST_RETURN)} return are examples chosen for this illustration. None
        is a current market rate, an offer, or a promise of investment results.
      </p>

      <h2>How the two choices differ</h2>
      <p>
        Paying extra on the car loan sends more than the regular payment to the balance. On a simple-interest loan,
        interest is based on the outstanding balance, so a smaller balance means less interest later. The loan also
        ends sooner. That interest saving is certain if the extra amounts go to principal.
      </p>
      <p>
        Investing the extra money leaves the car loan on its regular schedule and puts the extra cash into investments.{' '}
        <a href={guideSource('investorRisk')}>Investor.gov</a> says stocks, bonds, and mutual funds carry higher risk
        and potentially higher returns than savings products. It also says there are no guarantees of profits in
        stocks, and that a stock can fall in price so investors could lose money. An investment return can be higher
        than the loan rate, and it can also be negative.
      </p>
      <p>
        The <Link href="/calculators/payoff">Pay Off Faster calculator</Link> compares paying extra on a fixed-rate
        loan with investing the same extra money. Its fair comparison at the end of the loan term assumes that after
        payoff the freed-up payment is also invested. That is the year {EXAMPLE_TERM_YEARS} comparison used below.
      </p>

      <h2>Worked example: {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month extra</h2>
      <p>
        Open <Link href={EXAMPLE_PAYOFF_HREF}>this labeled payoff example</Link>. The link sets the{' '}
        {formatCurrency(EXAMPLE_LOAN_AMOUNT)} balance, the {formatExampleRate(EXAMPLE_RATE)} example rate, the{' '}
        {EXAMPLE_TERM_YEARS}-year term, the {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} extra payment, and the{' '}
        {formatExampleRate(EXAMPLE_INVEST_RETURN)} example return, so a live market-rate default cannot replace the
        example rate. Dollar amounts with cents match the calculator&apos;s interest and portfolio figures.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Path in this example</th>
              <th>Months to payoff</th>
              <th>Interest saved</th>
              <th>Year {EXAMPLE_TERM_YEARS} comparison</th>
            </tr>
          </thead>
          <tbody>
            {PAYOFF_ROWS.map((row) => (
              <tr key={row.id}>
                <td>{row.label}</td>
                <td>{row.monthsToPayoff}</td>
                <td>{row.interestSaved === null ? 'None' : formatCurrency(row.interestSaved, 2)}</td>
                <td>{row.year5Note}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        With no extra payments, the regular schedule runs {REGULAR_MONTHS} months and total interest is{' '}
        {formatCurrency(REGULAR_TOTAL_INTEREST, 2)}. The regular payment is {formatCurrency(REGULAR_PAYMENT, 2)}.
      </p>
      <p>
        With {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month extra, the loan is paid off in {EXTRA_200_MONTHS} months
        instead of {REGULAR_MONTHS}, so {EXTRA_200_MONTHS_SAVED} months sooner. Interest saved is{' '}
        {formatCurrency(EXTRA_200_INTEREST_SAVED, 2)}. The fair comparison at year {EXAMPLE_TERM_YEARS} assumes the
        freed-up payment is invested after payoff. Prepaying ends at {formatCurrency(EXTRA_200_PREPAY_PORTFOLIO, 2)}.
        Investing the extra at the {formatExampleRate(EXAMPLE_INVEST_RETURN)} example return ends at{' '}
        {formatCurrency(EXTRA_200_INVEST_PORTFOLIO, 2)}. Investing is {formatCurrency(EXTRA_200_INVEST_AHEAD, 2)} ahead.
      </p>
      <p>
        With {formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} a month extra, the loan is paid off in {EXTRA_600_MONTHS}{' '}
        months. Interest saved is {formatCurrency(EXTRA_600_INTEREST_SAVED, 2)}. At year {EXAMPLE_TERM_YEARS} with the{' '}
        {formatExampleRate(EXAMPLE_INVEST_RETURN)} example return, investing is{' '}
        {formatCurrency(EXTRA_600_INVEST_AHEAD, 2)} ahead. Open{' '}
        <Link href={EXAMPLE_PAYOFF_600_HREF}>the {formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} extra example</Link> to
        see that schedule. That larger extra payment does not fit this example budget, as the debt check below shows.
      </p>
      <Alert severity="info" sx={{ my: 3, borderRadius: '4px' }}>
        <Typography variant="body2">
          The payoff calculator uses fixed-rate, fully amortizing loan math, which matches a simple-interest auto
          loan. A precomputed-interest auto loan treats extra payments differently. Check the contract for a
          prepayment penalty before sending extra money.
        </Typography>
      </Alert>

      <h2>What changes the answer</h2>
      <p>
        On this example the dollar gap at year {EXAMPLE_TERM_YEARS} is small either way, and it flips with the example
        return and the example loan rate. These two variants keep the {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} extra
        payment.
      </p>
      <ul>
        <li>
          <strong>{formatExampleRate(EXAMPLE_INVEST_RETURN_LOW)} example investment return.</strong> Open{' '}
          <Link href={EXAMPLE_PAYOFF_RETURN_5_HREF}>
            the {formatExampleRate(EXAMPLE_INVEST_RETURN_LOW)} return example
          </Link>
          . Prepaying is {formatCurrency(RETURN_5_PREPAY_AHEAD, 2)} ahead at year {EXAMPLE_TERM_YEARS}.
        </li>
        <li>
          <strong>{formatExampleRate(EXAMPLE_RATE_HIGH)} example car loan rate.</strong> Open{' '}
          <Link href={EXAMPLE_PAYOFF_RATE_75_HREF}>
            the {formatExampleRate(EXAMPLE_RATE_HIGH)} loan-rate example
          </Link>
          , still using the {formatExampleRate(EXAMPLE_INVEST_RETURN)} example return. Prepaying is{' '}
          {formatCurrency(RATE_75_PREPAY_AHEAD, 2)} ahead at year {EXAMPLE_TERM_YEARS}.
        </li>
      </ul>
      <p>
        Prepaying gives a certain interest saving. An investment return is not guaranteed.{' '}
        <a href={guideSource('investorRisk')}>Investor.gov</a> says there are no guarantees of profits in stocks. A
        household that needs the certain saving, or that cannot accept a negative return, can weigh that differently
        from a household testing a higher example return. This page does not pick a winner for every household.
      </p>

      <h2>Does the bigger payment fit the budget?</h2>
      <p>
        This check is back-end debt-to-income: rent plus the other monthly debts, divided by the{' '}
        {formatCurrency(EXAMPLE_MONTHLY_INCOME)} gross income. The planning line is {TOTAL_DEBT_SHARE_LINE}% of gross
        income, the same line the recent guides on this site use. A share under that line is a readiness check for
        this example. It is not a decision on a loan. Rent goes in the housing payment field on the DTI calculator.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Stage</th>
              <th>Rent</th>
              <th>Other monthly debts</th>
              <th>Total monthly debts</th>
              <th>Share of {formatCurrency(EXAMPLE_MONTHLY_INCOME)}</th>
            </tr>
          </thead>
          <tbody>
            {BUDGET_STAGES.map((stage) => (
              <tr key={stage.id}>
                <td>{stage.label}</td>
                <td>{formatCurrency(stage.rent)}</td>
                <td>
                  {formatCurrency(stage.carPayment, 2)} + {formatCurrency(EXAMPLE_STUDENT_LOAN)} +{' '}
                  {formatCurrency(EXAMPLE_CARD_MINIMUMS)} = {formatCurrency(stage.otherDebts, 2)}
                </td>
                <td>{formatCurrency(stage.totalDebts, 2)}</td>
                <td>{formatShare(stage.share)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        The DTI links round the car payment to the dollar the calculator shows. The same income, rent, and other debts
        are on these links:
      </p>
      <ul>
        <li>
          <Link href={DTI_TODAY_HREF}>
            Today, with the {formatCurrency(REGULAR_PAYMENT_ROUNDED)} car payment
          </Link>
        </li>
        <li>
          <Link href={DTI_EXTRA_200_HREF}>
            With {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month extra, car payments{' '}
            {formatCurrency(REGULAR_PAYMENT_ROUNDED + EXAMPLE_EXTRA_MONTHLY)}
          </Link>
        </li>
        <li>
          <Link href={DTI_EXTRA_600_HREF}>
            With {formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} a month extra, car payments{' '}
            {formatCurrency(REGULAR_PAYMENT_ROUNDED + EXAMPLE_EXTRA_MONTHLY_VARIANT)}
          </Link>
        </li>
      </ul>
      <p>
        Today, total monthly debts are {formatCurrency(TODAY_BUDGET.totalDebts, 2)},{' '}
        {formatShare(TODAY_BUDGET.share)} of this example income. With {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month
        extra, the car payment is {formatCurrency(EXTRA_200_PAYMENT, 2)}, and total monthly debts are{' '}
        {formatCurrency(EXTRA_200_BUDGET.totalDebts, 2)}, {formatShare(EXTRA_200_BUDGET.share)} of income, under the{' '}
        {TOTAL_DEBT_SHARE_LINE}% planning line. That {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} extra plan fits this
        example household. With {formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} a month extra, the car payment is{' '}
        {formatCurrency(EXTRA_600_PAYMENT, 2)}, and total monthly debts are{' '}
        {formatCurrency(EXTRA_600_BUDGET.totalDebts, 2)}, {formatShare(EXTRA_600_BUDGET.share)} of income, above the
        line. That {formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} extra plan does not fit this example budget, even
        though it saves more interest. A household with a different income, rent, or debt load can get a different
        result.
      </p>

      <h2>Check the loan first</h2>
      <p>
        Money put into a car loan cannot easily be taken back out. Keep an emergency fund before sending extra cash to
        the loan. The <a href={guideSource('cfpbEmergency')}>CFPB emergency fund guide</a> describes an emergency fund
        as cash set aside for unplanned expenses. Without savings, a financial shock can turn into debt. This page does
        not set a recommended number of months of expenses.
      </p>
      <ul>
        <li>
          <strong>Prepayment penalty.</strong> The{' '}
          <a href={guideSource('cfpbPrepay')}>CFPB</a> says the contract and state law decide whether you can prepay
          without a penalty. Some states prohibit prepayment penalties for certain loans. Check the contract and the
          Truth in Lending disclosures.
        </li>
        <li>
          <strong>Simple interest or precomputed interest.</strong> The{' '}
          <a href={guideSource('cfpbInterest')}>CFPB</a> says simple interest is far more common and is based on the
          outstanding balance. With precomputed interest, extra payments do not reduce the principal or interest owed
          the same way, though some unearned interest may be refunded. The payoff calculator uses fixed-rate, fully
          amortizing loan math, which matches a simple-interest auto loan.
        </li>
        <li>
          <strong>How extra payments are applied.</strong> The{' '}
          <a href={guideSource('cfpbPrincipal')}>CFPB</a> says payments generally go to fees first, then interest, then
          principal. Paying down principal faster means less interest. Ask the servicer to apply extra amounts to
          principal, and check the statement.
        </li>
      </ul>

      <h2>Other debts and tradeoffs</h2>
      <p>
        A higher-rate debt, such as a credit card, may come before extra payments on this car loan. The car loan in
        this example uses a {formatExampleRate(EXAMPLE_RATE)} example rate. A credit card rate may be higher. Paying the
        higher-rate balance first can cut more interest. See{' '}
        <Link href="/guides/debt-avalanche-vs-snowball">debt avalanche vs. snowball</Link> for payoff order across
        several debts. This page stays with one car loan and the choice between extra payments and investing.
      </p>

      <h2>How to run your numbers</h2>
      <ol>
        <li>
          Open the <Link href={EXAMPLE_PAYOFF_HREF}>prefilled example</Link>.
        </li>
        <li>
          Replace the {formatCurrency(EXAMPLE_LOAN_AMOUNT)} balance, the {formatExampleRate(EXAMPLE_RATE)} example
          rate, and the {EXAMPLE_TERM_YEARS}-year term with the balance, rate, and time left on the statement.
        </li>
        <li>
          Try an extra amount, starting from {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} or another figure that fits the
          budget. Replace the {formatExampleRate(EXAMPLE_INVEST_RETURN)} example return with a figure to test. That
          return is not a forecast.
        </li>
        <li>
          Check the bigger payment against income and monthly debts. Start from the{' '}
          <Link href={DTI_TODAY_HREF}>today</Link>,{' '}
          <Link href={DTI_EXTRA_200_HREF}>{formatCurrency(EXAMPLE_EXTRA_MONTHLY)} extra</Link>, and{' '}
          <Link href={DTI_EXTRA_600_HREF}>{formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} extra</Link> links, then
          replace the income, rent, and debts with yours. In this example the{' '}
          {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} plan fits the {TOTAL_DEBT_SHARE_LINE}% line and the{' '}
          {formatCurrency(EXAMPLE_EXTRA_MONTHLY_VARIANT)} plan does not. A different income, rent, or debt load can
          change that.
        </li>
      </ol>

      <h2>Related pages</h2>
      <ul>
        <li>
          <Link href="/guides/pay-extra-mortgage-or-invest">
            Should I pay extra on my mortgage or invest the money?
          </Link>
        </li>
        <li>
          <Link href="/guides/debt-avalanche-vs-snowball">Debt avalanche vs. debt snowball</Link>
        </li>
        <li>
          <Link href="/guides/balance-transfer-vs-personal-loan">Balance transfer card vs. personal loan</Link>
        </li>
        <li>
          <Link href="/guides/car-student-loans-house-affordability">
            How car payments and student loans change how much house you can afford
          </Link>
        </li>
        <li>
          <Link href="/calculators/payoff">Pay Off Faster calculator</Link>, without this household filled in
        </li>
        <li>
          <Link href="/calculators/dti">DTI calculator</Link>
        </li>
      </ul>

      <h2>Sources</h2>
      <ul>
        {CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_SOURCES.map((source) => (
          <li key={source.id}>
            <a href={source.href}>{source.label}</a>
          </li>
        ))}
        <li>
          <Link href={EXAMPLE_PAYOFF_HREF}>Dett Pay Off Faster calculator</Link> (this example) and{' '}
          <Link href="/methodology">methodology</Link>
        </li>
      </ul>

      <h2>FAQs</h2>
      <Stack spacing={1}>
        {faqs.map((faq) => (
          <Accordion
            key={faq.question}
            disableGutters
            elevation={0}
            sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '10px', '&:before': { display: 'none' } }}
          >
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Typography fontWeight={600}>{faq.question}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography color="text.secondary">{faq.answer}</Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Stack>

      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', my: 3, lineHeight: 1.7 }}>
        Last reviewed {CAR_LOAN_PAYOFF_OR_INVEST_GUIDE_REVIEWED_LABEL}. Educational estimates only. Dett.io is not a
        lender or broker.
      </Typography>

      <Box sx={{ mt: 4 }}>
        <ClozableBlurb placement="guide" calculatorSlug={SLUG} align="left" />
      </Box>
    </>
  );
}
