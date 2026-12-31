export const MIN_PASSWORD = 10;

export const passwordProblem = (p: string) =>
  p.length < MIN_PASSWORD ? `Use a password with at least ${MIN_PASSWORD} characters.` : p.length > 200 ? "That password is too long." : null;
