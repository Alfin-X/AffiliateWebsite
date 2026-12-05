/**
 * Parser CSV sederhana tapi lengkap:
 * - pemisah otomatis: koma (,), titik koma (;) — Excel versi Indonesia memakai ";" — atau tab
 * - mendukung teks dalam tanda kutip, termasuk koma/baris baru di dalamnya dan "" sebagai kutip
 * - mengabaikan BOM di awal file
 */
export function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(input);

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];

    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"' && field === '') {
      inQuotes = true;
    } else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function detectDelimiter(text: string): string {
  // Lihat baris pertama di luar tanda kutip
  let firstLine = '';
  let inQuotes = false;
  for (const char of text) {
    if (char === '"') inQuotes = !inQuotes;
    if (!inQuotes && (char === '\n' || char === '\r')) break;
    firstLine += char;
  }
  const count = (d: string) => firstLine.split(d).length - 1;
  const candidates: Array<[string, number]> = [
    [';', count(';')],
    ['\t', count('\t')],
    [',', count(',')],
  ];
  candidates.sort((a, b) => b[1] - a[1]);
  return candidates[0][1] > 0 ? candidates[0][0] : ',';
}
