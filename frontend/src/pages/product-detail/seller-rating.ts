const ratingThresholds = [
  { minimum: 95, band: 'excellent' },
  { minimum: 80, band: 'good' },
  { minimum: 60, band: 'fair' },
] as const;

export function sellerRatingBand(percent: number) {
  return ratingThresholds.find(({ minimum }) => percent >= minimum)?.band ?? 'poor';
}
