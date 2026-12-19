/**
 * What an advertiser pays for a task — mirrors backend/src/modules/tasks/task-pricing.ts, which
 * is what's actually charged. Every day the task runs adds `durationDailyPercent`% of the base
 * cost (cost per action × target), so a longer task always costs more.
 */
export interface TaskPrice {
  baseCost: number;
  durationCost: number;
  totalCost: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

export function priceTask(input: {
  costPerAction: number;
  targetCount: number;
  durationDays: number;
  durationDailyPercent: number;
}): TaskPrice {
  const baseCost = round2(input.costPerAction * Math.max(0, input.targetCount));
  const rate = Math.max(0, input.durationDailyPercent) / 100;
  const durationCost = round2(baseCost * rate * Math.max(0, input.durationDays));
  return { baseCost, durationCost, totalCost: round2(baseCost + durationCost) };
}
