import { metrics, type CountMetric, type MetricValue, type Reel, type SortOrder } from '../types/reel';

export function sortReels(reels: readonly Reel[], order: SortOrder | null, followers: MetricValue | null = null): Reel[] {
  return [...reels].sort((first, second) => {
    const originalOrder = first.originalIndex - second.originalIndex;
    if (!order) return originalOrder;
    if (order.metric === 'outlier' && (!followers || followers.value <= 0)) return originalOrder;
    // All Reels in the profile share the denominator, so compare views without rounding the ratio.
    const key = order.metric === 'outlier' ? 'views' : order.metric;
    const a = first[key];
    const b = second[key];
    if (a === b) return originalOrder;
    if (a === null) return 1;
    if (b === null) return -1;
    return order.direction === 'asc' ? a - b : b - a;
  });
}

export interface MetricSummary {
  known: number;
  total: bigint;
  approximate: boolean;
}

export function summarize(reels: readonly Reel[]): Record<CountMetric, MetricSummary> {
  const result = {} as Record<CountMetric, MetricSummary>;
  for (const metric of metrics) {
    const summary: MetricSummary = { known: 0, total: 0n, approximate: false };
    for (const reel of reels) {
      const value = reel[metric];
      if (value === null) continue;
      summary.known++;
      summary.total += BigInt(value);
      summary.approximate ||= Boolean(reel.approximate[metric]);
    }
    result[metric] = summary;
  }
  return result;
}

export const formatNumber = new Intl.NumberFormat('es-MX');
const multiplierFormat = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 });

export function formatOutlier(reel: Reel, followers: MetricValue | null): string {
  if (reel.views === null || !followers || followers.value <= 0) return 'N/D';
  const multiplier = reel.views / followers.value;
  const text = multiplier > 0 && multiplier < 0.001
    ? '<x' + multiplierFormat.format(0.001)
    : 'x' + multiplierFormat.format(multiplier);
  return followers.approximate || reel.approximate.views ? '~' + text : text;
}
