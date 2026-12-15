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
  CALCULATOR_BLENDED_RATE,
  CALCULATOR_CASH_OUT_INTEREST,
  CALCULATOR_CURRENT_INTEREST,
  CALCULATOR_IMPLIED_CASH_COST,
  CALCULATOR_INTEREST_INCREASE,
  CALCULATOR_KEEP_PLUS_EQUITY_INTEREST,
  CALCULATOR_NEW_LTV,
  CASH_OUT_BUDGET,
  CASH_OUT_LOAN_AMOUNT,
  CASH_OUT_PAYMENT,
  CASH_OUT_TOTAL_PAID,
  CASH_OUT_VS_COMBINED,
  CASH_OUT_VS_CURRENT,
  COMBINED_PAYMENT,
  COMPARISON_ROWS,
  CURRENT_PAYMENT,
  CURRENT_TOTAL_PAID,
  DTI_CASH_OUT_HREF,
  DTI_EQUITY_HREF,
  DTI_TODAY_HREF,
  EQUITY_BUDGET,
  EQUITY_LOAN_PAYMENT,
  EQUITY_LOAN_TOTAL_PAID,
  EQUITY_VS_CARD_MINIMUMS,
  EXAMPLE_ALT_RATE,
  EXAMPLE_ALT_TERM_YEARS,
  EXAMPLE_ANNUAL_INCOME,
  EXAMPLE_CARD_BALANCE,
  EXAMPLE_CARD_MINIMUMS,
  EXAMPLE_CAR_PAYMENT,
  EXAMPLE_CASH_OUT,
  EXAMPLE_CASH_OUT_HREF,
  EXAMPLE_CLOSING_COSTS,
  EXAMPLE_CURRENT_BALANCE,
  EXAMPLE_CURRENT_RATE,
  EXAMPLE_HOME_VALUE,
  EXAMPLE_HORIZON_YEARS,
  EXAMPLE_INSURANCE_ANNUAL,
  EXAMPLE_MONTHLY_INCOME,
  EXAMPLE_MONTHLY_INSURANCE,
  EXAMPLE_MONTHLY_TAX,
  EXAMPLE_NEW_RATE,
  EXAMPLE_NEW_TERM,
  EXAMPLE_PROPERTY_TAX_ANNUAL,
  EXAMPLE_STRESS_RATE,
  EXAMPLE_STUDENT_LOAN,
  EXAMPLE_TAX_RATE,
  EXAMPLE_YEARS_REMAINING,
  HELOC_VS_CASH_OUT_GUIDE_REVIEWED_LABEL,
  HELOC_VS_CASH_OUT_GUIDE_SLUG,
  HELOC_VS_CASH_OUT_GUIDE_SOURCES,
  KEEP_PLUS_EQUITY_SAVINGS,
  KEEP_PLUS_EQUITY_TOTAL_PAID,
  STRESS_BUDGET,
  STRESS_PAYMENT,
  TODAY_BUDGET,
  TOTAL_DEBT_SHARE_LINE,
  formatExampleRate,
  formatLtv,
  formatShare,
  guideSource,
  type ComparisonRow,
} from '@/lib/guides/helocVsCashOutGuideExample';

const SLUG = HELOC_VS_CASH_OUT_GUIDE_SLUG;
const faqs = guideFaqs[SLUG] ?? [];

function balanceCell(row: ComparisonRow): string {
  if (row.id === 'equityLoan' && row.secondLoanPaidOff) {
    return `${formatCurrency(row.balanceAfter10Years)} on the mortgage. The home equity loan is paid off.`;
  }
  return `${formatCurrency(row.balanceAfter10Years)}, with ${row.yearsLeftAfter10} years left`;
}

function ltvCell(row: ComparisonRow): string {
  if (row.id === 'cashOut') {
    return `${formatLtv(row.ltv)} (calculator shows ${CALCULATOR_NEW_LTV}%)`;
  }
  return formatLtv(row.ltv);
}

export function HelocVsCashOutRefinance() {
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
          In this example, keeping the {formatExampleRate(EXAMPLE_CURRENT_RATE)} mortgage and adding a fixed home
          equity loan is the option whose payment fits the household budget
        </Typography>
        <Typography variant="body1" color="text.secondary">
          The cash-out refinance reprices the whole mortgage and leaves total monthly debts at{' '}
          {formatShare(CASH_OUT_BUDGET.share)} of income, above the {TOTAL_DEBT_SHARE_LINE}% planning line. The home
          equity loan leaves them at {formatShare(EQUITY_BUDGET.share)}, just under that line. A household with a
          different income, rate, or debt load can get a different result. Every rate on this page is an example.
        </Typography>
      </Paper>

      <p>
        The question is which way to take {formatCurrency(EXAMPLE_CARD_BALANCE)} out of card debt when the first
        mortgage is still at {formatExampleRate(EXAMPLE_CURRENT_RATE)}. A cash-out refinance replaces that mortgage
        with a larger one. A HELOC or a home equity loan leaves the first mortgage in place and adds a second lien.
        For this labeled household, the home equity loan&apos;s payment fits the {TOTAL_DEBT_SHARE_LINE}% planning
        line and the cash-out refinance&apos;s payment does not.
      </p>
      <p>
        <strong>Example household (illustrative, not a quote).</strong> Gross income is{' '}
        {formatCurrency(EXAMPLE_MONTHLY_INCOME)} a month ({formatCurrency(EXAMPLE_ANNUAL_INCOME)} a year). The home is
        worth {formatCurrency(EXAMPLE_HOME_VALUE)}. The mortgage balance is {formatCurrency(EXAMPLE_CURRENT_BALANCE)} at{' '}
        {formatExampleRate(EXAMPLE_CURRENT_RATE)} with {EXAMPLE_YEARS_REMAINING} years left, and principal and interest
        is {formatCurrency(CURRENT_PAYMENT)}. Property tax is {EXAMPLE_TAX_RATE}% of value,{' '}
        {formatCurrency(EXAMPLE_PROPERTY_TAX_ANNUAL)} a year ({formatCurrency(EXAMPLE_MONTHLY_TAX)} a month).
        Homeowners insurance is {formatCurrency(EXAMPLE_INSURANCE_ANNUAL)} a year (
        {formatCurrency(EXAMPLE_MONTHLY_INSURANCE)} a month). Other debts are a {formatCurrency(EXAMPLE_CAR_PAYMENT)}{' '}
        car payment, a {formatCurrency(EXAMPLE_STUDENT_LOAN)} student loan, and {formatCurrency(EXAMPLE_CARD_BALANCE)}{' '}
        of cards with {formatCurrency(EXAMPLE_CARD_MINIMUMS)} a month in minimums. The{' '}
        {formatExampleRate(EXAMPLE_CURRENT_RATE)} rate, the {formatExampleRate(EXAMPLE_NEW_RATE)} refinance rate, and
        the {formatExampleRate(EXAMPLE_ALT_RATE)} home equity loan rate are example rates chosen for this
        illustration. None is a current market rate or an offer.
      </p>

      <h2>How the two options differ</h2>
      <p>
        The <a href={guideSource('cfpbBooklet')}>CFPB HELOC booklet</a> compares three ways to borrow against a home.
        A cash-out refinance replaces the existing mortgage with a bigger mortgage and pays the difference in cash.
        A HELOC, and a second mortgage or home equity loan, borrow against equity and leave that first mortgage in
        place. That second loan is a second lien. The home secures all three.
      </p>
      <ul>
        <li>
          <strong>What changes.</strong> The cash-out refinance in this example is a new{' '}
          {formatExampleRate(EXAMPLE_NEW_RATE)} loan for {EXAMPLE_NEW_TERM} years on{' '}
          {formatCurrency(CASH_OUT_LOAN_AMOUNT)}, which is the {formatCurrency(EXAMPLE_CURRENT_BALANCE)} balance, the{' '}
          {formatCurrency(EXAMPLE_CASH_OUT)} cash, and {formatCurrency(EXAMPLE_CLOSING_COSTS)} of closing costs rolled
          in. The home equity loan is {formatCurrency(EXAMPLE_CASH_OUT)} at {formatExampleRate(EXAMPLE_ALT_RATE)},
          fixed, for {EXAMPLE_ALT_TERM_YEARS} years. The {formatExampleRate(EXAMPLE_CURRENT_RATE)} mortgage stays.
        </li>
        <li>
          <strong>Fixed or variable.</strong> The booklet lists a home equity loan as fixed and a HELOC as variable,
          typically. A cash-out refinance can be fixed or variable. This example uses a fixed refinance rate and a
          fixed home equity loan. A HELOC&apos;s rate can move. That difference is spelled out below, because the{' '}
          {formatCurrency(EQUITY_LOAN_PAYMENT)} figure is not a HELOC quote.
        </li>
        <li>
          <strong>Closing costs and payoff time.</strong> The booklet lists higher closing costs as a typical
          disadvantage of a cash-out refinance, and says it could take longer to pay off the mortgage and the rate
          could be higher than the current mortgage.{' '}
          <a href={guideSource('fannieRefi')}>Fannie Mae</a> says the cash is added to the new mortgage, which is
          likely to reduce equity, stretch the time to pay the loan off, and add interest. Rolling closing costs into
          the loan means paying them later, plus interest. A home equity loan, in the booklet&apos;s table, uses equal
          payments that pay off that second loan.
        </li>
      </ul>

      <h2>Worked example: {formatCurrency(EXAMPLE_CASH_OUT)} to pay off cards</h2>
      <p>
        Open <Link href={EXAMPLE_CASH_OUT_HREF}>this labeled cash-out example</Link>. The link sets every field the
        calculator reads, including the {formatExampleRate(EXAMPLE_NEW_RATE)} refinance rate, so a live market-rate
        default cannot replace it. The calculator&apos;s alternative-rate field is labeled &quot;HELOC or personal loan
        rate.&quot; The engine models that alternative as keeping the current mortgage and adding a separate{' '}
        {EXAMPLE_ALT_TERM_YEARS}-year loan for the cash amount. Dollar amounts in the table are rounded to the nearest
        dollar, which is how the calculator shows them.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Path in this example</th>
              <th>Monthly payment</th>
              <th>Total paid</th>
              <th>Balance after {EXAMPLE_HORIZON_YEARS} years</th>
              <th>Loan-to-value</th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON_ROWS.map((row) => (
              <tr key={row.id}>
                <td>{row.label}</td>
                <td>{formatCurrency(row.monthlyPayment)}</td>
                <td>{formatCurrency(row.totalPaid)}</td>
                <td>{balanceCell(row)}</td>
                <td>{ltvCell(row)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        The current mortgage payment is {formatCurrency(CURRENT_PAYMENT)}. The cash-out payment is{' '}
        {formatCurrency(CASH_OUT_PAYMENT)}, which is {formatCurrency(CASH_OUT_VS_CURRENT)} more per month than the
        current payment and {formatCurrency(CASH_OUT_VS_COMBINED)} more per month than keeping the mortgage and adding
        the home equity loan ({formatCurrency(COMBINED_PAYMENT)}). The home equity loan payment is{' '}
        {formatCurrency(EQUITY_LOAN_PAYMENT)}. That is {formatCurrency(EQUITY_VS_CARD_MINIMUMS)} less per month than
        today&apos;s {formatCurrency(EXAMPLE_CARD_MINIMUMS)} card minimums, but the cards are revolving and the loan is
        a fixed {EXAMPLE_ALT_TERM_YEARS}-year schedule.
      </p>
      <p>
        Total paid over the life of each path, principal and interest, is {formatCurrency(CURRENT_TOTAL_PAID)} to keep
        the current mortgage to the end, {formatCurrency(CASH_OUT_TOTAL_PAID)} for the cash-out refinance, and{' '}
        {formatCurrency(KEEP_PLUS_EQUITY_TOTAL_PAID)} to keep the mortgage and add the home equity loan (
        {formatCurrency(CURRENT_TOTAL_PAID)} plus {formatCurrency(EQUITY_LOAN_TOTAL_PAID)}). The calculator&apos;s total
        interest figures are {formatCurrency(CALCULATOR_CURRENT_INTEREST)} on the current mortgage,{' '}
        {formatCurrency(CALCULATOR_CASH_OUT_INTEREST)} on the cash-out refinance, and{' '}
        {formatCurrency(CALCULATOR_KEEP_PLUS_EQUITY_INTEREST)} on the mortgage plus the separate loan. The cash-out adds{' '}
        {formatCurrency(CALCULATOR_INTEREST_INCREASE)} of interest over its {EXAMPLE_NEW_TERM}-year term compared with
        keeping the current mortgage. The calculator&apos;s comparison says keeping the mortgage plus a separate loan at
        the {formatExampleRate(EXAMPLE_ALT_RATE)} example rate costs {formatCurrency(KEEP_PLUS_EQUITY_SAVINGS)} less in
        total than the cash-out refinance. A lower total does not, by itself, decide the question. The payment still
        has to fit income and the other monthly debts.
      </p>
      <Alert severity="info" sx={{ my: 3, borderRadius: '4px' }}>
        <Typography variant="body2">
          A HELOC is usually variable. The calculator models the alternative as a fixed {EXAMPLE_ALT_TERM_YEARS}-year,
          fully amortizing loan, which matches a fixed-rate home equity loan (a second mortgage). A HELOC often has
          lower payments during the draw period and can have a higher payment, or a balloon payment, when repayment
          starts. Do not read {formatCurrency(EQUITY_LOAN_PAYMENT)} as a HELOC quote.
        </Typography>
      </Alert>

      <h2>Why a low current rate changes the math</h2>
      <p>
        The refinance reprices the whole {formatCurrency(EXAMPLE_CURRENT_BALANCE)} balance. The second loan prices only
        the new {formatCurrency(EXAMPLE_CASH_OUT)}. The calculator&apos;s blended note rate, if the mortgage is kept and{' '}
        {formatCurrency(EXAMPLE_CASH_OUT)} is borrowed at {formatExampleRate(EXAMPLE_ALT_RATE)}, is{' '}
        {formatExampleRate(CALCULATOR_BLENDED_RATE)}. The cash-out refinance rate on the whole{' '}
        {formatCurrency(CASH_OUT_LOAN_AMOUNT)} balance is {formatExampleRate(EXAMPLE_NEW_RATE)}. The blended figure is a
        note-rate mix, not an APR.
      </p>
      <p>
        The calculator also reports an implied annual cost of the {formatCurrency(EXAMPLE_CASH_OUT)} cash through the
        refinance of about {formatExampleRate(CALCULATOR_IMPLIED_CASH_COST)}. That is the calculator&apos;s educational
        estimate of the extra payments versus keeping the current mortgage. It is not an APR.
      </p>
      <p>
        After {EXAMPLE_HORIZON_YEARS} years the kept mortgage balance is{' '}
        {formatCurrency(COMPARISON_ROWS[0].balanceAfter10Years)}. The cash-out balance is{' '}
        {formatCurrency(COMPARISON_ROWS[1].balanceAfter10Years)}, and that loan still has{' '}
        {COMPARISON_ROWS[1].yearsLeftAfter10} years left. The home equity loan is paid off at year{' '}
        {EXAMPLE_HORIZON_YEARS}. Loan-to-value today is {formatLtv(COMPARISON_ROWS[0].ltv)}. After the cash-out it is{' '}
        {formatLtv(COMPARISON_ROWS[1].ltv)}, which the calculator rounds to {CALCULATOR_NEW_LTV}%. With the home equity
        loan it is {formatLtv(COMPARISON_ROWS[2].ltv)}.
      </p>

      <h2>Does the payment fit the budget?</h2>
      <p>
        This check is back-end debt-to-income, housing plus the other monthly debts, divided by the{' '}
        {formatCurrency(EXAMPLE_MONTHLY_INCOME)} gross income. The planning line is {TOTAL_DEBT_SHARE_LINE}% of gross
        income, the same line the recent guides on this site use. A share under that line is a readiness check for
        this example. It is not a decision on a loan. Housing here is principal and interest plus{' '}
        {formatCurrency(EXAMPLE_MONTHLY_TAX)} of tax and {formatCurrency(EXAMPLE_MONTHLY_INSURANCE)} of insurance.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Stage</th>
              <th>Housing</th>
              <th>Other monthly debts</th>
              <th>Total monthly debts</th>
              <th>Share of {formatCurrency(EXAMPLE_MONTHLY_INCOME)}</th>
              <th>Left from gross income</th>
            </tr>
          </thead>
          <tbody>
            {BUDGET_STAGES.map((stage) => (
              <tr key={stage.id}>
                <td>{stage.label}</td>
                <td>{formatCurrency(stage.housing)}</td>
                <td>{formatCurrency(stage.otherDebts)}</td>
                <td>{formatCurrency(stage.totalDebts)}</td>
                <td>{formatShare(stage.share)}</td>
                <td>{formatCurrency(stage.left)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>The same inputs, with payments rounded to the dollar the calculators show, are on these links:</p>
      <ul>
        <li>
          <Link href={DTI_TODAY_HREF}>Today, with the card minimums</Link>
        </li>
        <li>
          <Link href={DTI_CASH_OUT_HREF}>After a cash-out refinance that pays off the cards</Link>
        </li>
        <li>
          <Link href={DTI_EQUITY_HREF}>After a home equity loan that pays off the cards</Link>. The{' '}
          {formatCurrency(EQUITY_LOAN_PAYMENT)} loan payment goes in personal loans.
        </li>
      </ul>
      <p>
        Today the household is above the {TOTAL_DEBT_SHARE_LINE}% line, at {formatShare(TODAY_BUDGET.share)}. After
        the cash-out refinance, total monthly debts drop only from {formatCurrency(TODAY_BUDGET.totalDebts)} to{' '}
        {formatCurrency(CASH_OUT_BUDGET.totalDebts)} and stay above the line, at {formatShare(CASH_OUT_BUDGET.share)}.
        Housing alone rises from {formatShare(TODAY_BUDGET.housingShare)} to {formatShare(CASH_OUT_BUDGET.housingShare)}{' '}
        of gross income. After the home equity loan, total monthly debts fall to{' '}
        {formatCurrency(EQUITY_BUDGET.totalDebts)}, {formatShare(EQUITY_BUDGET.share)} of income, just under the line.
        In this example the home equity loan is the option whose payment fits this household&apos;s income and monthly
        debts, and the cash-out refinance is not. A household with a different income, rate, or debt load can get a
        different result.
      </p>

      <h2>HELOC specifics to check</h2>
      <p>
        The <a href={guideSource('cfpbHeloc')}>CFPB&apos;s HELOC explanation</a> describes a HELOC as an open-end line
        of credit you can borrow against repeatedly. The draw period can last {EXAMPLE_ALT_TERM_YEARS} years, for
        example. After the draw period you stop borrowing and enter repayment. The CFPB says monthly payments are often
        higher in repayment, and in some cases you have to repay the whole amount when repayment starts. That full
        balance is a balloon payment. HELOCs usually have a variable rate, so the payment can change from month to
        month. Some plans let you convert a balance to a fixed rate, and that fixed rate is usually higher than the
        variable rate.
      </p>
      <ul>
        <li>
          If the separate loan&apos;s rate were {formatExampleRate(EXAMPLE_STRESS_RATE)} instead of{' '}
          {formatExampleRate(EXAMPLE_ALT_RATE)}, the {EXAMPLE_ALT_TERM_YEARS}-year payment would be{' '}
          {formatCurrency(STRESS_PAYMENT, 2)}. Total monthly debts would be {formatCurrency(STRESS_BUDGET.totalDebts, 2)},
          or {formatShare(STRESS_BUDGET.share)} of income. A variable rate can move the payment, and repayment terms
          differ by plan.
        </li>
        <li>
          Lenders can charge fees. Some plans also require a minimum draw or a minimum balance. Ask for those terms in
          writing before you compare a payment with the {formatCurrency(EQUITY_LOAN_PAYMENT)} fixed-loan figure.
        </li>
        <li>
          The <a href={guideSource('cfpbBooklet')}>CFPB booklet</a> says you can cancel the credit line in the first
          three days. Notify the lender in writing. The lender must then cancel the loan and return the fees you paid.
        </li>
      </ul>

      <h2>Risks both options share</h2>
      <p>
        The home is collateral either way. The CFPB says to consider a HELOC only if you can keep up with the payments,
        because falling behind can mean losing the home. The same stake applies to a home equity loan and to a cash-out
        refinance: missed payments are missed payments on a loan secured by the house.
      </p>
      <p>
        Card debt starts out unsecured. Using home equity to pay it turns that unsecured debt into debt secured by the
        home. The <a href={guideSource('fedRefi')}>Federal Reserve refinancing guide</a> says many financial advisers
        caution against cash-out refinancing to pay down unsecured debt such as credit cards, and it says to compare a
        home equity loan with a cash-out refinancing. Running the cards back up leaves the new home-secured payment in
        place and puts new card debt on top of it.
      </p>

      <h2>How to run your numbers</h2>
      <ol>
        <li>
          Open the <Link href={EXAMPLE_CASH_OUT_HREF}>prefilled example</Link>.
        </li>
        <li>
          Replace the {formatExampleRate(EXAMPLE_CURRENT_RATE)}, {formatExampleRate(EXAMPLE_NEW_RATE)}, and{' '}
          {formatExampleRate(EXAMPLE_ALT_RATE)} example rates with the rates on the written estimates you were given.
          None of the rates on this page is a rate you will be offered.
        </li>
        <li>
          Compare the monthly payments and the total paid for the cash-out refinance and for keeping the mortgage plus
          a separate loan.           Read the calculator&apos;s note that the separate loan is a fixed {EXAMPLE_ALT_TERM_YEARS}-year
          schedule. If you are looking at a HELOC, ask how the payment changes when the draw period ends.
        </li>
        <li>
          Check each payment against income and the other monthly debts. Start from the{' '}
          <Link href={DTI_TODAY_HREF}>today</Link>, <Link href={DTI_CASH_OUT_HREF}>cash-out</Link>, and{' '}
          <Link href={DTI_EQUITY_HREF}>home equity loan</Link> links, then replace the income and the debts with yours.
          In this example the home equity loan&apos;s payment fits the {TOTAL_DEBT_SHARE_LINE}% line and the cash-out
          refinance&apos;s payment does not. A different income, rate, or debt load can change that.
        </li>
      </ol>

      <h2>Related pages</h2>
      <ul>
        <li>
          <Link href="/guides/cash-out-refinance-pay-credit-card-debt">
            Is a cash-out refinance worth it to pay off credit card debt?
          </Link>
        </li>
        <li>
          <Link href="/guides/should-i-refinance">Should I refinance?</Link>
        </li>
        <li>
          <Link href="/guides/balance-transfer-vs-personal-loan">Balance transfer card vs. personal loan</Link>
        </li>
        <li>
          <Link href="/learn/equity">What is home equity?</Link>
        </li>
        <li>
          <Link href="/calculators/cash-out-refi">Cash-out refinance calculator</Link>, without this household filled in
        </li>
      </ul>

      <h2>Sources</h2>
      <ul>
        {HELOC_VS_CASH_OUT_GUIDE_SOURCES.map((source) => (
          <li key={source.id}>
            <a href={source.href}>{source.label}</a>
          </li>
        ))}
        <li>
          <Link href={EXAMPLE_CASH_OUT_HREF}>Dett cash-out refinance calculator</Link> (this example) and{' '}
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
        Last reviewed {HELOC_VS_CASH_OUT_GUIDE_REVIEWED_LABEL}. Educational estimates only. Dett.io is not a lender or
        broker.
      </Typography>

      <Box sx={{ mt: 4 }}>
        <ClozableBlurb placement="guide" calculatorSlug={SLUG} align="left" />
      </Box>
    </>
  );
}
