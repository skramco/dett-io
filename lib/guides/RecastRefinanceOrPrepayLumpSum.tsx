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
  EXAMPLE_ANNUAL_INCOME,
  EXAMPLE_CAR_PAYMENT,
  EXAMPLE_CLOSING_COSTS,
  EXAMPLE_CURRENT_BALANCE,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_ESSENTIAL_MONTHLY,
  EXAMPLE_FULL_HREF,
  EXAMPLE_HOME_VALUE,
  EXAMPLE_INSURANCE_ANNUAL,
  EXAMPLE_LIQUID_SAVINGS,
  EXAMPLE_LUMP_SUM,
  EXAMPLE_MONTHLY_HOUSING_EXTRAS,
  EXAMPLE_MONTHLY_INCOME,
  EXAMPLE_MONTHLY_INSURANCE,
  EXAMPLE_MONTHLY_TAX,
  EXAMPLE_NEW_RATE,
  EXAMPLE_NEW_TERM,
  EXAMPLE_OTHER_DEBTS,
  EXAMPLE_OTHER_MINIMUMS,
  EXAMPLE_PROPERTY_TAX_ANNUAL,
  EXAMPLE_RECAST_FEE,
  EXAMPLE_RECAST_SAFE_HREF,
  EXAMPLE_RECAST_SAFE_LUMP,
  EXAMPLE_REFI_SAFE_HREF,
  EXAMPLE_REFI_SAFE_LUMP,
  EXAMPLE_RESERVE_MONTHS,
  EXAMPLE_RESERVE_TARGET,
  EXAMPLE_SAVINGS_RATE,
  EXAMPLE_TAX_RATE,
  EXAMPLE_YEARS_REMAINING,
  FULL_SCENARIO,
  HOUSING_SHARE_LINE,
  RECAST_GUIDE_REVIEWED_LABEL,
  RECAST_GUIDE_SLUG,
  RECAST_GUIDE_SOURCES,
  RECAST_SAFE_SCENARIO,
  REFI_RULE_OF_THUMB_MONTHS,
  REFI_SAFE_SCENARIO,
  TOTAL_DEBT_SHARE_LINE,
  formatBreakEvenMonths,
  formatExampleRate,
  formatShare,
  guideSource,
  type PathRow,
} from '@/lib/guides/recastLumpSumGuideExample';

const SLUG = RECAST_GUIDE_SLUG;
const faqs = guideFaqs[SLUG] ?? [];
const full = FULL_SCENARIO;
const recastSafe = RECAST_SAFE_SCENARIO;
const refiSafe = REFI_SAFE_SCENARIO;

function lineLabel(row: Pick<PathRow, 'fitsHousingLine' | 'fitsTotalDebtLine'>): string {
  if (row.fitsHousingLine && row.fitsTotalDebtLine) return 'Inside both lines';
  if (!row.fitsHousingLine && !row.fitsTotalDebtLine) return 'Over both lines';
  if (!row.fitsHousingLine) return 'Over the housing line';
  return 'Over the total-debt line';
}

function changeLabel(row: PathRow): string {
  if (row.paymentChange === 0) return 'No change';
  if (row.paymentChange > 0) return `${formatCurrency(row.paymentChange)} lower`;
  return `${formatCurrency(Math.abs(row.paymentChange))} higher`;
}

function reserveLabel(row: PathRow): string {
  if (row.cashLeft < 0) return `Short by ${formatCurrency(Math.abs(row.cashLeft))}`;
  if (row.keepsReserve) return 'Reserve line met';
  return 'Under the reserve line';
}

export function RecastRefinanceOrPrepayLumpSum() {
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
          A path that misses the payment lines or the reserve line is not the option to use, even when its net cost is
          lower
        </Typography>
        <Typography variant="body1" color="text.secondary">
          In this labeled example, prepay has the lowest calculator net cost over {full.horizonYears} years,{' '}
          {formatCurrency(full.prepay.netCost)}, and the payment stays over both planning lines, so this page does not
          treat prepay as the option to use. The full {formatCurrency(EXAMPLE_LUMP_SUM)} recast and the full refinance
          bring the payment inside the lines, and each one leaves the cash reserve under this household&apos;s{' '}
          {formatCurrency(EXAMPLE_RESERVE_TARGET)} line, so this page does not treat the full lump sum as the option to
          use. A recast of {formatCurrency(EXAMPLE_RECAST_SAFE_LUMP)} and a refinance of{' '}
          {formatCurrency(EXAMPLE_REFI_SAFE_LUMP)} each meet the payment lines and leave the reserve. This page does not
          treat the lower net cost as the only path that fits. Every figure is an illustration.
        </Typography>
      </Paper>

      <p>
        <a href={guideSource('fannieCurtailment')}>Fannie Mae Servicing Guide C-1.2-01</a> says the servicer must apply
        a principal curtailment the borrower identifies on a current loan. When the borrower asks to re-amortize after
        a substantial curtailment, that topic lists the servicer&apos;s steps, including Form 181.{' '}
        <a href={guideSource('fannieRecastJobAid')}>Fannie Mae&apos;s recast job aid</a> says the servicer may agree to
        reduce the principal and interest payment only, using the current unpaid balance, the current interest rate,
        and the remaining term. <a href={guideSource('freddieRecastCode')}>Freddie Mac</a> names guide section{' '}
        <a href={guideSource('freddieRecast')}>8103.7</a> for reporting exception code 91, a P&amp;I recast, when that
        payment changes. Those pages do not set a dollar fee or a dollar minimum lump sum. Servicers set both.
      </p>
      <p>
        The <a href={guideSource('cfpbToolkit')}>CFPB home loan toolkit</a> says prepayment is your choice, that you do
        not have to sign up for a program or pay a fee to do it, and that you should check whether the note has a
        prepayment penalty. The same toolkit says a common rule of thumb is to refinance only if the payment drop
        covers the refinance costs in about two years ({REFI_RULE_OF_THUMB_MONTHS} months). The{' '}
        <a href={guideSource('cfpbRefinance')}>CFPB refinance handout</a> says a move in the next few years can leave
        those costs unrecovered, and that a new term can mean a lower payment with a higher total cost.
      </p>
      <p>
        This guide walks one labeled household through Dett&apos;s{' '}
        <Link href={EXAMPLE_FULL_HREF}>Recast vs Refinance calculator</Link>. It does not repeat the feature table on
        the <Link href="/compare/recast-vs-refinance">recast and refinance comparison</Link>, the break-even walkthrough
        in the <Link href="/guides/should-i-refinance">refinance guide</Link>, or the monthly extra-payment comparison
        in the <Link href="/guides/pay-extra-mortgage-or-invest">extra-payment guide</Link>. It does not promise a rate,
        a payment, or a loan.
      </p>

      <h2>Labeled example: a {formatCurrency(EXAMPLE_LUMP_SUM)} lump sum on a {formatCurrency(EXAMPLE_CURRENT_BALANCE)} balance</h2>
      <p>
        Open <Link href={EXAMPLE_FULL_HREF}>this labeled example</Link>. The link sets every field the calculator reads
        from the address bar, including the refinance rate, so a live market-rate update does not replace it. Income,
        other debts, taxes, insurance, and the reserve are not calculator fields. They are how this page checks the
        payment and the cash left.
      </p>
      <ul>
        <li>
          Example balance: {formatCurrency(EXAMPLE_CURRENT_BALANCE)}. Example note rate:{' '}
          {formatExampleRate(EXAMPLE_CURRENT_RATE)}. Example years remaining: {EXAMPLE_YEARS_REMAINING}. The current
          principal and interest payment is {formatCurrency(full.currentPayment)}.
        </li>
        <li>
          Example lump sum: {formatCurrency(EXAMPLE_LUMP_SUM)}. Example recast fee: {formatCurrency(EXAMPLE_RECAST_FEE)}.
          Both are the calculator&apos;s starting values. They are not a fee or a minimum a servicing guide publishes.
        </li>
        <li>
          Example refinance: {formatExampleRate(EXAMPLE_NEW_RATE)} for {EXAMPLE_NEW_TERM} years, with{' '}
          {formatCurrency(EXAMPLE_CLOSING_COSTS)} of closing costs. Example yield on freed-up cash and on cash kept in
          savings: {formatExampleRate(EXAMPLE_SAVINGS_RATE)}. The note rate, the refinance rate, and the yield are
          illustrations. They are the calculator&apos;s starting values. They are not a Freddie Mac PMMS quote and not a
          rate or a yield you will be offered.
        </li>
        <li>
          Example home value, used only for the tax line: {formatCurrency(EXAMPLE_HOME_VALUE)}. Example property tax:{' '}
          {EXAMPLE_TAX_RATE}% of that value ({formatCurrency(EXAMPLE_PROPERTY_TAX_ANNUAL)} a year,{' '}
          {formatCurrency(EXAMPLE_MONTHLY_TAX)} a month). Example insurance: {formatCurrency(EXAMPLE_INSURANCE_ANNUAL)} a
          year ({formatCurrency(EXAMPLE_MONTHLY_INSURANCE)} a month). Together that is{' '}
          {formatCurrency(EXAMPLE_MONTHLY_HOUSING_EXTRAS)} on top of principal and interest. The balance is 80% of this
          example value, so the example has no PMI line.
        </li>
        <li>
          Example income: {formatCurrency(EXAMPLE_ANNUAL_INCOME)} a year ({formatCurrency(EXAMPLE_MONTHLY_INCOME)} a
          month, before taxes). Example other debts: a {formatCurrency(EXAMPLE_CAR_PAYMENT)} car payment and{' '}
          {formatCurrency(EXAMPLE_OTHER_MINIMUMS)} of other monthly minimums, {formatCurrency(EXAMPLE_OTHER_DEBTS)}{' '}
          combined.
        </li>
        <li>
          Example liquid savings: {formatCurrency(EXAMPLE_LIQUID_SAVINGS)}, of which {formatCurrency(EXAMPLE_LUMP_SUM)}{' '}
          is the lump sum. Example essential costs: {formatCurrency(EXAMPLE_ESSENTIAL_MONTHLY)} a month. This household
          holds {EXAMPLE_RESERVE_MONTHS} months of that, {formatCurrency(EXAMPLE_RESERVE_TARGET)}. The{' '}
          <a href={guideSource('cfpbEmergency')}>CFPB</a> says the amount in an emergency fund depends on your situation
          and that the cash should stay somewhere you can reach. Three months is this household&apos;s line, not a CFPB
          quota.
        </li>
      </ul>

      <h2>What the four paths cost over {full.horizonYears} years</h2>
      <p>
        The calculator compares three ways to apply the lump sum over the remaining {full.horizonYears} years. Net cost
        is upfront cash, plus the mortgage payments made, plus any balance still owed at year {full.horizonYears}, minus
        investment earnings on the cash a lower payment frees up. The freed-up cash is invested monthly at the
        illustration yield. The lump sum you pay in is part of the upfront cash. Lower net cost is the
        calculator&apos;s ranking. It is not a decision when the payment misses the lines or the reserve comes up short.
      </p>
      <p>
        Keeping the lump sum is not a calculator row. This page runs the same horizon and the same yield, counts
        upfront cash as zero, and subtracts only the earnings on the {formatCurrency(EXAMPLE_LUMP_SUM)}. The principal
        stays yours, so it is not entered as a cost. That is the same treatment the calculator gives the earnings on
        freed-up payments. On these illustrations the {formatCurrency(EXAMPLE_LUMP_SUM)} grows to{' '}
        {formatCurrency(full.keep.lumpEndingValue ?? 0)}, which is {formatCurrency(full.keep.lumpEarnings ?? 0)} of
        earnings.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Path in this example</th>
              <th>Monthly principal and interest</th>
              <th>Change from today</th>
              <th>Interest over {full.horizonYears} years</th>
              <th>Still owed at year {full.horizonYears}</th>
              <th>Upfront cash</th>
              <th>Net cost</th>
            </tr>
          </thead>
          <tbody>
            {full.rows.map((row) => (
              <tr key={row.id}>
                <td>{row.option}</td>
                <td>{formatCurrency(row.payment)}</td>
                <td>{changeLabel(row)}</td>
                <td>{formatCurrency(row.interest)}</td>
                <td>{formatCurrency(row.remainingBalance)}</td>
                <td>{formatCurrency(row.upfront)}</td>
                <td>{formatCurrency(row.netCost)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        Prepay keeps the {formatCurrency(full.prepay.payment)} payment, cuts interest to{' '}
        {formatCurrency(full.prepay.interest)},         and pays the loan off {full.prepay.monthsSaved} months early ({formatNumberYears(full.prepay.monthsSaved)}).
        The calculator card rounds that to {full.prepay.calculatorYearsSaved} years. There is no fee unless the note charges a prepayment penalty. Recast lowers the payment to{' '}
        {formatCurrency(full.recast.payment)} and still pays the loan off on the original {full.horizonYears}-year
        schedule. The {formatCurrency(EXAMPLE_RECAST_FEE)} fee, divided by the unrounded payment drop, is a payment-only
        break-even of {formatBreakEvenMonths(full.recastFeeBreakEvenMonths)}. Refinance lowers the payment to{' '}
        {formatCurrency(full.refinance.payment)}. The payment-only break-even on the{' '}
        {formatCurrency(EXAMPLE_CLOSING_COSTS)} closing costs is {formatBreakEvenMonths(full.refiBreakEvenMonths)},
        inside the toolkit&apos;s {REFI_RULE_OF_THUMB_MONTHS}-month rule of thumb. Against the recast payment, the extra
        closing costs take {formatBreakEvenMonths(full.refiVersusRecastBreakEvenMonths)} of the extra payment drop to
        cover. At year {full.horizonYears} the refinance still owes {formatCurrency(full.refinance.remainingBalance)},
        because the new term is {EXAMPLE_NEW_TERM} years. That balance is inside the net cost. The payment-only
        break-even does not include it.
      </p>

      <h2>Payment lines and the cash left</h2>
      <p>
        The <a href={guideSource('cfpbToolkit')}>CFPB toolkit</a> describes a mortgage lending rule of thumb: the total
        monthly home payment stays at or below {HOUSING_SHARE_LINE}% of gross monthly income. A lender may go higher or
        lower once the rest of the file is in view. This page uses {HOUSING_SHARE_LINE}% as the housing planning line.
        Housing here is principal and interest plus the {formatCurrency(EXAMPLE_MONTHLY_HOUSING_EXTRAS)} of tax and
        insurance.
      </p>
      <p>
        <a href={guideSource('fannieDti')}>Fannie Mae Selling Guide B3-6-02</a> sets a {TOTAL_DEBT_SHARE_LINE}% maximum
        total debt-to-income ratio for manually underwritten loans before the higher band. The{' '}
        <a href={guideSource('cfpbDti')}>CFPB</a> says different products use different limits. This page uses{' '}
        {TOTAL_DEBT_SHARE_LINE}% as the total-debt planning line. A share under a published figure is a readiness check,
        not a decision on a loan.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Path in this example</th>
              <th>Housing payment</th>
              <th>Share of income</th>
              <th>Share with other debts</th>
              <th>Cash left</th>
              <th>Planning lines</th>
            </tr>
          </thead>
          <tbody>
            {full.rows.map((row) => (
              <tr key={row.id}>
                <td>{row.option}</td>
                <td>{formatCurrency(row.housingPayment)}</td>
                <td>{formatShare(row.frontEndDti)}</td>
                <td>{formatShare(row.backEndDti)}</td>
                <td>{formatCurrency(row.cashLeft)}</td>
                <td>
                  {lineLabel(row)}. {reserveLabel(row)}.
                </td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        Prepay and keeping the cash both leave the housing payment at {formatShare(full.prepay.frontEndDti)} and the
        total at {formatShare(full.prepay.backEndDti)}, over both lines. Recast is {formatShare(full.recast.frontEndDti)}{' '}
        and {formatShare(full.recast.backEndDti)}. Refinance is {formatShare(full.refinance.frontEndDti)} and{' '}
        {formatShare(full.refinance.backEndDti)}. Those two payments are inside both lines. The cash left is not. After
        the full lump sum, the recast leaves {formatCurrency(full.recast.cashLeft)} and the refinance is short by{' '}
        {formatCurrency(Math.abs(full.refinance.cashLeft))}, because the closing costs are larger than the cash that was
        not part of the lump sum. Both are under the {formatCurrency(EXAMPLE_RESERVE_TARGET)} reserve. This page does
        not treat prepay as the option to use, and it does not treat the full lump sum as the option to use.
      </p>

      <Alert severity="warning" sx={{ my: 3, borderRadius: '4px' }}>
        Planning lines are for readiness. They are not a promise that a payment will fit your budget, and they are not
        a decision on a loan. The reserve line is this household&apos;s own cushion. Replace the balance, the rates, the
        fee, the closing costs, the income, the debts, and the cash you can actually set aside.
      </Alert>

      <h2>The same household, with a lump sum that leaves the reserve</h2>
      <p>
        The largest recast that still leaves {formatCurrency(EXAMPLE_RESERVE_TARGET)} after the{' '}
        {formatCurrency(EXAMPLE_RECAST_FEE)} fee is {formatCurrency(EXAMPLE_RECAST_SAFE_LUMP)}. That example is in{' '}
        <Link href={EXAMPLE_RECAST_SAFE_HREF}>this link</Link>. The largest refinance that still leaves the reserve
        after {formatCurrency(EXAMPLE_CLOSING_COSTS)} of closing costs is {formatCurrency(EXAMPLE_REFI_SAFE_LUMP)}. That
        example is in <Link href={EXAMPLE_REFI_SAFE_HREF}>this link</Link>. Sending the recast-sized lump sum into a
        refinance as well would also pay the closing costs and leave {formatCurrency(recastSafe.refinance.cashLeft)},
        under the reserve line.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Reserve check</th>
              <th>Lump sum applied</th>
              <th>Monthly principal and interest</th>
              <th>Cash left</th>
              <th>Net cost</th>
              <th>Payment lines and reserve</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Recast that leaves the reserve</td>
              <td>{formatCurrency(recastSafe.lumpSumAmount)}</td>
              <td>{formatCurrency(recastSafe.recast.payment)}</td>
              <td>{formatCurrency(recastSafe.recast.cashLeft)}</td>
              <td>{formatCurrency(recastSafe.recast.netCost)}</td>
              <td>
                {lineLabel(recastSafe.recast)}. {reserveLabel(recastSafe.recast)}.
              </td>
            </tr>
            <tr>
              <td>Refinance with that same lump sum</td>
              <td>{formatCurrency(recastSafe.lumpSumAmount)}</td>
              <td>{formatCurrency(recastSafe.refinance.payment)}</td>
              <td>{formatCurrency(recastSafe.refinance.cashLeft)}</td>
              <td>{formatCurrency(recastSafe.refinance.netCost)}</td>
              <td>
                {lineLabel(recastSafe.refinance)}. {reserveLabel(recastSafe.refinance)}.
              </td>
            </tr>
            <tr>
              <td>Refinance that leaves the reserve</td>
              <td>{formatCurrency(refiSafe.lumpSumAmount)}</td>
              <td>{formatCurrency(refiSafe.refinance.payment)}</td>
              <td>{formatCurrency(refiSafe.refinance.cashLeft)}</td>
              <td>{formatCurrency(refiSafe.refinance.netCost)}</td>
              <td>
                {lineLabel(refiSafe.refinance)}. {reserveLabel(refiSafe.refinance)}.
              </td>
            </tr>
          </tbody>
        </Box>
      </Box>
      <p>
        The reserve-safe recast payment is {formatShare(recastSafe.recast.frontEndDti)} of income and{' '}
        {formatShare(recastSafe.recast.backEndDti)} with the other debts. The fee break-even is{' '}
        {formatBreakEvenMonths(recastSafe.recastFeeBreakEvenMonths)}. The reserve-safe refinance payment is{' '}
        {formatShare(refiSafe.refinance.frontEndDti)} and {formatShare(refiSafe.refinance.backEndDti)}. Its payment-only
        break-even is {formatBreakEvenMonths(refiSafe.refiBreakEvenMonths)}, and {formatCurrency(refiSafe.refinance.remainingBalance)}{' '}
        is still owed at year {refiSafe.horizonYears}. Its net cost is {formatCurrency(refiSafe.refinance.netCost)},
        lower than the reserve-safe recast&apos;s {formatCurrency(recastSafe.recast.netCost)} on these illustrations.
        This page does not treat the lower net cost as the only path that fits. Both meet the payment lines and the
        reserve line. Prepay at either amount keeps the {formatCurrency(full.prepay.payment)} payment, so it stays over
        both lines. At {formatCurrency(EXAMPLE_RECAST_SAFE_LUMP)} it is paid off {recastSafe.prepay.monthsSaved} months
        early, and the net cost is {formatCurrency(recastSafe.prepay.netCost)}.
      </p>

      <h2>When each path fits</h2>
      <p>
        <strong>Recast</strong> fits when you want a lower required payment, you want to keep the note rate, and you
        want to avoid refinance closing costs. The loan still ends on the original date. In this example the full
        recast does the payment part and misses the reserve. The {formatCurrency(EXAMPLE_RECAST_SAFE_LUMP)} recast does
        both. It is a conventional-loan tool in the Fannie Mae and Freddie Mac sections above. Servicers generally do
        not offer it on FHA or VA loans. Ask your servicer for the fee, any minimum lump sum, and whether your loan can
        use one. This page does not treat an FHA or VA recast as available.
      </p>
      <p>
        <strong>Principal prepayment</strong> fits when you can keep paying the current amount, you want fewer years and
        less interest, and you do not need the required payment to drop. The CFPB says you can do that yourself, with no
        program fee, unless the note has a prepayment penalty. In this example prepay has the lowest calculator net
        cost and the lowest interest, and the payment misses both lines, so this page does not treat prepay as the
        option to use. A monthly extra payment, rather than one lump sum, is the subject of the{' '}
        <Link href="/guides/pay-extra-mortgage-or-invest">extra-payment guide</Link>.
      </p>
      <p>
        <strong>Refinance</strong> fits when the note rate is meaningfully above the rate on a written Loan Estimate and
        you expect to keep the loan past the time it takes the payment drop to cover the closing costs. In this example
        the illustration gap is half a percentage point, the full amount misses the reserve, and the term reset leaves
        a balance at year {full.horizonYears}. The reserve-safe amount meets the payment lines and the reserve line, and
        its payment-only break-even is inside the two-year rule of thumb. That rule ignores the balance still owed.
        Replacing the note is a different product from keeping it. The{' '}
        <Link href="/guides/should-i-refinance">refinance guide</Link> walks through closing costs without this lump sum.
      </p>
      <p>
        <strong>Keeping the cash, or splitting it,</strong> fits when putting the whole lump sum into the loan would
        leave the emergency reserve too thin, or when you need the cash to stay available. Home equity is not a
        substitute for cash you can reach. In this example, keeping all {formatCurrency(EXAMPLE_LUMP_SUM)} leaves the
        payment over both lines. Splitting it, and sizing the piece you apply so the fee or the closing costs still
        leave {formatCurrency(EXAMPLE_RESERVE_TARGET)}, is what brings a recast or a refinance inside both the payment
        lines and the reserve line. If the yield you assume drops below the note rate, the net cost ranking can change.
        The payment lines and the reserve line do not.
      </p>

      <h2>Comparisons this page does not repeat</h2>
      <ul>
        <li>
          <Link href="/compare/recast-vs-refinance">Recast and refinance, feature by feature</Link>
        </li>
        <li>
          <Link href="/guides/should-i-refinance">Whether a refinance covers its closing costs</Link>
        </li>
        <li>
          <Link href="/guides/pay-extra-mortgage-or-invest">Paying extra each month or investing that cash</Link>
        </li>
        <li>
          <Link href="/calculators/recast-vs-refi">Recast vs Refinance calculator</Link>, without this household filled
          in
        </li>
        <li>
          <Link href="/guides/what-debt-to-income-ratio-should-i-have-before-buying-a-house">
            What debt-to-income ratio to use before buying
          </Link>
        </li>
      </ul>

      <h2>How to run your numbers</h2>
      <ol>
        <li>
          Open the <Link href={EXAMPLE_FULL_HREF}>labeled {formatCurrency(EXAMPLE_LUMP_SUM)} example</Link>, the{' '}
          <Link href={EXAMPLE_RECAST_SAFE_HREF}>{formatCurrency(EXAMPLE_RECAST_SAFE_LUMP)} recast</Link>, or the{' '}
          <Link href={EXAMPLE_REFI_SAFE_HREF}>{formatCurrency(EXAMPLE_REFI_SAFE_LUMP)} refinance</Link>.
        </li>
        <li>
          Replace {formatExampleRate(EXAMPLE_CURRENT_RATE)} with your note rate, {formatExampleRate(EXAMPLE_NEW_RATE)}{' '}
          with the rate on a written Loan Estimate, and {formatExampleRate(EXAMPLE_SAVINGS_RATE)} with a yield you are
          willing to assume. None of the three is a rate you will be offered.
        </li>
        <li>
          Replace the {formatCurrency(EXAMPLE_RECAST_FEE)} fee and the {formatCurrency(EXAMPLE_CLOSING_COSTS)} closing
          costs with the figures your servicer or your Loan Estimate puts in writing.
        </li>
        <li>
          Read the payment, the interest, the upfront cash, the balance still owed at the end of the remaining term, and
          the net cost. Then check the payment against your income and your other monthly debts. If a payment is over
          the line you can live with, that path is not the one to use, even when its net cost is lower.
        </li>
        <li>
          Subtract the lump sum and the fee or closing costs from the cash you can reach. If what remains is under the
          reserve you need, reduce the lump sum or keep the cash. Do not use a lower net cost to spend the reserve.
        </li>
      </ol>

      <h2>Sources</h2>
      <ul>
        {RECAST_GUIDE_SOURCES.map((source) => (
          <li key={source.id}>
            <a href={source.href}>{source.label}</a>
          </li>
        ))}
        <li>
          <Link href={EXAMPLE_FULL_HREF}>Dett recast vs refinance calculator</Link> (this example) and{' '}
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
        Last reviewed {RECAST_GUIDE_REVIEWED_LABEL}. Educational estimates only. Dett.io is not a lender or broker.
      </Typography>

      <Box sx={{ mt: 4 }}>
        <ClozableBlurb placement="guide" calculatorSlug={SLUG} align="left" />
      </Box>
    </>
  );
}

function formatNumberYears(months: number): string {
  const years = months / 12;
  const text = years.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `${text} years`;
}
