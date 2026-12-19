function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Formats a Date as local calendar date key `YYYY-MM-DD`. */
export function formatLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

/** Parses `YYYY-MM-DD` into a Date at local midnight. */
export function parseLocalDateKey(dateKey: string): Date {
  const parts = dateKey.split('-');
  if (parts.length !== 3) {
    throw new Error(`Invalid local date key: "${dateKey}"`);
  }
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new Error(`Invalid local date key: "${dateKey}"`);
  }
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new Error(`Out-of-range local date key: "${dateKey}"`);
  }
  return date;
}

/** Shifts a `YYYY-MM-DD` local date key by `deltaDays` calendar days. */
export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const date = parseLocalDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return formatLocalDate(date);
}

/** Converts an ISO timestamp into the local calendar date key `YYYY-MM-DD`. */
export function toLocalDateKeyFromIso(iso: string): string {
  return formatLocalDate(new Date(iso));
}

/** Returns the current (or provided) instant as an ISO-8601 string. */
export function nowIsoString(date: Date = new Date()): string {
  return date.toISOString();
}
