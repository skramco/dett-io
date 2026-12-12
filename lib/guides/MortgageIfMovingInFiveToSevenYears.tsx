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
  ARM_ADJUSTED_PAYMENT,
  ARM_ADJUSTED_RATE,
  ARM_HAS_ADJUSTED_BY_YEAR_FIVE,
  ARM_HAS_ADJUSTED_BY_YEAR_SEVEN,
  ARM_MODEL_SAMPLE_COUNT,
  ARM_P10_TOTAL_PAID,
  ARM_P90_TOTAL_PAID,
  ARM_SHARE_OF_PATHS_BELOW_PAR,
  ARM_WORST_CASE_PAYMENT,
  ARM_WORST_CASE_RATE,
  ARM_YEAR_5,
  ARM_YEAR_6,
  ARM_YEAR_7,
  ARM_YEAR_ROWS,
  CALCULATOR_COMFORTABLE_BACK_END,
  CALCULATOR_STRETCH_BACK_END,
  CAP_STEPS_DURING_STAY,
  EXAMPLE_ANNUAL_INCOME,
  EXAMPLE_ARM_ADJUSTMENT_CAP,
  EXAMPLE_ARM_ADJUSTMENT_FREQUENCY,
  EXAMPLE_ARM_FIXED_PERIOD,
  EXAMPLE_ARM_INITIAL_CAP,
  EXAMPLE_ARM_INITIAL_RATE,
  EXAMPLE_ARM_LIFETIME_CAP,
  EXAMPLE_ARM_MARGIN,
  EXAMPLE_ARM_PRODUCT,
  EXAMPLE_CAR_PAYMENT,
  EXAMPLE_CREDIT_SCORE,
  EXAMPLE_DOWN_PAYMENT,
  EXAMPLE_DOWN_PERCENT,
  EXAMPLE_FIFTEEN_YEAR_RATE,
  EXAMPLE_FIVE_YEAR_HREF,
  EXAMPLE_HOME_PRICE,
  EXAMPLE_INDEX_RATE,
  EXAMPLE_INSURANCE_ANNUAL,
  EXAMPLE_LOAN_AMOUNT,
  EXAMPLE_MONTHLY_HOUSING_EXTRAS,
  EXAMPLE_MONTHLY_INCOME,
  EXAMPLE_MONTHLY_INSURANCE,
  EXAMPLE_MONTHLY_TAX,
  EXAMPLE_OTHER_DEBTS,
  EXAMPLE_OTHER_MINIMUMS,
  EXAMPLE_PAR_RATE,
  EXAMPLE_POINTS_COST,
  EXAMPLE_POINTS_RATE,
  EXAMPLE_POINTS_RATE_DROP,
  EXAMPLE_PROPERTY_TAX_ANNUAL,
  EXAMPLE_RATE_AS_OF_LABEL,
  EXAMPLE_SHORT_STAY_YEARS,
  EXAMPLE_STAY_YEARS,
  EXAMPLE_TAX_RATE,
  EXAMPLE_TIMELINE_HREF,
  EXPECTED_ADJUSTED_BUDGET,
  EXTRA_PRINCIPAL_BUDGET,
  EXTRA_PRINCIPAL_MONTHLY,
  EXTRA_PRINCIPAL_PI,
  FALLING_INDEX,
  FANNIE_DU_MAXIMUM,
  FANNIE_MANUAL_HIGHER_BAND,
  FIRST_CAP_MONTH,
  FIVE_YEAR_ARM,
  FIVE_YEAR_FIFTEEN,
  FIVE_YEAR_OPTIONS,
  FIVE_YEAR_PAR,
  FIVE_YEAR_POINTS,
  FULLY_INDEXED_RATE,
  HOUSING_SHARE_LINE,
  POINTS_BREAK_EVEN_MONTHS,
  POINTS_MONTHLY_SAVINGS,
  RISING_INDEX,
  SEVEN_YEAR_ARM,
  SEVEN_YEAR_FIFTEEN,
  SEVEN_YEAR_OPTIONS,
  SEVEN_YEAR_PAR,
  SEVEN_YEAR_POINTS,
  TIMELINE_GUIDE_REVIEWED_LABEL,
  TIMELINE_GUIDE_SLUG,
  TIMELINE_GUIDE_SOURCES,
  TOTAL_DEBT_SHARE_LINE,
  WORST_CASE_BUDGET,
  formatExampleRate,
  formatShare,
  guideSource,
  type TimelineOptionRow,
} from '@/lib/guides/timelineMoveGuideExample';

const SLUG = TIMELINE_GUIDE_SLUG;
const faqs = guideFaqs[SLUG] ?? [];

function lineLabel(row: Pick<TimelineOptionRow, 'fitsHousingLine' | 'fitsTotalDebtLine'>): string {
  if (row.fitsHousingLine && row.fitsTotalDebtLine) return 'Inside both lines';
  if (!row.fitsHousingLine && !row.fitsTotalDebtLine) return 'Over both lines';
  if (!row.fitsHousingLine) return 'Over the housing line';
  return 'Over the total-debt line';
}

export function MortgageIfMovingInFiveToSevenYears() {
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
          A payment that misses the household budget is not the option to use, even when its net cost over{' '}
          {EXAMPLE_SHORT_STAY_YEARS} to {EXAMPLE_STAY_YEARS} years is lower
        </Typography>
        <Typography variant="body1" color="text.secondary">
          In this labeled example, the 15-year fixed has the lowest net cost over {EXAMPLE_STAY_YEARS} years,{' '}
          {formatCurrency(SEVEN_YEAR_FIFTEEN.netCost)}, and the payment is over both planning lines, so this page does
          not treat the 15-year as the option to use. The 30-year payment at the par rate fits. Paying{' '}
          {formatCurrency(EXAMPLE_POINTS_COST)} in points also fits, and in this example its net cost is lower than the
          par loan. The {EXAMPLE_ARM_PRODUCT} starts inside the lines, and on the expected index the later payment
          still fits, but the cap-driven payment is over both lines before year {EXAMPLE_STAY_YEARS} ends. If this
          household cannot carry that higher payment, this page does not treat the ARM as the option to use either.
          Every figure is an example.
        </Typography>
      </Paper>

      <p>
        The <a href={guideSource('cfpbTerm')}>Consumer Financial Protection Bureau (CFPB)</a> says a shorter loan term
        generally has a higher monthly payment, a lower rate, and a lower total cost, and a longer term generally has
        a lower payment and a higher total cost. The{' '}
        <a href={guideSource('cfpbPoints')}>CFPB also says</a> discount points lower the rate in exchange for more cash
        at closing, and that if you are not sure how long you will keep the loan you should compare the total cost
        over more than one timeframe. An <a href={guideSource('cfpbArm')}>adjustable-rate mortgage (ARM)</a> can start
        with a lower rate. The <a href={guideSource('cfpbCharm')}>CFPB handbook</a> says to consider an ARM only if you
        can afford the payment increases, including the maximum the caps allow, and not to count on refinancing before
        the rate increases.
      </p>
      <p>
        This guide walks one labeled household through Dett&apos;s{' '}
        <Link href={EXAMPLE_TIMELINE_HREF}>Which Loan Fits My Timeline?</Link> calculator for a{' '}
        {EXAMPLE_STAY_YEARS}-year stay, then the same household with the stay set to {EXAMPLE_SHORT_STAY_YEARS} years.
        It does not repeat the tables on the <Link href="/compare/15-vs-30-year">15-year and 30-year comparison</Link>{' '}
        or the <Link href="/compare/arm-vs-fixed">ARM and fixed comparison</Link>. It does not promise a rate, a
        payment, or a loan.
      </p>

      <h2>Labeled example: a {formatCurrency(EXAMPLE_LOAN_AMOUNT)} loan and a {EXAMPLE_STAY_YEARS}-year stay</h2>
      <p>
        Open <Link href={EXAMPLE_TIMELINE_HREF}>this labeled example</Link>. The link sets every field the calculator
        reads from the address bar, including income. Without income, the calculator will not recommend an option.
      </p>
      <ul>
        <li>
          Example home price: {formatCurrency(EXAMPLE_HOME_PRICE)}. Example down payment:{' '}
          {formatCurrency(EXAMPLE_DOWN_PAYMENT)} ({EXAMPLE_DOWN_PERCENT}%). Example loan:{' '}
          {formatCurrency(EXAMPLE_LOAN_AMOUNT)}. At {EXAMPLE_DOWN_PERCENT}% down, this example has no PMI line. How PMI
          works with a smaller down payment is in the <Link href="/guides/how-much-is-pmi">PMI guide</Link>.
        </li>
        <li>
          Example income: {formatCurrency(EXAMPLE_ANNUAL_INCOME)} a year ({formatCurrency(EXAMPLE_MONTHLY_INCOME)} a
          month, before taxes). Example other debts: a {formatCurrency(EXAMPLE_CAR_PAYMENT)} car payment and{' '}
          {formatCurrency(EXAMPLE_OTHER_MINIMUMS)} of other monthly minimums, {formatCurrency(EXAMPLE_OTHER_DEBTS)}{' '}
          combined. The calculator has one field for those debts.
        </li>
        <li>
          Example property tax: {EXAMPLE_TAX_RATE}% of the price ({formatCurrency(EXAMPLE_PROPERTY_TAX_ANNUAL)} a year,{' '}
          {formatCurrency(EXAMPLE_MONTHLY_TAX)} a month). Example insurance: {formatCurrency(EXAMPLE_INSURANCE_ANNUAL)} a
          year ({formatCurrency(EXAMPLE_MONTHLY_INSURANCE)} a month). Together that is{' '}
          {formatCurrency(EXAMPLE_MONTHLY_HOUSING_EXTRAS)} on top of principal and interest. Example HOA: none. The
          credit score on the link is {EXAMPLE_CREDIT_SCORE}, which matters only if the price is changed enough to add
          PMI.
        </li>
        <li>
          Example 30-year rate: {formatExampleRate(EXAMPLE_PAR_RATE)}. Example 15-year rate:{' '}
          {formatExampleRate(EXAMPLE_FIFTEEN_YEAR_RATE)}. Both are the calculator&apos;s stored{' '}
          <a href={guideSource('freddiePmms')}>Freddie Mac PMMS</a> figures for the {EXAMPLE_RATE_AS_OF_LABEL}. They
          are illustrations, not a rate you will be offered.
        </li>
        <li>
          Example points: {formatCurrency(EXAMPLE_POINTS_COST)} up front, which is 2 points on this loan, for a rate of{' '}
          {formatExampleRate(EXAMPLE_POINTS_RATE)}. That is the 30-year example minus {EXAMPLE_POINTS_RATE_DROP}{' '}
          percentage points, the spread the calculator uses. It is not a PMMS quote for what two points buy. The{' '}
          <a href={guideSource('cfpbPoints')}>CFPB</a> says one point is 1% of the loan amount.
        </li>
        <li>
          Example ARM: a {EXAMPLE_ARM_PRODUCT} starting at {formatExampleRate(EXAMPLE_ARM_INITIAL_RATE)} for{' '}
          {EXAMPLE_ARM_FIXED_PERIOD} years, then adjusting every {EXAMPLE_ARM_ADJUSTMENT_FREQUENCY} months, with{' '}
          {EXAMPLE_ARM_INITIAL_CAP}/{EXAMPLE_ARM_ADJUSTMENT_CAP}/{EXAMPLE_ARM_LIFETIME_CAP} caps. The starting ARM rate
          is the calculator&apos;s stored illustration. It is not a Freddie Mac PMMS series. The example index is{' '}
          {formatExampleRate(EXAMPLE_INDEX_RATE)} and the example margin is {formatExampleRate(EXAMPLE_ARM_MARGIN)}.
          Those are inputs, not a forecast. Fully indexed, index plus margin, is {formatExampleRate(FULLY_INDEXED_RATE)}.
        </li>
        <li>
          Lender credit is set to {formatCurrency(0)} and the credit rate is set equal to the par rate, so the
          calculator&apos;s own starting credit does not appear as another option. Other closing costs are treated as
          the same on every option. The only upfront difference in this example is the points.
        </li>
      </ul>

      <h2>What each option costs over the {EXAMPLE_STAY_YEARS} years they expect to stay</h2>
      <p>
        Net cost here is the principal and interest paid during the stay, plus upfront points, minus the principal paid
        off by the sale. The balance left is what a sale still has to cover. Selling costs, such as a commission, are
        not in these figures. Dollar amounts are rounded to the nearest dollar, which is how the calculator shows them.
        The ARM row uses the calculator&apos;s expected index path. The cap path is in the next section.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Option in this example</th>
              <th>Example rate</th>
              <th>Upfront points</th>
              <th>Paid during the stay</th>
              <th>Balance left</th>
              <th>Net cost</th>
            </tr>
          </thead>
          <tbody>
            {SEVEN_YEAR_OPTIONS.map((row) => (
              <tr key={row.id}>
                <td>{row.option}</td>
                <td>{formatExampleRate(row.rate)}</td>
                <td>{formatCurrency(row.upfrontCost)}</td>
                <td>{formatCurrency(row.totalPaidDuringHold)}</td>
                <td>{formatCurrency(row.remainingBalance)}</td>
                <td>{formatCurrency(row.netCost)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        The 15-year row leaves a balance of {formatCurrency(SEVEN_YEAR_FIFTEEN.remainingBalance)}. The par 30-year
        still owes {formatCurrency(SEVEN_YEAR_PAR.remainingBalance)}. That gap is why the 15-year net cost is{' '}
        {formatCurrency(SEVEN_YEAR_FIFTEEN.netCost)}, the lowest of the four, even though the household sends{' '}
        {formatCurrency(SEVEN_YEAR_FIFTEEN.totalPaidDuringHold)} during the stay, more cash than the par loan&apos;s{' '}
        {formatCurrency(SEVEN_YEAR_PAR.totalPaidDuringHold)}. The{' '}
        <Link href="/guides/why-is-most-of-my-mortgage-payment-going-to-interest">interest guide</Link> shows why a
        30-year balance falls slowly. This page does not repeat that schedule. The full-term 15-year and 30-year
        comparison is on the <Link href="/compare/15-vs-30-year">comparison page</Link>.
      </p>
      <p>
        Points add {formatCurrency(EXAMPLE_POINTS_COST)} at closing. Principal and interest is{' '}
        {formatCurrency(POINTS_MONTHLY_SAVINGS)} a month lower than the par loan ({formatCurrency(SEVEN_YEAR_POINTS.initialPayment)}{' '}
        instead of {formatCurrency(SEVEN_YEAR_PAR.initialPayment)}). Dividing the upfront cost by that monthly
        difference is {POINTS_BREAK_EVEN_MONTHS} months. That is the calculator&apos;s payment-only break-even. It does
        not include the lower balance. Over {EXAMPLE_STAY_YEARS} years the points net cost is{' '}
        {formatCurrency(SEVEN_YEAR_POINTS.netCost)} and the par net cost is {formatCurrency(SEVEN_YEAR_PAR.netCost)}.
        The points balance is {formatCurrency(SEVEN_YEAR_POINTS.remainingBalance)}, against{' '}
        {formatCurrency(SEVEN_YEAR_PAR.remainingBalance)} on the par loan. In this example the upfront cost is recovered
        inside the seven-year stay. A smaller rate drop can leave it unrecovered. The{' '}
        <a href={guideSource('cfpbPoints')}>CFPB</a> says the rate reduction for each point depends on the lender, the
        loan, and the market.
      </p>
      <p>Every figure in the table is an example from the assumptions above.</p>

      <h2>How the ARM caps change the picture after year {EXAMPLE_ARM_FIXED_PERIOD}</h2>
      <p>
        The <a href={guideSource('cfpbCaps')}>CFPB</a> describes three caps. The initial cap limits the first change
        after the fixed period. The subsequent cap limits each later change. The lifetime cap limits the total change
        over the life of the loan. The CFPB says an initial cap of 2 or 5 percentage points, a later cap of 1 or 2, and
        a lifetime cap of 5 are common. This example uses {EXAMPLE_ARM_INITIAL_CAP}/{EXAMPLE_ARM_ADJUSTMENT_CAP}/{EXAMPLE_ARM_LIFETIME_CAP}, the calculator&apos;s starting caps. That is this example, not a claim that every
        ARM uses those caps. The <a href={guideSource('cfpbCharm')}>CFPB handbook</a> describes a 5/6m ARM as a rate
        that stays put for five years and can then change every six months. This calculator calls that product a{' '}
        {EXAMPLE_ARM_PRODUCT}.
      </p>
      <p>
        {ARM_HAS_ADJUSTED_BY_YEAR_FIVE
          ? `In this example the ARM has already adjusted by year ${EXAMPLE_SHORT_STAY_YEARS}.`
          : `A sale at the end of year ${EXAMPLE_SHORT_STAY_YEARS} is still inside the fixed period. At that point the rate on every path below is still ${formatExampleRate(ARM_YEAR_5.expectedRate)}, and principal and interest is still ${formatCurrency(ARM_YEAR_5.expectedPayment)}.`}{' '}
        The first change is month {FIRST_CAP_MONTH}. After that, the rate can change every{' '}
        {EXAMPLE_ARM_ADJUSTMENT_FREQUENCY} months. On the expected index of {formatExampleRate(EXAMPLE_INDEX_RATE)} plus
        the {formatExampleRate(EXAMPLE_ARM_MARGIN)} margin, the fully indexed rate is{' '}
        {formatExampleRate(FULLY_INDEXED_RATE)}. The first cap allows a move of {EXAMPLE_ARM_INITIAL_CAP} points, up to{' '}
        {formatExampleRate(EXAMPLE_ARM_INITIAL_RATE + EXAMPLE_ARM_INITIAL_CAP)}, so the expected path reaches{' '}
        {formatExampleRate(ARM_ADJUSTED_RATE)} at the first change. Principal and interest goes from{' '}
        {formatCurrency(SEVEN_YEAR_ARM.initialPayment)} to {formatCurrency(ARM_ADJUSTED_PAYMENT)}. It stays there
        through year {EXAMPLE_STAY_YEARS} on this path because the index is held at{' '}
        {formatExampleRate(EXAMPLE_INDEX_RATE)}.
      </p>
      <p>
        The cap-driven path applies each cap in full. It is an upper bound from the caps, not a forecast. During this
        seven-year stay the steps are:
      </p>
      <ul>
        {CAP_STEPS_DURING_STAY.map((step) => (
          <li key={step.month}>
            Month {step.month}: {formatExampleRate(step.rate)} ({step.cap})
          </li>
        ))}
      </ul>
      <p>
        {ARM_HAS_ADJUSTED_BY_YEAR_SEVEN
          ? `By the end of year ${EXAMPLE_STAY_YEARS} that path has reached ${formatExampleRate(ARM_WORST_CASE_RATE)}, which is the starting rate plus the ${EXAMPLE_ARM_LIFETIME_CAP}-point lifetime cap, and the payment is ${formatCurrency(ARM_WORST_CASE_PAYMENT)}.`
          : `The lifetime cap is not reached during this stay.`}{' '}
        The <a href={guideSource('cfpbCaps')}>CFPB</a> says to ask for the highest payment the loan can reach. In this
        example that payment shows up during year {EXAMPLE_STAY_YEARS}, inside the stay.
      </p>
      <p>
        The calculator also holds the index {Math.abs(RISING_INDEX - EXAMPLE_INDEX_RATE)} points above and{' '}
        {Math.abs(EXAMPLE_INDEX_RATE - FALLING_INDEX)} points below the expected index. On the higher index ({formatExampleRate(RISING_INDEX)}), the year-{ARM_YEAR_6.year} and year-{ARM_YEAR_7.year} rate is{' '}
        {formatExampleRate(ARM_YEAR_7.risingRate)} and the payment is {formatCurrency(ARM_YEAR_7.risingPayment)}. On the
        lower index ({formatExampleRate(FALLING_INDEX)}), the year-{ARM_YEAR_7.year} payment is{' '}
        {formatCurrency(ARM_YEAR_7.fallingPayment)}. Caps limit decreases as well as increases. None of these paths is a
        forecast.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>End of year</th>
              <th>Expected rate</th>
              <th>Expected principal and interest</th>
              <th>Cap-path rate</th>
              <th>Cap-path principal and interest</th>
              <th>Cap-path housing share</th>
              <th>Cap-path planning lines</th>
            </tr>
          </thead>
          <tbody>
            {ARM_YEAR_ROWS.map((row) => (
              <tr key={row.year}>
                <td>Year {row.year}</td>
                <td>{formatExampleRate(row.expectedRate)}</td>
                <td>{formatCurrency(row.expectedPayment)}</td>
                <td>{formatExampleRate(row.capRate)}</td>
                <td>{formatCurrency(row.capPayment)}</td>
                <td>{formatShare(row.capBudget.frontEnd)}</td>
                <td>{lineLabel(row.capBudget)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        The calculator also runs {ARM_MODEL_SAMPLE_COUNT} seeded index paths. The assumptions are on the{' '}
        <Link href="/methodology">methodology page</Link>. Over this {EXAMPLE_STAY_YEARS}-year example, total principal
        and interest paid on those paths runs from {formatCurrency(ARM_P10_TOTAL_PAID)} to{' '}
        {formatCurrency(ARM_P90_TOTAL_PAID)}. The par loan&apos;s total principal and interest paid over the same stay
        is {formatCurrency(SEVEN_YEAR_PAR.totalPaidDuringHold)}. In this run of the model, the ARM total is below that
        par total on{' '}
        {ARM_SHARE_OF_PATHS_BELOW_PAR === 100
          ? `every one of the ${ARM_MODEL_SAMPLE_COUNT} paths`
          : `${ARM_SHARE_OF_PATHS_BELOW_PAR}% of the ${ARM_MODEL_SAMPLE_COUNT} paths`}
        . That is a result of this model and these inputs. It is not a forecast, and a lower total does not make the
        ARM the option to use if the payment after the caps misses the budget. The generic ARM and fixed comparison is
        on the <Link href="/compare/arm-vs-fixed">comparison page</Link>.
      </p>

      <h2>Check each payment against income and monthly debts</h2>
      <p>
        The cost table is not enough. The <a href={guideSource('cfpbDti')}>CFPB defines debt-to-income</a> as monthly
        debt payments divided by gross monthly income. The <a href={guideSource('cfpbToolkit')}>CFPB home loan toolkit</a>{' '}
        describes a rule of thumb that the monthly housing payment stay at or below {HOUSING_SHARE_LINE}% of gross
        income. <a href={guideSource('fannieDti')}>Fannie Mae</a> sets a {TOTAL_DEBT_SHARE_LINE}% maximum total
        debt-to-income ratio for manually underwritten loans. That maximum can go up to {FANNIE_MANUAL_HIGHER_BAND}%
        when the credit score and reserve requirements in the Eligibility Matrix are met, and Desktop Underwriter
        allows up to {FANNIE_DU_MAXIMUM}%. The loan-timeline calculator uses a wider comfortable band: front-end at or
        below {HOUSING_SHARE_LINE}%, and back-end up to {CALCULATOR_COMFORTABLE_BACK_END}%, with{' '}
        {CALCULATOR_COMFORTABLE_BACK_END}% to {CALCULATOR_STRETCH_BACK_END}% labeled a stretch. This page uses the{' '}
        {HOUSING_SHARE_LINE}% and {TOTAL_DEBT_SHARE_LINE}% planning lines. A share under a wider figure is not the same
        as a payment this household can carry. How those lines work in more detail is in the{' '}
        <Link href="/guides/what-debt-to-income-ratio-should-i-have-before-buying-a-house">
          debt-to-income guide
        </Link>
        .
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Option in this example</th>
              <th>Principal and interest</th>
              <th>Housing payment</th>
              <th>Housing share</th>
              <th>Share with other debts</th>
              <th>Planning lines</th>
            </tr>
          </thead>
          <tbody>
            {SEVEN_YEAR_OPTIONS.map((row) => (
              <tr key={row.id}>
                <td>{row.option}</td>
                <td>{formatCurrency(row.initialPayment)}</td>
                <td>{formatCurrency(row.housingPayment)}</td>
                <td>{formatShare(row.frontEndDti)}</td>
                <td>{formatShare(row.backEndDti)}</td>
                <td>{lineLabel(row)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        Housing here is principal and interest plus {formatCurrency(EXAMPLE_MONTHLY_TAX)} of tax and{' '}
        {formatCurrency(EXAMPLE_MONTHLY_INSURANCE)} of insurance. The 15-year housing payment is{' '}
        {formatCurrency(SEVEN_YEAR_FIFTEEN.housingPayment)}, {formatShare(SEVEN_YEAR_FIFTEEN.frontEndDti)} of income and{' '}
        {formatShare(SEVEN_YEAR_FIFTEEN.backEndDti)} with the other debts. Both shares are over the planning lines. The
        calculator&apos;s own band for that row is {SEVEN_YEAR_FIFTEEN.affordabilityBand}, because the housing share is
        over {HOUSING_SHARE_LINE}%. The back-end share is under the calculator&apos;s {CALCULATOR_COMFORTABLE_BACK_END}%
        line and still over this page&apos;s {TOTAL_DEBT_SHARE_LINE}% line. This page does not treat the 15-year as the
        option to use, even though its net cost over the stay is the lowest.
      </p>
      <p>
        The par 30-year housing payment is {formatCurrency(SEVEN_YEAR_PAR.housingPayment)},{' '}
        {formatShare(SEVEN_YEAR_PAR.frontEndDti)} of income and {formatShare(SEVEN_YEAR_PAR.backEndDti)} with the other
        debts. Both shares are inside the planning lines, and the principal-and-interest payment does not change. The
        points payment is lower, {formatCurrency(SEVEN_YEAR_POINTS.housingPayment)},{' '}
        {formatShare(SEVEN_YEAR_POINTS.frontEndDti)} and {formatShare(SEVEN_YEAR_POINTS.backEndDti)}, also inside both
        lines.
      </p>
      <p>
        The ARM row in that budget table uses the starting payment of {formatCurrency(SEVEN_YEAR_ARM.initialPayment)},
        a housing payment of {formatCurrency(SEVEN_YEAR_ARM.housingPayment)},{' '}
        {formatShare(SEVEN_YEAR_ARM.frontEndDti)} and {formatShare(SEVEN_YEAR_ARM.backEndDti)}. The calculator&apos;s
        share uses that starting payment. This page also checks the later payments. On the expected path, principal and
        interest of {formatCurrency(ARM_ADJUSTED_PAYMENT)} becomes a housing payment of{' '}
        {formatCurrency(EXPECTED_ADJUSTED_BUDGET.housing)}, {formatShare(EXPECTED_ADJUSTED_BUDGET.frontEnd)} of income
        and {formatShare(EXPECTED_ADJUSTED_BUDGET.backEnd)} with the other debts.
        {EXPECTED_ADJUSTED_BUDGET.fitsBudget
          ? ' That later payment is still inside both lines.'
          : ' That later payment is over a planning line, so this page does not treat the expected path as a payment to use.'}{' '}
        On the cap path, the year-{ARM_YEAR_6.year} payment of {formatCurrency(ARM_YEAR_6.capPayment)} becomes housing
        of {formatCurrency(ARM_YEAR_6.capBudget.housing)}, {formatShare(ARM_YEAR_6.capBudget.frontEnd)} and{' '}
        {formatShare(ARM_YEAR_6.capBudget.backEnd)}, {lineLabel(ARM_YEAR_6.capBudget).toLowerCase()}. The year{' '}
        {ARM_YEAR_7.year} cap payment of {formatCurrency(WORST_CASE_BUDGET.principalAndInterest)} becomes housing of{' '}
        {formatCurrency(WORST_CASE_BUDGET.housing)}, {formatShare(WORST_CASE_BUDGET.frontEnd)} and{' '}
        {formatShare(WORST_CASE_BUDGET.backEnd)}, {lineLabel(WORST_CASE_BUDGET).toLowerCase()}. If this household cannot
        carry the payment the caps allow, this page does not treat the ARM as the option to use, even though the
        starting payment fits and the expected net cost is {formatCurrency(SEVEN_YEAR_ARM.netCost)}, lower than either
        30-year option.
      </p>
      {EXTRA_PRINCIPAL_BUDGET && EXTRA_PRINCIPAL_MONTHLY != null && EXTRA_PRINCIPAL_PI != null ? (
        <p>
          Because the 15-year has the lowest net cost and is outside the calculator&apos;s comfortable band, the
          calculator also shows about {formatCurrency(EXTRA_PRINCIPAL_MONTHLY)} of extra principal on the 30-year, for
          a principal-and-interest payment of {formatCurrency(EXTRA_PRINCIPAL_PI)}. With tax and insurance that is{' '}
          {formatCurrency(EXTRA_PRINCIPAL_BUDGET.housing)}, {formatShare(EXTRA_PRINCIPAL_BUDGET.frontEnd)} of income and{' '}
          {formatShare(EXTRA_PRINCIPAL_BUDGET.backEnd)} with the other debts, {lineLabel(EXTRA_PRINCIPAL_BUDGET).toLowerCase()}.
          That payment is higher than the 15-year payment, which already misses the lines.
          {EXTRA_PRINCIPAL_BUDGET.fitsBudget
            ? ' This page still does not treat a higher payment as useful unless it fits.'
            : ' This page does not treat that extra payment as the option to use.'}{' '}
          Extra principal, when the higher amount does fit, is covered in the{' '}
          <Link href="/guides/pay-extra-mortgage-or-invest">extra-payment guide</Link>.
        </p>
      ) : null}

      <Alert severity="warning" sx={{ my: 3, borderRadius: '4px' }}>
        Planning lines are for readiness. They are not a promise that a payment will fit your budget, and they are not
        a decision on a loan. Change the loan amount, the rates on your written estimate, taxes, insurance, income,
        debts, and how long you might actually stay before you rely on this example.
      </Alert>

      <h2>What changes if the sale is in year {EXAMPLE_SHORT_STAY_YEARS} instead of year {EXAMPLE_STAY_YEARS}</h2>
      <p>
        The same household, with the stay set to {EXAMPLE_SHORT_STAY_YEARS} years, is in{' '}
        <Link href={EXAMPLE_FIVE_YEAR_HREF}>this link</Link>. Fixed payments do not change. The ARM payment does not
        change during that shorter stay
        {ARM_HAS_ADJUSTED_BY_YEAR_FIVE
          ? ', because the first adjustment is already inside those five years.'
          : `, because month ${FIRST_CAP_MONTH} is still ahead.`}{' '}
        Balances are higher, and net cost is lower, because fewer payments have been made.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Option in this example</th>
              <th>Balance after {EXAMPLE_SHORT_STAY_YEARS} years</th>
              <th>Net cost over {EXAMPLE_SHORT_STAY_YEARS} years</th>
              <th>Planning lines on the payment during the stay</th>
            </tr>
          </thead>
          <tbody>
            {FIVE_YEAR_OPTIONS.map((row) => (
              <tr key={row.id}>
                <td>{row.option}</td>
                <td>{formatCurrency(row.remainingBalance)}</td>
                <td>{formatCurrency(row.netCost)}</td>
                <td>{lineLabel(row)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        Over five years the {EXAMPLE_ARM_PRODUCT} net cost is {formatCurrency(FIVE_YEAR_ARM.netCost)}, the lowest of
        the four, and the payment during that stay is {lineLabel(FIVE_YEAR_ARM).toLowerCase()}. The 15-year net cost is{' '}
        {formatCurrency(FIVE_YEAR_FIFTEEN.netCost)}, which is not the lowest, and the payment is still{' '}
        {lineLabel(FIVE_YEAR_FIFTEEN).toLowerCase()}. Points are {formatCurrency(FIVE_YEAR_POINTS.netCost)} against the
        par loan&apos;s {formatCurrency(FIVE_YEAR_PAR.netCost)}. Moving the sale from year {EXAMPLE_SHORT_STAY_YEARS} to
        year {EXAMPLE_STAY_YEARS} is what lets the 15-year become the lowest net cost, and it is also what lets the caps
        change the ARM payment. A plan to sell before the first change does not remove the caps if the sale slips.
      </p>

      <h2>Comparisons this page does not repeat</h2>
      <p>
        This page does not rank a 15-year term against a 30-year term over the full loan, and it does not repeat the
        ARM and fixed feature table. Those pages are already here. A higher payment belongs in the plan only when it
        still fits the same income and the same monthly debts.
      </p>
      <ul>
        <li>
          <Link href="/compare/15-vs-30-year">15-year and 30-year terms</Link>
        </li>
        <li>
          <Link href="/compare/arm-vs-fixed">ARM and fixed-rate loans</Link>
        </li>
        <li>
          <Link href="/calculators/loan-timeline">Which Loan Fits My Timeline?</Link>, without this household filled in
        </li>
        <li>
          <Link href="/guides/what-debt-to-income-ratio-should-i-have-before-buying-a-house">
            What debt-to-income ratio to use before buying
          </Link>
        </li>
        <li>
          <Link href="/guides/why-is-most-of-my-mortgage-payment-going-to-interest">
            Why early payments are mostly interest
          </Link>
        </li>
      </ul>

      <h2>How to run your numbers</h2>
      <ol>
        <li>
          Open the <Link href={EXAMPLE_TIMELINE_HREF}>labeled {EXAMPLE_STAY_YEARS}-year example</Link>, or the{' '}
          <Link href={EXAMPLE_FIVE_YEAR_HREF}>same household at {EXAMPLE_SHORT_STAY_YEARS} years</Link>.
        </li>
        <li>
          Replace {formatExampleRate(EXAMPLE_PAR_RATE)}, {formatExampleRate(EXAMPLE_FIFTEEN_YEAR_RATE)},{' '}
          {formatExampleRate(EXAMPLE_POINTS_RATE)}, and {formatExampleRate(EXAMPLE_ARM_INITIAL_RATE)} with the rates on
          the written estimate you were given. The PMMS figures are for the {EXAMPLE_RATE_AS_OF_LABEL}. The ARM figure
          is not from that survey. None of them is a rate you will be offered.
        </li>
        <li>
          Set the years in the home to the shorter end of the window and the longer end. In this example that is{' '}
          {EXAMPLE_SHORT_STAY_YEARS} and {EXAMPLE_STAY_YEARS}. Read the net cost, the upfront points, and the balance
          left at each one.
        </li>
        <li>
          Keep the income and the other debts, then replace them with yours. If a housing payment is over the line you
          can live with, that option is not the one to use, even when its net cost over the stay is lower.
        </li>
        <li>
          For an ARM, read the payment after the fixed period, including the payment the caps allow, not only the
          starting payment. The <a href={guideSource('cfpbCharm')}>CFPB handbook</a> says to consider the maximum.
        </li>
      </ol>

      <h2>Sources</h2>
      <ul>
        {TIMELINE_GUIDE_SOURCES.map((source) => (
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
        Last reviewed {TIMELINE_GUIDE_REVIEWED_LABEL}. Educational estimates only. Dett.io is not a lender or broker.
      </Typography>

      <Box sx={{ mt: 4 }}>
        <ClozableBlurb placement="guide" calculatorSlug={SLUG} align="left" />
      </Box>
    </>
  );
}
