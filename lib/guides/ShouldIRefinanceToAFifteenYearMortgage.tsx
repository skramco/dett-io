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
  BUDGET_ROWS,
  CURRENT_PI,
  CURRENT_PI_ROUNDED,
  DTI_CURRENT_HREF,
  DTI_FIFTEEN_HREF,
  DTI_FIFTEEN_RESULT,
  EXAMPLE_ANNUAL_INCOME,
  EXAMPLE_BALANCE,
  EXAMPLE_CAR_PAYMENT,
  EXAMPLE_CLOSING_COSTS,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_CURRENT_TERM_MONTHS,
  EXAMPLE_EXTRA_MONTHLY,
  EXAMPLE_INSURANCE_ANNUAL,
  EXAMPLE_MATCH_FIFTEEN_EXTRA,
  EXAMPLE_MONTHLY_INCOME,
  EXAMPLE_MONTHLY_INSURANCE,
  EXAMPLE_MONTHLY_TAX,
  EXAMPLE_NEW_LOAN_AMOUNT,
  EXAMPLE_NEW_RATE,
  EXAMPLE_NEW_TERM_MONTHS,
  EXAMPLE_NEW_TERM_YEARS,
  EXAMPLE_OTHER_DEBTS,
  EXAMPLE_PAYOFF_HREF,
  EXAMPLE_PROPERTY_TAX_ANNUAL,
  EXAMPLE_REFINANCE_HREF,
  EXAMPLE_STUDENT_LOAN,
  EXAMPLE_YEARS_REMAINING,
  EXTRA_BALANCE_AT_YEAR_15,
  EXTRA_INTEREST_ROUNDED,
  EXTRA_INTEREST_SAVED_ROUNDED,
  EXTRA_MONTHS,
  EXTRA_ROW,
  EXTRA_TOTAL_PAID_ROUNDED,
  EXTRA_YEARS_SAVED,
  FIFTEEN_ROW,
  KEEP_BALANCE_AT_YEAR_15,
  KEEP_INTEREST_ROUNDED,
  KEEP_MONTHS,
  KEEP_ROW,
  KEEP_TOTAL_PAID_ROUNDED,
  MATCH_FIFTEEN_SIM,
  NEW_PI,
  NEW_PI_ROUNDED,
  REFI_PAYMENT_INCREASE,
  REFI_TOTAL_PAID_ROUNDED,
  REFI_TOTAL_SAVINGS_ROUNDED,
  REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_LABEL,
  REFINANCE_FIFTEEN_YEAR_GUIDE_SLUG,
  REFINANCE_FIFTEEN_YEAR_GUIDE_SOURCES,
  TOTAL_DEBT_SHARE_LINE,
  formatExampleRate,
  formatPi,
  formatShare,
  guideSource,
} from '@/lib/guides/refinanceFifteenYearGuideExample';

const SLUG = REFINANCE_FIFTEEN_YEAR_GUIDE_SLUG;
const faqs = guideFaqs[SLUG] ?? [];

function lineLabel(fits: boolean, optionalExtra: boolean): string {
  if (optionalExtra) return 'Above the 36% line while the extra is paid';
  return fits ? 'Under the 36% line' : 'Above the 36% line';
}

export function ShouldIRefinanceToAFifteenYearMortgage() {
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
          In this example, a 15-year refinance lowers total paid and raises the required payment above
          this budget
        </Typography>
        <Typography variant="body1" color="text.secondary">
          The 15-year refinance lowers total paid by {formatCurrency(REFI_TOTAL_SAVINGS_ROUNDED)} and
          raises required principal and interest by about {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} to{' '}
          {formatCurrency(NEW_PI_ROUNDED)}. That payment puts total monthly debts at{' '}
          {formatShare(FIFTEEN_ROW.backEnd)} of income, above the {TOTAL_DEBT_SHARE_LINE}% planning
          line, so it does not fit this example budget. Paying {formatCurrency(EXAMPLE_EXTRA_MONTHLY)}{' '}
          extra on the current loan is an alternative that keeps the {formatCurrency(CURRENT_PI_ROUNDED)}{' '}
          required payment. Every figure is an example.
        </Typography>
      </Paper>

      <p>
        The question is whether to refinance a 30-year mortgage into a 15-year loan, and what happens
        if the household keeps the current loan and pays extra instead. A shorter term usually means a
        higher monthly payment and less total interest. The higher payment still has to fit income and
        monthly debts. For this labeled household, the 15-year payment does not fit the{' '}
        {TOTAL_DEBT_SHARE_LINE}% planning line.
      </p>
      <p>
        <strong>Example household (illustrative, not a quote).</strong> The current loan balance is{' '}
        {formatCurrency(EXAMPLE_BALANCE)}. The current rate is {formatExampleRate(EXAMPLE_CURRENT_RATE)}.
        Time left on the current loan is {EXAMPLE_YEARS_REMAINING} years ({EXAMPLE_CURRENT_TERM_MONTHS}{' '}
        months). Current principal and interest is {formatPi(CURRENT_PI)} a month, shown as{' '}
        {formatCurrency(CURRENT_PI_ROUNDED)}. Property taxes are {formatCurrency(EXAMPLE_PROPERTY_TAX_ANNUAL)}{' '}
        a year ({formatCurrency(EXAMPLE_MONTHLY_TAX)} a month). Homeowners insurance is{' '}
        {formatCurrency(EXAMPLE_INSURANCE_ANNUAL)} a year ({formatCurrency(EXAMPLE_MONTHLY_INSURANCE)} a
        month). HOA is {formatCurrency(0)}. Other monthly debts are {formatCurrency(EXAMPLE_OTHER_DEBTS)}{' '}
        (car {formatCurrency(EXAMPLE_CAR_PAYMENT)}, student loan {formatCurrency(EXAMPLE_STUDENT_LOAN)}).
        Gross monthly income is {formatCurrency(EXAMPLE_MONTHLY_INCOME)} (
        {formatCurrency(EXAMPLE_ANNUAL_INCOME)} a year). The refinance offer is a{' '}
        {EXAMPLE_NEW_TERM_YEARS}-year term at {formatExampleRate(EXAMPLE_NEW_RATE)}. Closing costs are{' '}
        {formatCurrency(EXAMPLE_CLOSING_COSTS)}, rolled into the new loan, so the new balance is{' '}
        {formatCurrency(EXAMPLE_NEW_LOAN_AMOUNT)}. All rates are examples chosen for the illustration.
        None is a current market rate, an offer, or a promise.
      </p>

      <h2>What changes when you refinance into a 15-year loan</h2>
      <p>
        The <a href={guideSource('cfpbRefinance')}>CFPB</a> says refinancing happens when you pay off
        your current mortgage with money from a new mortgage. There are usually tradeoffs. Shortening
        the length of the mortgage can mean paying off the loan faster, and paying less total interest,
        but the monthly payment could be higher. Other costs of home ownership, such as property taxes
        and homeowners insurance, may stay the same.
      </p>
      <p>
        Closing costs come with the new loan. A Loan Estimate shows the loan features and the total
        dollar cost. On this example the {formatCurrency(EXAMPLE_CLOSING_COSTS)} of closing costs are
        rolled into the new loan, so the household borrows those costs and the new balance starts at{' '}
        {formatCurrency(EXAMPLE_NEW_LOAN_AMOUNT)}. The{' '}
        <a href={guideSource('fannieLimitedCashOut')}>Fannie Mae Selling Guide</a> lists financing the
        payment of closing costs, points, and prepaid items as an acceptable use on a limited cash-out
        refinance that pays off an existing first mortgage secured by the same property.
      </p>
      <p>
        The CFPB also says to check the current loan documents for a prepayment penalty. If the current
        mortgage has one, that penalty is due if the loan is refinanced. Ask for that figure before
        comparing the new payment with the current one.
      </p>

      <h2>Worked example: the higher payment and the total cost</h2>
      <p>
        Open <Link href={EXAMPLE_REFINANCE_HREF}>this labeled refinance example</Link>. The link sets
        the {formatCurrency(EXAMPLE_BALANCE)} balance, the {formatExampleRate(EXAMPLE_CURRENT_RATE)}{' '}
        example current rate, {EXAMPLE_YEARS_REMAINING} years left, the{' '}
        {formatExampleRate(EXAMPLE_NEW_RATE)} example new rate, the {EXAMPLE_NEW_TERM_YEARS}-year term,
        and {formatCurrency(EXAMPLE_CLOSING_COSTS)} of closing costs, so a live market-rate default
        cannot replace the example rate. Principal and interest below comes from the same payment
        formula the calculators use. Dollar amounts with cents are the unrounded payment. The tables
        also show the dollar the calculators display.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Path</th>
              <th>Required principal and interest</th>
              <th>Shown as</th>
              <th>Paid off in</th>
              <th>Total paid</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Keep the current loan</td>
              <td>{formatPi(CURRENT_PI)}</td>
              <td>{formatCurrency(CURRENT_PI_ROUNDED)}</td>
              <td>
                {KEEP_MONTHS} months ({EXAMPLE_YEARS_REMAINING} years)
              </td>
              <td>{formatCurrency(KEEP_TOTAL_PAID_ROUNDED)}</td>
            </tr>
            <tr>
              <td>
                Refinance to {EXAMPLE_NEW_TERM_YEARS} years at {formatExampleRate(EXAMPLE_NEW_RATE)}{' '}
                (example rate), {formatCurrency(EXAMPLE_CLOSING_COSTS)} costs rolled in
              </td>
              <td>{formatPi(NEW_PI)}</td>
              <td>{formatCurrency(NEW_PI_ROUNDED)}</td>
              <td>
                {EXAMPLE_NEW_TERM_MONTHS} months ({EXAMPLE_NEW_TERM_YEARS} years)
              </td>
              <td>{formatCurrency(REFI_TOTAL_PAID_ROUNDED)}</td>
            </tr>
          </tbody>
        </Box>
      </Box>
      <p>
        The 15-year refinance raises required principal and interest by {formatPi(REFI_PAYMENT_INCREASE)}{' '}
        a month, from {formatPi(CURRENT_PI)} to {formatPi(NEW_PI)}. Total paid on the 15-year refinance
        is {formatCurrency(REFI_TOTAL_SAVINGS_ROUNDED)} less than keeping the current loan to term:{' '}
        {formatCurrency(KEEP_TOTAL_PAID_ROUNDED)} minus {formatCurrency(REFI_TOTAL_PAID_ROUNDED)}. That
        total-paid figure includes the {formatCurrency(EXAMPLE_CLOSING_COSTS)} closing costs rolled into
        the loan. Interest on keeping the current loan to term is {formatCurrency(KEEP_INTEREST_ROUNDED)}.
      </p>
      <p>
        The usual break-even math divides closing costs by monthly savings. That math does not apply
        when the new payment is higher. On this example the payment goes up, so the refinance calculator
        reports no payment-based break-even. A household still has to decide whether the higher required
        payment fits income and monthly debts, and whether it plans to keep the loan long enough to
        collect the lower total paid.
      </p>

      <h2>The extra-payment alternative</h2>
      <p>
        The household can keep the current loan and add {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month.
        Open <Link href={EXAMPLE_PAYOFF_HREF}>this labeled payoff example</Link>. The required principal
        and interest stays {formatCurrency(CURRENT_PI_ROUNDED)}. The extra is optional. The monthly
        amount paid toward the loan is {formatCurrency(NEW_PI_ROUNDED)} while the extra is paid.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Path</th>
              <th>Required principal and interest</th>
              <th>Monthly amount paid toward the loan</th>
              <th>Paid off in</th>
              <th>Total paid</th>
              <th>Interest</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Keep the current loan</td>
              <td>{formatCurrency(CURRENT_PI_ROUNDED)}</td>
              <td>{formatCurrency(CURRENT_PI_ROUNDED)}</td>
              <td>
                {KEEP_MONTHS} months ({EXAMPLE_YEARS_REMAINING} years)
              </td>
              <td>{formatCurrency(KEEP_TOTAL_PAID_ROUNDED)}</td>
              <td>{formatCurrency(KEEP_INTEREST_ROUNDED)}</td>
            </tr>
            <tr>
              <td>
                Refinance to {EXAMPLE_NEW_TERM_YEARS} years at {formatExampleRate(EXAMPLE_NEW_RATE)}{' '}
                (example rate)
              </td>
              <td>{formatCurrency(NEW_PI_ROUNDED)}</td>
              <td>{formatCurrency(NEW_PI_ROUNDED)}</td>
              <td>
                {EXAMPLE_NEW_TERM_MONTHS} months ({EXAMPLE_NEW_TERM_YEARS} years)
              </td>
              <td>{formatCurrency(REFI_TOTAL_PAID_ROUNDED)}</td>
              <td>Includes {formatCurrency(EXAMPLE_CLOSING_COSTS)} costs</td>
            </tr>
            <tr>
              <td>
                Keep the current loan, add {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month extra
              </td>
              <td>
                {formatCurrency(CURRENT_PI_ROUNDED)}, extra is optional
              </td>
              <td>{formatCurrency(NEW_PI_ROUNDED)}</td>
              <td>
                {EXTRA_MONTHS} months ({(EXTRA_MONTHS / 12).toFixed(1)} years)
              </td>
              <td>{formatCurrency(EXTRA_TOTAL_PAID_ROUNDED)}</td>
              <td>{formatCurrency(EXTRA_INTEREST_ROUNDED)}</td>
            </tr>
          </tbody>
        </Box>
      </Box>
      <p>
        Paying {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} extra on the current loan saves{' '}
        {formatCurrency(EXTRA_INTEREST_SAVED_ROUNDED)} in interest versus keeping the current loan with
        no extra, and finishes {EXTRA_YEARS_SAVED.toFixed(2)} years early. After {EXAMPLE_NEW_TERM_YEARS}{' '}
        years ({EXAMPLE_NEW_TERM_MONTHS} months), the extra-payment path still owes about{' '}
        {formatCurrency(EXTRA_BALANCE_AT_YEAR_15)}, while the 15-year refinance is paid off. Keeping the
        current loan with no extra would still owe about {formatCurrency(KEEP_BALANCE_AT_YEAR_15)} at
        that point.
      </p>
      <p>
        In this example the extra-payment path costs more than the refinance because it keeps the{' '}
        {formatExampleRate(EXAMPLE_CURRENT_RATE)} example rate, while the refinance uses a{' '}
        {formatExampleRate(EXAMPLE_NEW_RATE)} example rate, and it takes about 10 months longer. If the
        refinance rate were not lower, the gap would be smaller. A 15-year refinance does not always
        come with a lower rate.
      </p>
      <p>
        What the extra-payment path keeps is the {formatCurrency(CURRENT_PI_ROUNDED)} required payment.
        If income drops or a big bill arrives, the household can stop or reduce the extra without
        missing a required payment. The 15-year refinance makes {formatCurrency(NEW_PI_ROUNDED)} the
        required payment every month. Paying about {formatCurrency(EXAMPLE_MATCH_FIFTEEN_EXTRA)} extra a
        month on the current loan would pay it off in {MATCH_FIFTEEN_SIM.payoffMonths} months, if the
        household wants the extra-payment path to match the {EXAMPLE_NEW_TERM_YEARS}-year payoff date.
      </p>
      <Alert severity="warning" sx={{ my: 3, borderRadius: '4px' }}>
        <Typography variant="body2">
          The <Link href={EXAMPLE_PAYOFF_HREF}>payoff calculator</Link> marks the strategy with the
          lowest interest LEAST INTEREST in its strategy comparison. That label compares interest only.
          It does not weigh income, monthly debts, or payment flexibility. A reader who opens the
          prefilled calculator should not treat that label as a recommendation for this household. This
          page checks each payment against example income and monthly debts. This guide does not change
          the calculator.
        </Typography>
      </Alert>

      <h2>Does the new payment fit the budget?</h2>
      <p>
        This check is back-end debt-to-income: the housing payment plus the other monthly debts, divided
        by the {formatCurrency(EXAMPLE_MONTHLY_INCOME)} gross income. The{' '}
        <a href={guideSource('cfpbDti')}>CFPB</a> defines debt-to-income as all monthly debt payments
        divided by gross monthly income, and says different loan products and lenders have different
        limits. The planning line on this page is {TOTAL_DEBT_SHARE_LINE}% of gross income, the same
        line the recent guides on this site use. A share under that line is a readiness check for this
        example. It is not a decision on a loan. The DTI calculator rates a{' '}
        {formatShare(FIFTEEN_ROW.backEnd)} back-end share{' '}
        {String(DTI_FIFTEEN_RESULT.details.backEndRating)}. This page uses the {TOTAL_DEBT_SHARE_LINE}%
        planning line, so the 15-year payment is above that line for this example household. The DTI
        links put that path&apos;s principal and interest in the mortgage payment field. Tax and
        insurance are entered as yearly amounts.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Path</th>
              <th>Housing payment</th>
              <th>Other monthly debts</th>
              <th>Total monthly debts</th>
              <th>Share of {formatCurrency(EXAMPLE_MONTHLY_INCOME)}</th>
              <th>Front-end</th>
              <th>Planning line</th>
            </tr>
          </thead>
          <tbody>
            {BUDGET_ROWS.map((row) => (
              <tr key={row.id}>
                <td>{row.label}</td>
                <td>{formatCurrency(row.housing)}</td>
                <td>{formatCurrency(row.otherDebts)}</td>
                <td>{formatCurrency(row.totalDebts)}</td>
                <td>{formatShare(row.backEnd)}</td>
                <td>{formatShare(row.frontEnd)}</td>
                <td>{lineLabel(row.fitsTotalDebtLine, row.optionalExtra)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>The same income, taxes, insurance, and other debts are on these links:</p>
      <ul>
        <li>
          <Link href={DTI_CURRENT_HREF}>
            Current loan, principal and interest {formatCurrency(CURRENT_PI_ROUNDED)}
          </Link>
        </li>
        <li>
          <Link href={DTI_FIFTEEN_HREF}>
            15-year refinance, principal and interest {formatCurrency(NEW_PI_ROUNDED)}
          </Link>
        </li>
      </ul>
      <p>
        The current payment keeps total monthly debts at {formatShare(KEEP_ROW.backEnd)} of income,
        under the {TOTAL_DEBT_SHARE_LINE}% planning line. Housing on the current loan is{' '}
        {formatCurrency(KEEP_ROW.housing)}. The 15-year refinance payment puts housing at{' '}
        {formatCurrency(FIFTEEN_ROW.housing)} and total monthly debts at{' '}
        {formatShare(FIFTEEN_ROW.backEnd)}, above the line, so the required 15-year payment does not
        fit this example budget. The extra-payment path uses the same {formatCurrency(EXTRA_ROW.housing)}{' '}
        a month while the extra is paid, but the extra is optional, so the household can drop back to
        the {formatCurrency(KEEP_ROW.housing)} housing payment if money gets tight. A lower total paid
        does not make the 15-year payment fit this example budget. A household with different income or
        debts can get a different result.
      </p>
      <Alert severity="info" sx={{ my: 3, borderRadius: '4px' }}>
        Planning lines are for readiness. They are not a promise that a payment will fit your budget,
        and they are not a decision on a loan. Change the balance, the rates on your written estimate,
        years left, closing costs, taxes, insurance, income, and debts before you rely on this example.
      </Alert>

      <h2>Questions to ask before refinancing into a 15-year loan</h2>
      <ul>
        <li>
          <strong>What will the new required payment be?</strong> Ask for principal and interest on the
          15-year loan, and for the full housing payment with taxes and insurance. In this example
          principal and interest is {formatCurrency(NEW_PI_ROUNDED)}, and housing is{' '}
          {formatCurrency(FIFTEEN_ROW.housing)}.
        </li>
        <li>
          <strong>Does that payment fit income and monthly debts in a tight month?</strong> In this
          example total monthly debts are {formatShare(FIFTEEN_ROW.backEnd)} of income, above the{' '}
          {TOTAL_DEBT_SHARE_LINE}% line. A lower total paid does not answer that question.
        </li>
        <li>
          <strong>What are the closing costs, and are they rolled into the loan?</strong> On this
          example the costs are {formatCurrency(EXAMPLE_CLOSING_COSTS)}, rolled in, so the new balance
          is {formatCurrency(EXAMPLE_NEW_LOAN_AMOUNT)}. A Loan Estimate shows the loan features and the
          total dollar cost.
        </li>
        <li>
          <strong>Does the current loan have a prepayment penalty?</strong> The CFPB says to check the
          loan documents. If a penalty applies, it is due if the loan is refinanced.
        </li>
        <li>
          <strong>Does the household plan to move soon?</strong> The CFPB says that if you know you
          will move in the next few years, you might not have time to recoup the cost of refinancing.
        </li>
        <li>
          <strong>Would paying extra on the current loan meet the same goal with more flexibility?</strong>{' '}
          In this example, adding {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month keeps the{' '}
          {formatCurrency(CURRENT_PI_ROUNDED)} required payment. The extra can be reduced or stopped.
        </li>
      </ul>

      <h2>How to run your numbers</h2>
      <ol>
        <li>
          Open the <Link href={EXAMPLE_REFINANCE_HREF}>prefilled refinance example</Link>. Confirm the
          new term shows {EXAMPLE_NEW_TERM_YEARS} years, the new rate shows{' '}
          {formatExampleRate(EXAMPLE_NEW_RATE)}, and closing costs show{' '}
          {formatCurrency(EXAMPLE_CLOSING_COSTS)}.
        </li>
        <li>
          Replace the {formatCurrency(EXAMPLE_BALANCE)} balance, the{' '}
          {formatExampleRate(EXAMPLE_CURRENT_RATE)} example current rate, years left, the new rate, the
          15-year term, and closing costs with the figures on the written estimate. None of the example
          rates is a rate you will be offered.
        </li>
        <li>
          Try the extra-payment amount in the{' '}
          <Link href={EXAMPLE_PAYOFF_HREF}>prefilled payoff example</Link>. Confirm the extra monthly
          payment shows {formatCurrency(EXAMPLE_EXTRA_MONTHLY)}. Then replace the balance, rate, years
          left, and extra amount with yours.
        </li>
        <li>
          Check each payment with the DTI calculator. Start from the{' '}
          <Link href={DTI_CURRENT_HREF}>current-loan</Link> and{' '}
          <Link href={DTI_FIFTEEN_HREF}>15-year</Link> links, then replace the income, payment, taxes,
          insurance, and debts with yours. In this example the 15-year payment does not fit the{' '}
          {TOTAL_DEBT_SHARE_LINE}% line.
        </li>
      </ol>

      <h2>Related pages</h2>
      <ul>
        <li>
          <Link href="/guides/should-i-refinance">Should I refinance my mortgage?</Link>
        </li>
        <li>
          <Link href="/guides/pay-extra-mortgage-or-invest">
            Should I pay extra on my mortgage or invest the money?
          </Link>
        </li>
        <li>
          <Link href="/guides/what-are-closing-costs">What are closing costs?</Link>
        </li>
        <li>
          <Link href="/guides/what-debt-to-income-ratio-should-i-have-before-buying-a-house">
            What debt-to-income ratio should I have before buying a house?
          </Link>
        </li>
        <li>
          <Link href="/guides/why-is-most-of-my-mortgage-payment-going-to-interest">
            Why is most of my mortgage payment going to interest?
          </Link>
        </li>
        <li>
          <Link href="/calculators/refinance">Refinance calculator</Link>, without this household
          filled in
        </li>
        <li>
          <Link href="/calculators/payoff">Payoff calculator</Link>
        </li>
        <li>
          <Link href="/calculators/dti">DTI calculator</Link>
        </li>
      </ul>

      <h2>Sources</h2>
      <ul>
        {REFINANCE_FIFTEEN_YEAR_GUIDE_SOURCES.map((source) => (
          <li key={source.id}>
            <a href={source.href}>{source.label}</a>
          </li>
        ))}
        <li>
          <Link href={EXAMPLE_REFINANCE_HREF}>Dett refinance calculator</Link> (this example) and{' '}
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
        Last reviewed {REFINANCE_FIFTEEN_YEAR_GUIDE_REVIEWED_LABEL}. Educational estimates only. Dett.io
        is not a lender or broker.
      </Typography>

      <Box sx={{ mt: 4 }}>
        <ClozableBlurb placement="guide" calculatorSlug={SLUG} align="left" />
      </Box>
    </>
  );
}
