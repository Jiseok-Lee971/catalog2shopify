/**
 * Small RFC 4180 CSV reader for the CSV checker. It runs in the browser and
 * records problems (an unclosed quote, stray text after a closing quote)
 * instead of throwing, so the checker can report them.
 */

export interface ParsedCsv {
  rows: string[][];
  /** 1-based file line where each row starts, for error messages. */
  rowLines: number[];
  delimiter: "," | ";" | "\t";
  /** True when the text started with a UTF-8 byte order mark. */
  hadBom: boolean;
  /** Line of a quoted field that never closed, if any. */
  unclosedQuoteLine: number | null;
  /** Lines where text followed a closing quote inside the same field. */
  strayQuoteLines: number[];
}

/**
 * Guesses the delimiter from the header line: a file saved by Excel in many
 * European locales uses semicolons, and some exports use tabs.
 */
export function detectDelimiter(text: string): "," | ";" | "\t" {
  let firstLine = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') inQuotes = !inQuotes;
    if (!inQuotes && (ch === "\n" || ch === "\r")) break;
    firstLine += ch;
  }
  const count = (d: string) => {
    let n = 0;
    let q = false;
    for (const ch of firstLine) {
      if (ch === '"') q = !q;
      else if (!q && ch === d) n++;
    }
    return n;
  };
  const commas = count(",");
  const semicolons = count(";");
  const tabs = count("\t");
  if (tabs > commas && tabs > semicolons) return "\t";
  if (semicolons > commas) return ";";
  return ",";
}

export function parseCsv(input: string, delimiter?: "," | ";" | "\t"): ParsedCsv {
  const hadBom = input.charCodeAt(0) === 0xfeff;
  const text = hadBom ? input.slice(1) : input;
  const delim = delimiter ?? detectDelimiter(text);

  const rows: string[][] = [];
  const rowLines: number[] = [];
  const strayQuoteLines: number[] = [];
  let unclosedQuoteLine: number | null = null;

  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let fieldWasQuoted = false;
  let line = 1;
  let rowStartLine = 1;
  let quoteStartLine = 1;

  const endField = () => {
    row.push(field);
    field = "";
    fieldWasQuoted = false;
  };
  const endRow = () => {
    endField();
    rows.push(row);
    rowLines.push(rowStartLine);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === "\n") line++;
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      if (field.length === 0 && !fieldWasQuoted) {
        inQuotes = true;
        fieldWasQuoted = true;
        quoteStartLine = line;
      } else {
        // A quote in the middle of an unquoted field, or text after a
        // closing quote. Keep the character and remember the line.
        if (!strayQuoteLines.includes(line)) strayQuoteLines.push(line);
        field += ch;
      }
      continue;
    }

    if (ch === delim) {
      endField();
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      endRow();
      line++;
      rowStartLine = line;
      continue;
    }

    if (fieldWasQuoted && !strayQuoteLines.includes(line)) {
      // Text after the closing quote of a quoted field, e.g. "abc"def
      strayQuoteLines.push(line);
    }
    field += ch;
  }

  if (inQuotes) {
    unclosedQuoteLine = quoteStartLine;
  }

  // Last row without a trailing newline
  if (field.length > 0 || row.length > 0 || fieldWasQuoted) {
    endRow();
  }

  return {
    rows,
    rowLines,
    delimiter: delim,
    hadBom,
    unclosedQuoteLine,
    strayQuoteLines,
  };
}

export function toCsvText(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) =>
          /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell
        )
        .join(",")
    )
    .join("\r\n");
}
