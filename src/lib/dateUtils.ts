/**
 * Calculates Korean-style subscription D+Day count.
 * Start date itself counts as D+1 (e.g. subscribed today => D+1).
 * If start date is in the future, returns D-N.
 */
export function formatSubscriptionDDay(startDateStr: string): {
  label: string;
  days: number;
  isFuture: boolean;
  nextMilestone: number | null;
  daysToMilestone: number | null;
} {
  if (!startDateStr) {
    return {
      label: 'D+1',
      days: 1,
      isFuture: false,
      nextMilestone: 100,
      daysToMilestone: 99,
    };
  }

  const [year, month, day] = startDateStr.split('-').map(Number);
  if (!year || !month || !day) {
    return {
      label: 'D+1',
      days: 1,
      isFuture: false,
      nextMilestone: 100,
      daysToMilestone: 99,
    };
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const startUtc = Date.UTC(year, month - 1, day);
  const diffDays = Math.floor((todayUtc - startUtc) / 86_400_000);

  if (diffDays < 0) {
    const absDays = Math.abs(diffDays);
    return {
      label: `D-${absDays}`,
      days: diffDays,
      isFuture: true,
      nextMilestone: null,
      daysToMilestone: null,
    };
  }

  const dPlus = diffDays + 1;
  const milestones = [50, 100, 200, 300, 365, 500, 730, 1000, 1500, 2000];
  const nextMilestone = milestones.find((m) => m > dPlus) ?? Math.ceil((dPlus + 1) / 500) * 500;
  const daysToMilestone = nextMilestone - dPlus;

  return {
    label: `D+${dPlus}`,
    days: dPlus,
    isFuture: false,
    nextMilestone,
    daysToMilestone,
  };
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysAgoIsoDate(daysAgo: number): string {
  const now = new Date();
  now.setDate(now.getDate() - daysAgo);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
