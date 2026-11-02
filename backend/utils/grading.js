/**
 * Unified 8-tier grading scale (CBSE / State Board standard):
 * 90%+  -> A1
 * 80%+  -> A2
 * 70%+  -> B1
 * 60%+  -> B2
 * 50%+  -> C1
 * 40%+  -> C2
 * 35%+  -> D
 * < 35% -> F
 */
export function getGrade(pct) {
  const score = parseFloat(pct) || 0;
  if (score >= 90) return 'A1';
  if (score >= 80) return 'A2';
  if (score >= 70) return 'B1';
  if (score >= 60) return 'B2';
  if (score >= 50) return 'C1';
  if (score >= 40) return 'C2';
  if (score >= 35) return 'D';
  return 'F';
}

export const calculateGrade = getGrade;
