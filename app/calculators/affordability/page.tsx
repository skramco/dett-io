'use client';

import { formatCurrency } from '@/lib/format';

import { DEFAULT_RATES } from '@/lib/rates/defaultRates';

import { useState, useMemo } from 'react';
import { useUrlInputs } from '@/lib/hooks/useUrlInputs';
import { useScenarioPrefill } from '@/lib/hooks/useScenarioPrefill';
import { useLiveRateDefaults } from '@/lib/hooks/useLiveRateDefaults';
import { useLocationHousingSync } from '@/lib/hooks/useLocationHousingSync';
import { MarketRateNote } from '@/components/mui/calculator/MarketRateNote';
import { LocationInput } from '@/components/mui/calculator/LocationInput';
import { useDeferredInputs } from '@/lib/hooks/useDeferredInputs';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Stack,
  Divider,
  Alert,
} from '@mui/material';
import {
  AccountBalance,
  Home,
  Warning,
  CheckCircle,
  Place,
} from '@mui/icons-material';
import CalculatorLayout from '@/components/mui/CalculatorLayout';
import {
  InputSection,
  CurrencyInput,
  PercentageInput,
  SelectInput,
  SliderInput,
} from '@/components/mui/calculator/InputPanel';
import {
  HeroMetric,
  MetricCard,
  InsightCallout,
  ResultsSection,
  EmptyResultsState,
} from '@/components/mui/calculator/ResultsPanel';
import {
  HorizontalBar,
  LazyComparisonBarChart as ComparisonBarChart,
} from '@/components/mui/calculator/LazyCharts';
import { calculateAffordability } from '@/lib/calculators';
import { applyLocationToAffordability } from '@/lib/locations';
import type { AffordabilityInputs } from '@/lib/calculators/types';

export default function AffordabilityCalculator() {
  const [inputs, setInputs] = useState<AffordabilityInputs>({
    annualIncome: 120000,
    monthlyDebts: 500,
    downPayment: 80000,
    interestRate: DEFAULT_RATES.thirtyYearFixed,
    loanTerm: 30,
    propertyTaxRate: 1.2,
    homeInsuranceAnnual: 1800,
    hoaFees: 0,
    creditScore: 740,
    state: '',
    zip: '',
  });
  useScenarioPrefill(inputs, setInputs);
  useUrlInputs(inputs, setInputs);
  useLocationHousingSync(inputs, setInputs, applyLocationToAffordability);
  const marketRates = useLiveRateDefaults(inputs, setInputs, { anchorField: 'interestRate' });
  const deferredInputs = useDeferredInputs(inputs);

  // Calculate results in real-time
  const result = useMemo(() => {
    if (deferredInputs.annualIncome <= 0) return null;
    return calculateAffordability(deferredInputs);
  }, [deferredInputs]);

  const handleInputChange = (field: keyof AffordabilityInputs, value: number) => {
    setInputs(prev => ({ ...prev, [field]: value }));
  };

  // Derived values
  const monthlyIncome = inputs.annualIncome / 12;

  // Human-readable label for the constraint that actually set each tier's price
  const bindingLabel = (binding: string, dtiPercent: number) =>
    binding === 'back-end'
      ? `${dtiPercent}% back-end DTI (incl. debts)`
      : `${dtiPercent}% front-end DTI (housing only)`;

  // Chart data for comparison
  const comparisonData = useMemo(() => {
    if (!result) return [];
    return [
      { 
        name: 'Conservative', 
        current: result.details.conservativePrice as number, 
        new: result.details.conservativePayment as number * 12 
      },
      { 
        name: 'Comfortable', 
        current: result.details.moderatePrice as number, 
        new: result.details.moderatePayment as number * 12 
      },
      { 
        name: 'Max (43%)', 
        current: result.details.aggressivePrice as number, 
        new: result.details.aggressivePayment as number * 12 
      },
    ];
  }, [result]);

  return (
    <CalculatorLayout
      calculatorSlug="affordability"
      assumptions={[
        `${inputs.loanTerm}-year fixed-rate loan at ${inputs.interestRate}% interest, fully amortizing`,
        `Property tax ${inputs.propertyTaxRate}% of home value/yr, insurance $${inputs.homeInsuranceAnnual.toLocaleString()}/yr; PMI added when the down payment is under 20%`,
      ]}
      title="How Much House Can I Afford?"
      description="Calculate your maximum home price based on income, debts, and down payment. See conservative, moderate, and aggressive affordability ranges with DTI analysis."
      relatedCalculators={[
        { slug: 'mortgage-cost', name: 'Mortgage Calculator' },
        { slug: 'down-payment', name: 'Down Payment Strategy' },
        { slug: 'rent-vs-buy', name: 'Rent vs Buy Analysis' },
      ]}
      actionBarData={result ? { summary: result.summary, details: result.details, insights: result.insights, inputs: inputs as unknown as Record<string, unknown> } : undefined}
    >
      <Grid container spacing={4}>
        {/* LEFT SIDE - INPUTS */}
        <Grid size={{ xs: 12, lg: 5 }}>
          <Box className="calculator-inputs">
            <InputSection title="Location" icon={<Place />}>
              <LocationInput
                value={{ state: inputs.state ?? '', zip: inputs.zip ?? '' }}
                onChange={({ state, zip }) => setInputs((prev) => ({ ...prev, state, zip }))}
                homePrice={450000}
              />
            </InputSection>

            <InputSection title="Income & Debts" icon={<AccountBalance />}>
              <CurrencyInput
                label="Annual Gross Income"
                value={inputs.annualIncome}
                onChange={(v) => handleInputChange('annualIncome', v)}
              />
              
              <CurrencyInput
                label="Monthly Debt Payments"
                value={inputs.monthlyDebts}
                onChange={(v) => handleInputChange('monthlyDebts', v)}
                helperText="Car loans, credit cards, student loans, etc."
              />

              <CurrencyInput
                label="Down Payment Available"
                value={inputs.downPayment}
                onChange={(v) => handleInputChange('downPayment', v)}
              />
            </InputSection>

            <InputSection title="Loan Details" icon={<Home />} color="secondary">
              <PercentageInput
                label="Interest Rate"
                value={inputs.interestRate}
                onChange={(v) => handleInputChange('interestRate', v)}
                step={0.125}
              />
              <MarketRateNote rates={marketRates} calculatorSlug="affordability" />

              <Box>
                <SliderInput
                  label="Credit Score"
                  value={inputs.creditScore ?? 740}
                  onChange={(v) => handleInputChange('creditScore', v)}
                  min={620}
                  max={850}
                  step={10}
                />
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  Used to estimate PMI when your down payment is under 20%
                </Typography>
              </Box>

              <SelectInput
                label="Loan Term"
                value={inputs.loanTerm}
                onChange={(v) => handleInputChange('loanTerm', v as number)}
                options={[
                  { value: 15, label: '15 years' },
                  { value: 20, label: '20 years' },
                  { value: 30, label: '30 years' },
                ]}
              />

              <PercentageInput
                label="Property Tax Rate"
                value={inputs.propertyTaxRate}
                onChange={(v) => handleInputChange('propertyTaxRate', v)}
                step={0.1}
                helperText={inputs.state ? 'Estimated from your location — override if you know the local rate' : 'Annual rate as % of home value'}
              />

              <CurrencyInput
                label="Home Insurance (Annual)"
                value={inputs.homeInsuranceAnnual}
                onChange={(v) => handleInputChange('homeInsuranceAnnual', v)}
                helperText={inputs.state ? 'Typical premium for a ~$450k home in this location' : undefined}
              />

              <CurrencyInput
                label="HOA Fees (Monthly)"
                value={inputs.hoaFees}
                onChange={(v) => handleInputChange('hoaFees', v)}
              />
            </InputSection>
          </Box>
        </Grid>

        {/* RIGHT SIDE - RESULTS */}
        <Grid size={{ xs: 12, lg: 7 }}>
          {result ? (
            <Stack spacing={4}>
              {/* Hero Metric - comfortable price (36% DTI); 43% shown only as a ceiling */}
              <HeroMetric
                label="Comfortable home price (36% DTI)"
                value={`${formatCurrency(result.details.moderatePrice as number)}`}
                sublabel={`Based on ${bindingLabel(result.details.moderateBinding as string, 36)} with ${formatCurrency(result.details.moderatePayment as number)}/month payment${(result.details.moderatePMI as number) > 0 ? ` incl. ${formatCurrency(result.details.moderatePMI as number)} PMI` : ''}`}
                secondary={`Max you may qualify for (43% DTI): ${formatCurrency(result.details.aggressivePrice as number)} at ${formatCurrency(result.details.aggressivePayment as number)}/month. That's a ceiling, not a target: it leaves little room for surprises.`}
              />

              {/* Key Metrics Grid */}
              <Grid container spacing={2}>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <MetricCard
                    label="Monthly Income"
                    value={`${formatCurrency(monthlyIncome)}/mo`}
                    sublabel={`${formatCurrency(inputs.annualIncome)}/yr gross`}
                    color="primary"
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <MetricCard
                    label="Down Payment"
                    value={`${formatCurrency(inputs.downPayment)}`}
                    sublabel={`${((inputs.downPayment / (result.details.moderatePrice as number)) * 100).toFixed(0)}% of comfortable price`}
                    color="secondary"
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <MetricCard
                    label="Current Debts"
                    value={`${formatCurrency(inputs.monthlyDebts)}/mo`}
                    color={inputs.monthlyDebts > monthlyIncome * 0.1 ? 'warning' : 'success'}
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <MetricCard
                    label="Back-End DTI"
                    value={`${result.details.backEndDTI}%`}
                    sublabel={Number(result.details.backEndDTI) > 43 ? 'High' : 'Good'}
                    color={Number(result.details.backEndDTI) > 43 ? 'error' : 'success'}
                  />
                </Grid>
              </Grid>

              {/* Affordability Ranges */}
              <ResultsSection 
                title="Alternative Scenarios" 
                subtitle="How a safer option and the most you may qualify for compare to your comfortable price above"
              >
                <Stack spacing={2}>
                  {/* Conservative */}
                  <Paper 
                    elevation={0} 
                    sx={{ 
                      p: 3, 
                      borderRadius: '10px', 
                      border: '2px solid',
                      borderColor: '#22C55E',
                      bgcolor: '#F0FDF4',
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Box>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                          <CheckCircle sx={{ color: '#22C55E', fontSize: 20 }} />
                          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#166534' }}>
                            Conservative (28/36 Rule)
                          </Typography>
                        </Stack>
                        <Typography variant="body2" sx={{ color: '#166534' }}>
                          Safest option with breathing room for unexpected expenses
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#166534', fontWeight: 600 }}>
                          Binding constraint: {bindingLabel(result.details.conservativeBinding as string, result.details.conservativeBinding === 'back-end' ? 36 : 28)}
                          {(result.details.conservativeIsJumbo as number) === 1 && ` · Loan above ${result.details.loanLimitYear} conforming limit (jumbo)`}
                        </Typography>
                      </Box>
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="h4" sx={{ fontWeight: 700, color: '#166534' }}>
                          {formatCurrency((result.details.conservativePrice as number))}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#166534' }}>
                          {formatCurrency((result.details.conservativePayment as number))}/month
                          {(result.details.conservativePMI as number) > 0 && ` (incl. ${formatCurrency((result.details.conservativePMI as number))} PMI)`}
                        </Typography>
                      </Box>
                    </Stack>
                  </Paper>

                  {/* Aggressive */}
                  <Paper 
                    elevation={0} 
                    sx={{ 
                      p: 3, 
                      borderRadius: '10px', 
                      border: '2px solid',
                      borderColor: '#F59E0B',
                      bgcolor: '#FFFBEB',
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Box>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                          <Warning sx={{ color: '#F59E0B', fontSize: 20 }} />
                          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#92400E' }}>
                            Max you may qualify for (43% DTI)
                          </Typography>
                        </Stack>
                        <Typography variant="body2" sx={{ color: '#92400E' }}>
                          Top of typical guideline ranges — leaves little room for error
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#92400E', fontWeight: 600 }}>
                          Binding constraint: {bindingLabel(result.details.aggressiveBinding as string, 43)}
                          {(result.details.aggressiveIsJumbo as number) === 1 && ` · Loan above ${result.details.loanLimitYear} conforming limit (jumbo)`}
                        </Typography>
                      </Box>
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="h4" sx={{ fontWeight: 700, color: '#92400E' }}>
                          {formatCurrency((result.details.aggressivePrice as number))}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#92400E' }}>
                          {formatCurrency((result.details.aggressivePayment as number))}/month
                          {(result.details.aggressivePMI as number) > 0 && ` (incl. ${formatCurrency((result.details.aggressivePMI as number))} PMI)`}
                        </Typography>
                      </Box>
                    </Stack>
                  </Paper>
                </Stack>
              </ResultsSection>

              {/* Visual Comparison */}
              <ResultsSection 
                title="Price vs Annual Payment" 
                subtitle="Compare home prices and what you'll pay each year"
              >
                <Paper elevation={0} sx={{ p: 3, borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}>
                  <ComparisonBarChart 
                    data={comparisonData}
                    labels={{ current: 'Home Price', new: 'Annual Payment' }}
                    height={280}
                  />
                </Paper>
              </ResultsSection>

              {/* Monthly Budget Impact */}
              <ResultsSection 
                title="Monthly Budget Impact" 
                subtitle="How each option affects your monthly finances"
              >
                <Paper elevation={0} sx={{ p: 3, borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Monthly income remaining after housing payment:
                    </Typography>
                  </Box>
                  
                  <HorizontalBar
                    label="Conservative"
                    value={monthlyIncome - (result.details.conservativePayment as number)}
                    maxValue={monthlyIncome}
                    color="#22C55E"
                    formatValue={(v) => `${formatCurrency(v)} left`}
                  />
                  <HorizontalBar
                    label="Comfortable (36%)"
                    value={monthlyIncome - (result.details.moderatePayment as number)}
                    maxValue={monthlyIncome}
                    color="#196bc0"
                    formatValue={(v) => `${formatCurrency(v)} left`}
                  />
                  <HorizontalBar
                    label="Max (43%)"
                    value={monthlyIncome - (result.details.aggressivePayment as number)}
                    maxValue={monthlyIncome}
                    color="#F59E0B"
                    formatValue={(v) => `${formatCurrency(v)} left`}
                  />

                  <Divider sx={{ my: 3 }} />

                  <Alert severity="info" sx={{ borderRadius: '4px'}}>
                    <Typography variant="body2">
                      <strong>Rule of thumb:</strong> Keep housing costs under 30% of gross income. 
                      Your comfortable price uses {result.details.moderateDTI}% of income.
                    </Typography>
                  </Alert>
                </Paper>
              </ResultsSection>

              {/* Insights */}
              {result.insights && result.insights.length > 0 && (
                <ResultsSection title="Key Insights" subtitle="What these numbers mean for you">
                  <Stack spacing={2}>
                    {result.insights.map((insight, index) => (
                      <InsightCallout
                        key={index}
                        type={insight.includes('⚠️') ? 'warning' : insight.includes('💡') ? 'tip' : 'info'}
                        title={insight.includes('⚠️') ? 'Warning' : insight.includes('💡') ? 'Tip' : 'Insight'}
                      >
                        {insight.replace('⚠️ ', '').replace('💡 ', '')}
                      </InsightCallout>
                    ))}
                  </Stack>
                </ResultsSection>
              )}

              {/* Bottom Line */}
              <Paper
                elevation={0}
                sx={{
                  p: 4,
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #EBF5FF 0%, #DBEAFE 100%)',
                  border: '1px solid',
                  borderColor: 'primary.light',
                }}
              >
                <Stack direction="row" spacing={2} alignItems="flex-start">
                  <Home sx={{ fontSize: 32, color: 'primary.main' }} />
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.dark', mb: 1 }}>
                      The Bottom Line
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'primary.dark' }}>
                      With a <strong>{formatCurrency(inputs.annualIncome)}</strong> annual income and <strong>{formatCurrency(inputs.downPayment)}</strong> down payment, 
                      a comfortable price range tops out around <strong>{formatCurrency((result.details.moderatePrice as number))}</strong>. 
                      This keeps your monthly payment at <strong>{formatCurrency((result.details.moderatePayment as number))}</strong>, 
                      leaving you with <strong>{formatCurrency((monthlyIncome - (result.details.moderatePayment as number)))}</strong> each month for other expenses.
                    </Typography>
                  </Box>
                </Stack>
              </Paper>
            </Stack>
          ) : (
            <EmptyResultsState />
          )}
        </Grid>
      </Grid>
    </CalculatorLayout>
  );
}
