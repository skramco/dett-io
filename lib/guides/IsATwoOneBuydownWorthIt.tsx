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
  BUYDOWN_COST,
  BUYDOWN_GUIDE_REVIEWED_LABEL,
  BUYDOWN_GUIDE_SLUG,
  BUYDOWN_GUIDE_SOURCES,
  CALCULATOR_MAX_PAYMENT_DURING_HOLD,
  CALCULATOR_YEAR1_BACK_END,
  CALCULATOR_YEAR1_BAND,
  CALCULATOR_YEAR1_HOUSING,
  DTI_YEAR1_HREF,
  DTI_YEAR2_HREF,
  DTI_YEAR3_HREF,
  EXAMPLE_ANNUAL_INCOME,
  EXAMPLE_CAR_PAYMENT,
  EXAMPLE_DOWN_PAYMENT,
  EXAMPLE_DOWN_PERCENT,
  EXAMPLE_FIVE_YEAR_HREF,
  EXAMPLE_HOME_PRICE,
  EXAMPLE_INSURANCE_ANNUAL,
  EXAMPLE_LOAN_AMOUNT,
  EXAMPLE_LOAN_TERM,
  EXAMPLE_MONTHLY_HOUSING_EXTRAS,
  EXAMPLE_MONTHLY_INCOME,
  EXAMPLE_MONTHLY_INSURANCE,
  EXAMPLE_MONTHLY_TAX,
  EXAMPLE_NOTE_RATE,
  EXAMPLE_OTHER_DEBTS,
  EXAMPLE_POINTS_COST,
  EXAMPLE_POINTS_COUNT,
  EXAMPLE_POINTS_RATE,
  EXAMPLE_PROPERTY_TAX_ANNUAL,
  EXAMPLE_SHORT_STAY_YEARS,
  EXAMPLE_STAY_YEARS,
  EXAMPLE_STUDENT_LOAN,
  EXAMPLE_TIMELINE_HREF,
  EXAMPLE_YEAR1_RATE,
  EXAMPLE_YEAR2_RATE,
  FIVE_YEAR_BUYDOWN,
  FIVE_YEAR_PAR,
  FIVE_YEAR_POINTS,
  PAYMENT_YEAR_ROWS,
  POINTS_BACK_END,
  POINTS_FRONT_END,
  POINTS_HOUSING,
  POINTS_PI_ROUNDED,
  POINTS_TOTAL_DEBTS,
  SEVEN_YEAR_BUYDOWN,
  SEVEN_YEAR_PAR,
  SEVEN_YEAR_POINTS,
  TOTAL_DEBT_SHARE_LINE,
  YEAR1_PI,
  YEAR1_ROW,
  YEAR2_PI,
  YEAR2_PI_STEP,
  YEAR2_ROW,
  YEAR3_PI,
  YEAR3_PI_STEP,
  YEAR3_ROW,
  formatExampleRate,
  formatPi,
  formatShare,
  guideSource,
} from '@/lib/guides/buydownGuideExample';

const SLUG = BUYDOWN_GUIDE_SLUG;
const faqs = guideFaqs[SLUG] ?? [];

function lineLabel(fits: boolean): string {
  return fits ? 'Under the 36% line' : 'Above the 36% line';
}

export function IsATwoOneBuydownWorthIt() {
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
          In this example, a 2-1 buydown lowers the payment for two years, leaves the total cost over the stay
          unchanged, and the full payment from year 3 does not fit this budget
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Year 1 principal and interest is {formatCurrency(YEAR1_ROW.principalAndInterestRounded)}, year 2 is{' '}
          {formatCurrency(YEAR2_ROW.principalAndInterestRounded)}, and year 3 onward is{' '}
          {formatCurrency(YEAR3_ROW.principalAndInterestRounded)}. Over a {EXAMPLE_STAY_YEARS}-year stay the buydown
          net cost is {formatCurrency(SEVEN_YEAR_BUYDOWN.netCost)}, the same as the plain 30-year loan. From year 3
          the housing payment is {formatCurrency(YEAR3_ROW.housing)}, and total monthly debts are{' '}
          {formatShare(YEAR3_ROW.backEnd)} of income, above the {TOTAL_DEBT_SHARE_LINE}% planning line. A buydown
          does not change the payment this household has to carry after year two. Every figure is an example.
        </Typography>
      </Paper>

      <p>
        The question is whether a 2-1 buydown is worth taking, and what the payment does after the lower years end.
        A temporary buydown sets money aside so the borrower pays less in the first years. The note rate stays the
        same. After the buydown period, the full note payment is due. For this labeled household, the first two
        years keep total monthly debts under the {TOTAL_DEBT_SHARE_LINE}% planning line, and the full payment from
        year 3 does not.
      </p>
      <p>
        <strong>Example household (illustrative, not a quote).</strong> The home price is{' '}
        {formatCurrency(EXAMPLE_HOME_PRICE)}. The down payment is {EXAMPLE_DOWN_PERCENT}% (
        {formatCurrency(EXAMPLE_DOWN_PAYMENT)}). The loan is {formatCurrency(EXAMPLE_LOAN_AMOUNT)} on a{' '}
        {EXAMPLE_LOAN_TERM}-year fixed term. The note rate is {formatExampleRate(EXAMPLE_NOTE_RATE)}. The offer is a
        2-1 temporary buydown: {formatExampleRate(EXAMPLE_YEAR1_RATE)} effective rate in year 1,{' '}
        {formatExampleRate(EXAMPLE_YEAR2_RATE)} in year 2, and {formatExampleRate(EXAMPLE_NOTE_RATE)} from year 3.
        Property taxes are {formatCurrency(EXAMPLE_PROPERTY_TAX_ANNUAL)} a year (
        {formatCurrency(EXAMPLE_MONTHLY_TAX)} a month). Homeowners insurance is{' '}
        {formatCurrency(EXAMPLE_INSURANCE_ANNUAL)} a year ({formatCurrency(EXAMPLE_MONTHLY_INSURANCE)} a month). HOA
        is {formatCurrency(0)}. Gross monthly income is {formatCurrency(EXAMPLE_MONTHLY_INCOME)} (
        {formatCurrency(EXAMPLE_ANNUAL_INCOME)} a year). Other monthly debts are {formatCurrency(EXAMPLE_OTHER_DEBTS)}{' '}
        (car {formatCurrency(EXAMPLE_CAR_PAYMENT)}, student loan {formatCurrency(EXAMPLE_STUDENT_LOAN)}). The
        expected stay is {EXAMPLE_STAY_YEARS} years, with a {EXAMPLE_SHORT_STAY_YEARS}-year variant. The points
        comparison is {formatCurrency(EXAMPLE_POINTS_COST)} ({EXAMPLE_POINTS_COUNT} points) for a{' '}
        {formatExampleRate(EXAMPLE_POINTS_RATE)} example rate. All rates are examples chosen for the illustration.
        None is a current market rate, an offer, or a promise.
      </p>

      <h2>How a 2-1 buydown works</h2>
      <p>
        The <a href={guideSource('fannieBuydown')}>Fannie Mae Selling Guide</a> says the mortgage instruments must
        reflect the permanent payment terms, and that a buydown plan may not change the terms of the mortgage note.
        The note rate stays {formatExampleRate(EXAMPLE_NOTE_RATE)} in this example. Funds set aside at closing cover
        part of each payment in year 1, when the borrower&apos;s effective rate is 2 percentage points below the note
        rate, and in year 2, when it is 1 percentage point below. From year 3 the borrower pays the full note
        payment.
      </p>
      <p>
        Fannie Mae limits a temporary buydown period to 3 years, with increases of not more than 1% in the
        borrower&apos;s portion of the rate each year. A 2-1 plan fits that yearly step: 2 points below the note
        rate, then 1 point below, then the note rate. Fannie Mae also says the lender must qualify the borrower
        based on the note rate without consideration of the bought-down rate. That is why this page checks the full
        payment, not only the Year 1 payment.
      </p>
      <p>
        The seller, the builder, or sometimes the lender funds the buydown. The calculator notes that the subsidy is
        usually seller- or builder-paid. When an interested party such as the seller or builder funds it,{' '}
        <a href={guideSource('fannieIpc')}>Fannie Mae&apos;s interested party contribution rules</a> apply. Those
        contributions cover costs typically paid by the buyer, and interest rate buydowns are included. The cost of
        an interested-party buydown counts toward the contribution limits.
      </p>

      <h2>Worked example: the payment year by year</h2>
      <p>
        Open <Link href={EXAMPLE_TIMELINE_HREF}>this labeled {EXAMPLE_STAY_YEARS}-year example</Link>. The link sets
        the {formatCurrency(EXAMPLE_LOAN_AMOUNT)} loan, the {formatExampleRate(EXAMPLE_NOTE_RATE)} example note rate,
        the 2-1 buydown, taxes, insurance, income, and other debts, so a live market-rate default cannot replace the
        example rate. Principal and interest below comes from the same payment formula the calculators use. Dollar
        amounts with cents are the unrounded payment. The tables also show the dollar the calculators display.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Period</th>
              <th>Effective rate</th>
              <th>Principal and interest</th>
              <th>Shown as</th>
              <th>Full monthly housing payment</th>
            </tr>
          </thead>
          <tbody>
            {PAYMENT_YEAR_ROWS.map((row) => (
              <tr key={row.id}>
                <td>{row.period}</td>
                <td>{formatExampleRate(row.effectiveRate)}</td>
                <td>{formatPi(row.principalAndInterest)}</td>
                <td>{formatCurrency(row.principalAndInterestRounded)}</td>
                <td>{formatCurrency(row.housing)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        The payment rises by about {formatCurrency(Math.round(YEAR2_PI_STEP))} a month in year 2 and by about{' '}
        {formatCurrency(Math.round(YEAR3_PI_STEP))} more in year 3, counting principal and interest. Year 1 is{' '}
        {formatPi(YEAR1_PI)}, year 2 is {formatPi(YEAR2_PI)}, and year 3 onward is {formatPi(YEAR3_PI)}. Housing adds{' '}
        {formatCurrency(EXAMPLE_MONTHLY_HOUSING_EXTRAS)} of tax and insurance. The buydown cost is{' '}
        {formatCurrency(BUYDOWN_COST)}. It equals the payment reductions:{' '}
        {formatPi(YEAR3_PI)} minus {formatPi(YEAR1_PI)}, times 12, plus {formatPi(YEAR3_PI)} minus {formatPi(YEAR2_PI)},
        times 12. The note rate and the loan balance schedule do not change. The buydown funds cover part of each
        payment in the first two years.
      </p>
      <p>
        A {EXAMPLE_SHORT_STAY_YEARS}-year stay uses the same payment schedule. Open{' '}
        <Link href={EXAMPLE_FIVE_YEAR_HREF}>the same household with a {EXAMPLE_SHORT_STAY_YEARS}-year stay</Link>.
      </p>

      <h2>What it costs over the stay</h2>
      <p>
        Net cost here is the figure the timeline calculator uses: principal and interest paid during the stay, plus
        upfront cost, minus the principal paid off by the sale. For the buydown, the calculator counts the{' '}
        {formatCurrency(BUYDOWN_COST)} subsidy as that upfront cost. Dollar amounts are rounded to the nearest
        dollar, which is how the calculator shows them.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Stay</th>
              <th>2-1 buydown net cost</th>
              <th>Plain 30-year fixed net cost</th>
              <th>Points ({formatCurrency(EXAMPLE_POINTS_COST)} for {formatExampleRate(EXAMPLE_POINTS_RATE)}) net cost</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{EXAMPLE_STAY_YEARS} years</td>
              <td>{formatCurrency(SEVEN_YEAR_BUYDOWN.netCost)}</td>
              <td>{formatCurrency(SEVEN_YEAR_PAR.netCost)}</td>
              <td>{formatCurrency(SEVEN_YEAR_POINTS.netCost)}</td>
            </tr>
            <tr>
              <td>{EXAMPLE_SHORT_STAY_YEARS} years</td>
              <td>{formatCurrency(FIVE_YEAR_BUYDOWN.netCost)}</td>
              <td>{formatCurrency(FIVE_YEAR_PAR.netCost)}</td>
              <td>{formatCurrency(FIVE_YEAR_POINTS.netCost)}</td>
            </tr>
          </tbody>
        </Box>
      </Box>
      <p>
        On this example the 2-1 buydown has the same net cost as the plain 30-year loan over a{' '}
        {EXAMPLE_SHORT_STAY_YEARS}-year or {EXAMPLE_STAY_YEARS}-year stay. It shifts when the payments are lower. It
        does not lower the total. If the seller or builder pays the buydown, the buyer pays less in the first two
        years without paying the {formatCurrency(BUYDOWN_COST)}, but the full note payment still starts in year 3.
      </p>
      <p>
        The <a href={guideSource('cfpbPoints')}>CFPB</a> says points lower the interest rate in exchange for paying
        more at closing. In this example the points option lowers net cost over these stays:{' '}
        {formatCurrency(SEVEN_YEAR_POINTS.netCost)} over {EXAMPLE_STAY_YEARS} years, against{' '}
        {formatCurrency(SEVEN_YEAR_PAR.netCost)} on the plain loan, and {formatCurrency(FIVE_YEAR_POINTS.netCost)}{' '}
        over {EXAMPLE_SHORT_STAY_YEARS} years, against {formatCurrency(FIVE_YEAR_PAR.netCost)}. The points housing
        payment is {formatCurrency(POINTS_HOUSING)}, {formatShare(POINTS_BACK_END)} of income with the other debts,
        also above the {TOTAL_DEBT_SHARE_LINE}% line. A lower net cost does not make that payment fit this example
        budget. This page does not treat points as the option to use for this household either.
      </p>

      <h2>Does the full payment fit the budget?</h2>
      <p>
        This check is back-end debt-to-income: the housing payment plus the other monthly debts, divided by the{' '}
        {formatCurrency(EXAMPLE_MONTHLY_INCOME)} gross income. The{' '}
        <a href={guideSource('cfpbDti')}>CFPB</a> defines debt-to-income as all monthly debt payments divided by
        gross monthly income, and says different loan products and lenders have different limits. The planning line
        on this page is {TOTAL_DEBT_SHARE_LINE}% of gross income, the same line the recent guides on this site use. A
        share under that line is a readiness check for this example. It is not a decision on a loan. The DTI links
        put that year&apos;s principal and interest in the mortgage payment field. Tax and insurance are entered as
        yearly amounts.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Period</th>
              <th>Housing payment</th>
              <th>Other monthly debts</th>
              <th>Total monthly debts</th>
              <th>Share of {formatCurrency(EXAMPLE_MONTHLY_INCOME)}</th>
              <th>Front-end</th>
              <th>Planning line</th>
            </tr>
          </thead>
          <tbody>
            {PAYMENT_YEAR_ROWS.map((row) => (
              <tr key={row.id}>
                <td>{row.period}</td>
                <td>{formatCurrency(row.housing)}</td>
                <td>{formatCurrency(row.otherDebts)}</td>
                <td>{formatCurrency(row.totalDebts)}</td>
                <td>{formatShare(row.backEnd)}</td>
                <td>{formatShare(row.frontEnd)}</td>
                <td>{lineLabel(row.fitsTotalDebtLine)}</td>
              </tr>
            ))}
            <tr>
              <td>Points, {formatExampleRate(EXAMPLE_POINTS_RATE)}</td>
              <td>{formatCurrency(POINTS_HOUSING)}</td>
              <td>{formatCurrency(EXAMPLE_OTHER_DEBTS)}</td>
              <td>{formatCurrency(POINTS_TOTAL_DEBTS)}</td>
              <td>{formatShare(POINTS_BACK_END)}</td>
              <td>{formatShare(POINTS_FRONT_END)}</td>
              <td>{lineLabel(POINTS_BACK_END <= TOTAL_DEBT_SHARE_LINE)}</td>
            </tr>
          </tbody>
        </Box>
      </Box>
      <p>The same income, taxes, insurance, and other debts are on these links:</p>
      <ul>
        <li>
          <Link href={DTI_YEAR1_HREF}>
            Year 1 of the buydown, principal and interest {formatCurrency(YEAR1_ROW.principalAndInterestRounded)}
          </Link>
        </li>
        <li>
          <Link href={DTI_YEAR2_HREF}>
            Year 2 of the buydown, principal and interest {formatCurrency(YEAR2_ROW.principalAndInterestRounded)}
          </Link>
        </li>
        <li>
          <Link href={DTI_YEAR3_HREF}>
            Year 3 and after, the full note payment, principal and interest{' '}
            {formatCurrency(YEAR3_ROW.principalAndInterestRounded)}
          </Link>
        </li>
      </ul>
      <p>
        In years 1 and 2 the buydown payment keeps total monthly debts under the {TOTAL_DEBT_SHARE_LINE}% planning
        line for this example household: {formatShare(YEAR1_ROW.backEnd)} in year 1 and{' '}
        {formatShare(YEAR2_ROW.backEnd)} in year 2. From year 3, the full note payment puts total monthly debts at{' '}
        {formatShare(YEAR3_ROW.backEnd)}, above the line, so the full payment does not fit this example budget. The
        points payment is {formatCurrency(POINTS_PI_ROUNDED)} of principal and interest, with housing of{' '}
        {formatCurrency(POINTS_HOUSING)} and a {formatShare(POINTS_BACK_END)} back-end share, also above the line. A
        household with different income or debts can get a different result.
      </p>
      <Alert severity="warning" sx={{ my: 3, borderRadius: '4px' }}>
        <Typography variant="body2">
          The <Link href={EXAMPLE_TIMELINE_HREF}>Which Loan Fits My Timeline?</Link> calculator bases the 2-1
          buydown&apos;s debt-to-income figures and labels on the Year 1 payment only. For this example it shows the
          buydown with a {formatCurrency(CALCULATOR_YEAR1_HOUSING)} housing payment, a{' '}
          {formatShare(CALCULATOR_YEAR1_BACK_END)} back-end share, and a {CALCULATOR_YEAR1_BAND} band. It also uses{' '}
          {formatCurrency(CALCULATOR_MAX_PAYMENT_DURING_HOLD)} as the highest principal and interest during the stay,
          even though the payment steps up to {formatCurrency(YEAR2_ROW.housing)} of housing in year 2 and{' '}
          {formatCurrency(YEAR3_ROW.housing)} from year 3, which is {formatShare(YEAR3_ROW.backEnd)} of income with
          the other debts. Its summary for this input names the 2-1 buydown from that Year 1 housing payment of{' '}
          {formatCurrency(CALCULATOR_YEAR1_HOUSING)} a month. A reader who opens the prefilled calculator should not
          treat that Year 1 figure as the payment after year two. This page checks the full Year 3 payment of{' '}
          {formatCurrency(YEAR3_ROW.housing)} a month against the {TOTAL_DEBT_SHARE_LINE}% line. This guide does not
          change the calculator.
        </Typography>
      </Alert>
      <Alert severity="info" sx={{ my: 3, borderRadius: '4px' }}>
        Planning lines are for readiness. They are not a promise that a payment will fit your budget, and they are
        not a decision on a loan. Change the loan amount, the rates on your written estimate, taxes, insurance,
        income, debts, and how long you might actually stay before you rely on this example.
      </Alert>

      <h2>Questions to ask before accepting a buydown</h2>
      <ul>
        <li>
          <strong>Who pays for it?</strong> Ask whether the seller, the builder, the lender, or the buyer funds the
          buydown, and whether that cost is already in the price or the cash to close.
        </li>
        <li>
          <strong>What will the full note payment be?</strong> Ask for principal and interest at the note rate, and
          for the full housing payment with taxes and insurance, not only the Year 1 figure.
        </li>
        <li>
          <strong>Can the household carry the full payment from year 3?</strong> In this example the Year 3 housing
          payment is {formatCurrency(YEAR3_ROW.housing)}, and total monthly debts are {formatShare(YEAR3_ROW.backEnd)}{' '}
          of income, above the {TOTAL_DEBT_SHARE_LINE}% line. A lower payment in years 1 and 2 does not answer that
          question.
        </li>
        <li>
          <strong>What happens to unused funds if the loan is paid off or refinanced early?</strong> Fannie Mae says
          that if the mortgage is paid in full during the buydown period, the funds should be credited to the payoff,
          or they may be returned as the buydown agreement specifies. Ask what the written agreement says.
        </li>
      </ul>

      <h2>How to run your numbers</h2>
      <ol>
        <li>
          Open the <Link href={EXAMPLE_TIMELINE_HREF}>prefilled {EXAMPLE_STAY_YEARS}-year example</Link>, or the{' '}
          <Link href={EXAMPLE_FIVE_YEAR_HREF}>same household at {EXAMPLE_SHORT_STAY_YEARS} years</Link>. Confirm the
          buydown type shows 2-1 and the stay matches the years you expect to keep the loan.
        </li>
        <li>
          Replace the {formatCurrency(EXAMPLE_LOAN_AMOUNT)} loan amount, the {formatExampleRate(EXAMPLE_NOTE_RATE)}{' '}
          example note rate, taxes, insurance, income, and other debts with the figures on the written estimate and
          your own budget. None of the example rates is a rate you will be offered.
        </li>
        <li>
          Look at each year&apos;s payment, not only Year 1. In this example principal and interest is{' '}
          {formatCurrency(YEAR1_ROW.principalAndInterestRounded)}, then{' '}
          {formatCurrency(YEAR2_ROW.principalAndInterestRounded)}, then{' '}
          {formatCurrency(YEAR3_ROW.principalAndInterestRounded)}.
        </li>
        <li>
          Check the full payment after year two with the DTI calculator. Start from the{' '}
          <Link href={DTI_YEAR1_HREF}>Year 1</Link>, <Link href={DTI_YEAR2_HREF}>Year 2</Link>, and{' '}
          <Link href={DTI_YEAR3_HREF}>Year 3</Link> links, then replace the income, payment, taxes, insurance, and
          debts with yours. In this example the Year 3 payment does not fit the {TOTAL_DEBT_SHARE_LINE}% line.
        </li>
      </ol>

      <h2>Related pages</h2>
      <ul>
        <li>
          <Link href="/guides/mortgage-if-moving-in-five-to-seven-years">
            If I plan to move in five to seven years, how do loan types compare?
          </Link>
        </li>
        <li>
          <Link href="/guides/how-much-does-a-higher-rate-change-my-mortgage-payment">
            How much does a higher rate change my mortgage payment?
          </Link>
        </li>
        <li>
          <Link href="/guides/what-debt-to-income-ratio-should-i-have-before-buying-a-house">
            What debt-to-income ratio should I have before buying a house?
          </Link>
        </li>
        <li>
          <Link href="/guides/true-monthly-mortgage-payment">Understanding your true monthly mortgage payment</Link>
        </li>
        <li>
          <Link href="/guides/what-are-closing-costs">What are closing costs?</Link>
        </li>
        <li>
          <Link href="/calculators/loan-timeline">Which Loan Fits My Timeline?</Link>, without this household filled
          in
        </li>
        <li>
          <Link href="/calculators/dti">DTI calculator</Link>
        </li>
      </ul>

      <h2>Sources</h2>
      <ul>
        {BUYDOWN_GUIDE_SOURCES.map((source) => (
          <li key={source.id}>
            <a href={source.href}>{source.label}</a>
          </li>
        ))}
        <li>
          <Link href={EXAMPLE_TIMELINE_HREF}>Dett loan-timeline calculator</Link> (this example) and{' '}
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
        Last reviewed {BUYDOWN_GUIDE_REVIEWED_LABEL}. Educational estimates only. Dett.io is not a lender or broker.
      </Typography>

      <Box sx={{ mt: 4 }}>
        <ClozableBlurb placement="guide" calculatorSlug={SLUG} align="left" />
      </Box>
    </>
  );
}
