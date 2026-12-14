import { Unzip, UnzipInflate, UnzipPassThrough } from "fflate";

import type { GuestImportRow, GuestSourceCell } from "@/types";

const MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const MAX_UNCOMPRESSED_SIZE = 20 * 1024 * 1024;
const MAX_ROWS = 2000;
const MAX_COLUMNS = 100;

function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function parseXml(bytes: Uint8Array, name: string): XMLDocument {
  const document = new DOMParser().parseFromString(new TextDecoder().decode(bytes), "application/xml");
  if (document.getElementsByTagName("parsererror").length) {
    throw new Error(`Le classeur Excel est endommagé (${name}).`);
  }
  return document;
}

function unzipWorkbook(buffer: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  return new Promise((resolve, reject) => {
    const files = new Map<string, Uint8Array>();
    let totalSize = 0;
    let failure: Error | null = null;
    const wanted = new Set([
      "xl/workbook.xml",
      "xl/_rels/workbook.xml.rels",
      "xl/sharedStrings.xml",
      "xl/styles.xml",
    ]);
    const unzipper = new Unzip((file) => {
      if (!wanted.has(file.name) && !/^xl\/worksheets\/sheet\d+\.xml$/.test(file.name)) return;
      if ((file.originalSize ?? 0) > MAX_UNCOMPRESSED_SIZE) {
        failure = new Error("Le classeur Excel décompressé est trop volumineux.");
        return;
      }

      const chunks: Uint8Array[] = [];
      let fileSize = 0;
      file.ondata = (error, chunk, final) => {
        if (error) {
          failure = new Error("Impossible de décompresser le classeur Excel.");
          return;
        }
        fileSize += chunk.length;
        totalSize += chunk.length;
        if (fileSize > MAX_UNCOMPRESSED_SIZE || totalSize > MAX_UNCOMPRESSED_SIZE) {
          failure = new Error("Le classeur Excel décompressé est trop volumineux.");
          file.terminate();
          return;
        }
        chunks.push(chunk.slice());
        if (final) {
          const contents = new Uint8Array(fileSize);
          let offset = 0;
          for (const part of chunks) {
            contents.set(part, offset);
            offset += part.length;
          }
          files.set(file.name, contents);
        }
      };
      file.start();
    });
    unzipper.register(UnzipInflate);
    unzipper.register(UnzipPassThrough);

    try {
      const bytes = new Uint8Array(buffer);
      const chunkSize = 64 * 1024;
      for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        unzipper.push(bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)), offset + chunkSize >= bytes.length);
        if (failure) throw failure;
      }
      resolve(files);
    } catch (issue) {
      reject(issue instanceof Error ? issue : new Error("Lecture du classeur Excel impossible."));
    }
  });
}

function columnIndex(reference: string): number {
  const letters = reference.match(/^[A-Z]+/i)?.[0].toUpperCase() ?? "";
  let index = 0;
  for (const letter of letters) index = index * 26 + letter.charCodeAt(0) - 64;
  return index - 1;
}

function readSharedStrings(document: XMLDocument | undefined): string[] {
  if (!document) return [];
  return Array.from(document.getElementsByTagNameNS(MAIN_NS, "si"), (item) =>
    Array.from(item.getElementsByTagNameNS(MAIN_NS, "t"), (text) => text.textContent ?? "").join(""),
  );
}

interface ExcelStyles {
  formatCodes: string[];
  formatIds: number[];
  dateFormatIds: Set<number>;
}

function readStyles(document: XMLDocument | undefined): ExcelStyles {
  if (!document) return { formatCodes: [], formatIds: [], dateFormatIds: new Set() };
  const customFormats = new Map<number, string>();
  for (const format of Array.from(document.getElementsByTagNameNS(MAIN_NS, "numFmt"))) {
    customFormats.set(Number(format.getAttribute("numFmtId")), format.getAttribute("formatCode") ?? "");
  }
  const cellFormats = document.getElementsByTagNameNS(MAIN_NS, "cellXfs")[0];
  const formatIds = cellFormats
    ? Array.from(cellFormats.getElementsByTagNameNS(MAIN_NS, "xf"), (format) =>
        Number(format.getAttribute("numFmtId") ?? 0),
      )
    : [];
  const formatCodes = formatIds.map((id) => customFormats.get(id) ?? "");
  const dateFormatIds = new Set<number>([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);
  for (const id of customFormats.keys()) {
    const format = customFormats.get(id) ?? "";
    const normalized = format.replace(/"[^"]*"|\\.|_.|\*./g, "").toLowerCase();
    if (/[yd]/.test(normalized) || (/h/.test(normalized) && /m/.test(normalized))) {
      dateFormatIds.add(id);
    }
  }
  return { formatCodes, formatIds, dateFormatIds };
}

function formatExcelDate(value: string, format: string): string {
  const serial = Number(value);
  if (!Number.isFinite(serial)) return value;
  const date = new Date(Date.UTC(1899, 11, 30) + serial * 86_400_000);
  if (Number.isNaN(date.getTime())) return value;
  const parts = {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    second: date.getUTCSeconds(),
  };
  const twelveHour = /AM\/PM|A\/P/i.test(format);
  const hour = twelveHour ? parts.hour % 12 || 12 : parts.hour;
  return format.replace(/AM\/PM|A\/P|yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|s/gi, (token, offset: number) => {
    const lower = token.toLowerCase();
    if (lower === "am/pm" || lower === "a/p") return parts.hour < 12 ? "AM" : "PM";
    if (lower.startsWith("y")) {
      return lower.length === 2 ? String(parts.year).slice(-2).padStart(2, "0") : String(parts.year);
    }
    if (lower.startsWith("d")) return String(parts.day).padStart(lower.length > 1 ? 2 : 1, "0");
    if (lower.startsWith("h")) return String(hour).padStart(lower.length > 1 ? 2 : 1, "0");
    if (lower.startsWith("s")) return String(parts.second).padStart(lower.length > 1 ? 2 : 1, "0");
    const preceding = format.slice(0, offset);
    const following = format.slice(offset + token.length);
    const isMinute = /h/i.test(preceding) || /s/i.test(following);
    const component = isMinute ? parts.minute : parts.month;
    return String(component).padStart(lower.length > 1 ? 2 : 1, "0");
  });
}

function readCell(
  cell: Element,
  sharedStrings: string[],
  styles: ExcelStyles,
): string {
  const type = cell.getAttribute("t");
  const valueElement = cell.getElementsByTagNameNS(MAIN_NS, "v")[0];
  const inlineText = cell.getElementsByTagNameNS(MAIN_NS, "is")[0];
  if (type === "inlineStr" && inlineText) {
    return Array.from(inlineText.getElementsByTagNameNS(MAIN_NS, "t"), (item) => item.textContent ?? "").join("");
  }
  const value = valueElement?.textContent ?? "";
  if (type === "s") return sharedStrings[Number(value)] ?? "";
  if (type === "str" || type === "e" || type === "b") return value;
  const styleId = Number(cell.getAttribute("s") ?? 0);
  const formatId = styles.formatIds[styleId] ?? 0;
  if (!styles.dateFormatIds.has(formatId)) return value;
  const format = styles.formatCodes[styleId] || "m/d/yy";
  return formatExcelDate(value, format);
}

function worksheetRows(
  document: XMLDocument,
  sharedStrings: string[],
  styles: ExcelStyles,
): string[][] {
  const sheetData = document.getElementsByTagNameNS(MAIN_NS, "sheetData")[0];
  if (!sheetData) return [];
  return Array.from(sheetData.getElementsByTagNameNS(MAIN_NS, "row"), (row) => {
    const cells = new Map<number, string>();
    let width = 0;
    for (const cell of Array.from(row.getElementsByTagNameNS(MAIN_NS, "c"))) {
      const index = columnIndex(cell.getAttribute("r") ?? "");
      if (index < 0) continue;
      cells.set(index, readCell(cell, sharedStrings, styles));
      width = Math.max(width, index + 1);
    }
    return Array.from({ length: width }, (_, index) => cells.get(index) ?? "");
  });
}

function sheetPath(files: Map<string, Uint8Array>): string {
  const workbookBytes = files.get("xl/workbook.xml");
  const relationshipsBytes = files.get("xl/_rels/workbook.xml.rels");
  if (!workbookBytes || !relationshipsBytes) throw new Error("Ce fichier n’est pas un classeur Excel valide.");
  const workbook = parseXml(workbookBytes, "workbook.xml");
  const relationships = parseXml(relationshipsBytes, "workbook.xml.rels");
  const firstSheet = workbook.getElementsByTagNameNS(MAIN_NS, "sheet")[0];
  const relationshipId = firstSheet?.getAttributeNS(REL_NS, "id");
  if (!relationshipId) throw new Error("Le classeur ne contient aucune feuille.");
  const relationship = Array.from(relationships.getElementsByTagName("Relationship")).find(
    (item) => item.getAttribute("Id") === relationshipId,
  );
  const target = relationship?.getAttribute("Target")?.replace(/\\/g, "/");
  if (!target || target.includes("..")) throw new Error("Le chemin de la première feuille est invalide.");
  const path = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
  if (!path.startsWith("xl/worksheets/") || !path.endsWith(".xml")) {
    throw new Error("La première feuille du classeur est invalide.");
  }
  return path;
}

function valueAt(row: string[], index: number): string | null {
  if (index < 0) return null;
  const value = row[index] ?? "";
  return value === "" ? null : value;
}

export async function parseGuestWorkbook(buffer: ArrayBuffer): Promise<GuestImportRow[]> {
  const files = await unzipWorkbook(buffer);
  const path = sheetPath(files);
  const sheetBytes = files.get(path);
  if (!sheetBytes) throw new Error("La première feuille du classeur est introuvable.");

  const sharedStringsBytes = files.get("xl/sharedStrings.xml");
  const stylesBytes = files.get("xl/styles.xml");
  const matrix = worksheetRows(
    parseXml(sheetBytes, "feuille"),
    readSharedStrings(sharedStringsBytes ? parseXml(sharedStringsBytes, "sharedStrings.xml") : undefined),
    readStyles(stylesBytes ? parseXml(stylesBytes, "styles.xml") : undefined),
  );
  if (matrix.length < 2) throw new Error("La feuille ne contient aucune ligne de réponse.");

  const headers = matrix[0].map((value) => String(value ?? ""));
  const normalized = headers.map(normalizeHeader);
  const findColumn = (predicate: (header: string) => boolean) => normalized.findIndex(predicate);
  const combinedName = findColumn(
    (header) =>
      (header.includes("nom") && header.includes("prenom")) ||
      header.includes("full name") ||
      header.includes("name and surname"),
  );
  const firstName = findColumn((header) => header === "prenom" || header === "first name");
  const lastName = findColumn((header) => header === "nom" || header === "last name" || header === "surname");
  const email = findColumn((header) => header === "email" || header.includes("courriel"));
  const phone = findColumn((header) => header.includes("telephone") || header.includes("phone"));
  const company = findColumn(
    (header) => header.includes("entreprise") || header.includes("company") || header.includes("societe"),
  );
  const jobTitle = findColumn((header) => header.includes("fonction") || header.includes("job title"));

  if ([combinedName, firstName, lastName, email, phone, company].every((index) => index < 0)) {
    throw new Error("Aucune colonne d’identité reconnue (nom, e-mail, entreprise ou téléphone).");
  }
  if (headers.length > MAX_COLUMNS) throw new Error(`La feuille dépasse la limite de ${MAX_COLUMNS} colonnes.`);

  const rows: GuestImportRow[] = [];
  for (const cells of matrix.slice(1)) {
    if (cells.every((cell) => cell === "")) continue;
    const source_data: GuestSourceCell[] = headers.map((header, index) => ({
      header,
      value: valueAt(cells, index),
    }));
    const fullName = valueAt(cells, combinedName);
    rows.push({
      first_name: fullName ?? valueAt(cells, firstName),
      last_name: fullName ? null : valueAt(cells, lastName),
      email: valueAt(cells, email),
      phone: valueAt(cells, phone),
      company: valueAt(cells, company),
      job_title: valueAt(cells, jobTitle),
      source_data,
    });
    if (rows.length > MAX_ROWS) throw new Error(`La feuille dépasse la limite de ${MAX_ROWS} réponses.`);
  }

  if (rows.length === 0) throw new Error("La feuille ne contient aucune réponse à importer.");
  return rows;
}
