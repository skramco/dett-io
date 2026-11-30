import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { withLeftColumnInsightsSlot } from '../components/lo/LoCalculatorFrame';
import { isLoKeyInsightsSection } from '../components/mui/calculator/loKeyInsightsPlacement';

describe('isLoKeyInsightsSection', () => {
  it('matches the insight blocks on loan officer calculators', () => {
    expect(isLoKeyInsightsSection('Key Insights')).toBe(true);
    expect(isLoKeyInsightsSection('Insights')).toBe(true);
  });

  it('leaves result sections in the right column', () => {
    expect(isLoKeyInsightsSection('Monthly Budget Impact')).toBe(false);
    expect(isLoKeyInsightsSection('Payment Breakdown')).toBe(false);
    expect(isLoKeyInsightsSection('')).toBe(false);
  });
});

describe('withLeftColumnInsightsSlot', () => {
  it('places the anchor after the inputs and before the results column', () => {
    const html = renderToStaticMarkup(
      withLeftColumnInsightsSlot(
        createElement(
          'div',
          { className: 'columns' },
          createElement(
            'div',
            { className: 'left' },
            createElement('div', { className: 'calculator-inputs' }, 'Inputs'),
          ),
          createElement('div', { className: 'right' }, 'Monthly Budget Impact'),
        ),
        createElement('div', { 'data-lo-insights-slot': '' }, 'Key Insights'),
      ) as ReactElement,
    );
    const inputsAt = html.indexOf('calculator-inputs');
    const slotAt = html.indexOf('data-lo-insights-slot');
    const resultsAt = html.indexOf('Monthly Budget Impact');
    expect(inputsAt).toBeGreaterThan(-1);
    expect(inputsAt).toBeLessThan(slotAt);
    expect(slotAt).toBeLessThan(resultsAt);
    expect(html.indexOf('class="left"')).toBeLessThan(slotAt);
    expect(html.indexOf('class="right"')).toBeGreaterThan(slotAt);
  });
});
