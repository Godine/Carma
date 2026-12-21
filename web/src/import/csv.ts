import { parse } from "csv-parse/sync";

export interface CsvRow {
  /** Line number in the file, for error messages (the header is line 1). */
  line: number;
  values: Record<string, string>;
}

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/**
 * Parse a CSV as saved by Excel or Google Sheets. French Excel writes ";" between
 * fields and "," in decimals, so the separator is taken from the header line.
 * Column names are compared case-insensitively; unknown or missing columns are
 * errors, so a typo in a header cannot silently drop a column.
 */
export function readCsv(bytes: Uint8Array, columns: { required: string[]; optional: string[] }): CsvRow[] {
  if (bytes.byteLength > MAX_FILE_BYTES) throw new Error(`File is larger than ${MAX_FILE_BYTES / 1024 / 1024} MB`);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error('File is not UTF-8. In Excel, save it as "CSV UTF-8 (délimité par des virgules)".');
  }
  text = text.replace(/^\uFEFF/, "");
  const header = text.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = (header.match(/;/g)?.length ?? 0) > (header.match(/,/g)?.length ?? 0) ? ";" : ",";

  const records = parse(text, {
    delimiter, columns: (h: string[]) => h.map((c) => c.trim().toLowerCase()),
    skip_empty_lines: true, trim: true, info: true, relax_column_count: false,
  }) as { record: Record<string, string>; info: { lines: number } }[];

  const known = new Set([...columns.required, ...columns.optional]);
  const present = header.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, "").toLowerCase());
  const unknown = present.filter((c) => !known.has(c));
  const missing = columns.required.filter((c) => !present.includes(c));
  if (unknown.length) throw new Error(`Unknown column(s): ${unknown.join(", ")}. Expected: ${[...known].join(", ")}`);
  if (missing.length) throw new Error(`Missing column(s): ${missing.join(", ")}`);

  return records
    .map(({ record, info }) => ({ line: info.lines, values: record }))
    .filter((r) => Object.values(r.values).some((v) => v !== ""));
}
