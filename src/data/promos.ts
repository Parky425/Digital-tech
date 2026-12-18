export const promoCodes: Record<string, { type: 'percent' | 'fixed'; value: number; minSubtotal?: number }> = {
  SAVE10: { type: 'percent', value: 10 },
  TECH5000: { type: 'fixed', value: 5000, minSubtotal: 50000 },
  TECH10: { type: 'percent', value: 10 },
  SAVE1500: { type: 'fixed', value: 1500 },
  HIT5: { type: 'percent', value: 5 },
  FIRST15: { type: 'percent', value: 15 },
  BONUS2000: { type: 'fixed', value: 2000 },
}
