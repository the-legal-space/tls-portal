/** Turns 0803 123 4567, 234803... or +234803... into +234 and 10 digits. */
export function toNigerianPhone(input: string): string | null {
  const digits = input.replace(/[\s().-]/g, "");
  const match = /^(?:\+?234|0)([789][01]\d{8})$/.exec(digits);
  return match ? `+234${match[1]}` : null;
}

/** 0803 123 4567 */
export function showPhone(phone: string) {
  return phone.replace(/^\+234(\d{3})(\d{3})(\d{4})$/, "0$1 $2 $3");
}
