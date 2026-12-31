import { addMonths } from "./dates";

/**
 * Each month brings new credits. They last for that month and the next one, then
 * they expire. The oldest credits are used first, so a firm loses as few as possible.
 * Months are written as 2026-12.
 */
export function creditBalance(start: string, month: string, included: number, usedIn: (month: string) => number) {
  let rolled = 0;
  for (let m = start; ; m = addMonths(m, 1)) {
    const used = usedIn(m);
    const fromRolled = Math.min(used, rolled);
    const fromNew = Math.min(used - fromRolled, included);
    if (m >= month) {
      return {
        used,
        total: rolled + included,
        /** Left from last month. These expire when this month ends. */
        rolledLeft: rolled - fromRolled,
        /** Left from this month. These expire when next month ends. */
        newLeft: included - fromNew,
        /** Posted after the credits ran out. */
        extra: used - fromRolled - fromNew,
      };
    }
    rolled = included - fromNew;
  }
}
