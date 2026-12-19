/** Leitner-style schedule. Simple, predictable, and struggling items return sooner. */
export const INTERVAL_DAYS = [0, 1, 3, 7, 16, 35] as const; // index = box
export const MAX_BOX = INTERVAL_DAYS.length - 1;

export type Grade = "again" | "hard" | "good" | "easy";

export interface SrsState { box: number; lapses: number }
export interface SrsResult extends SrsState { intervalDays: number; nextReviewAt: Date; mastered: boolean }

export function nextState(s: SrsState, grade: Grade, now: Date = new Date()): SrsResult {
  let box = s.box;
  let lapses = s.lapses;
  let intervalDays: number;

  switch (grade) {
    case "again":
      lapses += 1;
      box = 0;
      intervalDays = 0; // same session / next day boundary: due again in 10 minutes
      break;
    case "hard":
      box = Math.max(0, box - 1);
      intervalDays = Math.max(1, INTERVAL_DAYS[box] ?? 1);
      break;
    case "good":
      box = Math.min(MAX_BOX, box + 1);
      intervalDays = INTERVAL_DAYS[box] ?? 1;
      break;
    case "easy":
      box = Math.min(MAX_BOX, box + 2);
      intervalDays = INTERVAL_DAYS[box] ?? 1;
      break;
  }

  const ms = grade === "again" ? 10 * 60 * 1000 : intervalDays * 86_400_000;
  // Items that lapse repeatedly come back faster: each lapse past 2 shortens non-failed intervals by 15%, floor 50%.
  const lapsePenalty = Math.max(0.5, 1 - 0.15 * Math.max(0, lapses - 2));
  const scaled = grade === "again" ? ms : Math.max(86_400_000, Math.round(ms * lapsePenalty));
  return {
    box, lapses, intervalDays,
    nextReviewAt: new Date(now.getTime() + scaled),
    mastered: box === MAX_BOX && grade !== "again",
  };
}
