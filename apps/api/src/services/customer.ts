/** First whitespace-separated word of a customer's name. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}
