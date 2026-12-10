/** First letter of the first and last word, so "Ada Lovelace" reads "AL". */
export function initials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(word => word.length > 0);
  if (words.length === 0) {
    return '?';
  }
  const first = words[0]?.charAt(0).toUpperCase() ?? '?';
  if (words.length === 1) {
    return first;
  }
  const last = words[words.length - 1]?.charAt(0).toUpperCase() ?? '';
  return `${first}${last}`;
}
