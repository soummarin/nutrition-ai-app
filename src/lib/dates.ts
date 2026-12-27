/** The calendar day of a moment in the reader's own time zone, as YYYY-MM-DD. */
export function localDay(value: Date | string): string {
  const d = new Date(value);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
