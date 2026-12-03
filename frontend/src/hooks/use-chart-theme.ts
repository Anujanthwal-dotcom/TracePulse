import { CHART_PALETTE } from '@/design-system/tokens';
import { useTheme } from './use-theme';

/**
 * Returns theme-aware Recharts colors, gridlines, axis ink, and tooltip styles.
 */
export function useChartTheme() {
  const { resolvedTheme } = useTheme();
  return CHART_PALETTE[resolvedTheme];
}
