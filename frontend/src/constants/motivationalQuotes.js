export const MOTIVATIONAL_QUOTES = [
  'Consistency beats intensity. One clean solution a day compounds fast.',
  'Strong engineers are built by debugging the edge cases everyone else skips.',
  'Every accepted verdict started as a blank editor and a bit of patience.',
  'Focus on recognizing the pattern, not memorizing the code.',
  'Small daily reps turn hard interview problems into familiar ones.',
  'Read the constraints first — half the solution is usually hiding there.',
  'Progress is quiet: solve, reflect on the time complexity, move forward.',
  'A working brute force is proof you understand the problem. Now optimize it.',
  'Interviews reward clear thinking more than clever tricks.',
  'Each problem you finish today is one less surprise in the assessment room.',
  'Slow down on the trace, speed up in the interview.',
  'Master the fundamentals and the hard problems become combinations of easy ones.',
  'You don’t need to solve 500 problems — you need to truly understand the core patterns.',
  'Ship the solution, learn one takeaway, and come back tomorrow.',
];

export function getDailyQuote(offset = 0) {
  const now = new Date();
  const dayIndex = Math.floor(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86400000
  );
  const idx = Math.abs(dayIndex + offset) % MOTIVATIONAL_QUOTES.length;
  return MOTIVATIONAL_QUOTES[idx];
}

export function getQuoteByIndex(index = 0) {
  const safe = Math.abs(Number(index) || 0) % MOTIVATIONAL_QUOTES.length;
  return MOTIVATIONAL_QUOTES[safe];
}
