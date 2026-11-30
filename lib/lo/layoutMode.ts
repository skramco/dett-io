export type CalculatorLayoutMode = 'embed' | 'lo' | 'site';

/**
 * Embed wins so an embed widget never picks up the loan officer page shell.
 * Loan officer mode is not embed mode: it must not add the Powered-by chip.
 */
export function calculatorLayoutMode(isEmbed: boolean, isLoPage: boolean): CalculatorLayoutMode {
  if (isEmbed) return 'embed';
  if (isLoPage) return 'lo';
  return 'site';
}
