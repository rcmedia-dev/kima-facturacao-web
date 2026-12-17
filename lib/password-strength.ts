export function passwordStrengthScore(password: string): number {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(4, score);
}

export function passwordStrengthLabel(score: number): string {
  if (score <= 0) return "—";
  if (score === 1) return "Fraca";
  if (score === 2) return "Razoável";
  if (score === 3) return "Boa";
  return "Forte";
}
