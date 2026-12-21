import { strToU8, zipSync } from "fflate";

import { formatPrice } from "@/lib/format";
import { productStatusMeta } from "@/lib/productStatus";
import type { Guest, Product } from "@/types";

type CellValue = string | number | null | undefined;

interface ExportColumn<T> {
  header: string;
  width: number;
  value: (row: T) => CellValue;
}

function cleanText(value: string): string {
  // Remove characters that classic PDF fonts cannot show and keep normal spaces.
  return value
    .replace(/[\u202f\u00a0]/g, " ")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
}

function slugify(value: string): string {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "evenement";
}

function columnLetter(index: number): string {
  let result = "";
  let current = index + 1;
  while (current > 0) {
    const remainder = (current - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    current = Math.floor((current - 1) / 26);
  }
  return result;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG_REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

function buildXlsx<T>(sheetName: string, columns: ExportColumn<T>[], rows: T[]): Uint8Array {
  const cols = columns
    .map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`)
    .join("");

  const headerCells = columns
    .map(
      (column, index) =>
        `<c r="${columnLetter(index)}1" s="1" t="inlineStr"><is><t xml:space="preserve">${escapeXml(
          cleanText(column.header),
        )}</t></is></c>`,
    )
    .join("");
  const headerRow = `<row r="1">${headerCells}</row>`;

  const bodyRows = rows
    .map((row, rowIndex) => {
      const rowNumber = rowIndex + 2;
      const cells = columns
        .map((column, colIndex) => {
          const raw = column.value(row);
          if (raw == null || raw === "") return "";
          const ref = `${columnLetter(colIndex)}${rowNumber}`;
          if (typeof raw === "number" && Number.isFinite(raw)) {
            return `<c r="${ref}"><v>${raw}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(
            cleanText(String(raw)),
          )}</t></is></c>`;
        })
        .join("");
      return `<row r="${rowNumber}">${cells}</row>`;
    })
    .join("");

  const lastColumn = columnLetter(Math.max(columns.length - 1, 0));
  const lastRow = rows.length + 1;
  const dimension = columns.length ? `A1:${lastColumn}${lastRow}` : "A1";

  const sheetXml =
    `${XML_HEADER}<worksheet xmlns="${MAIN_NS}">` +
    `<dimension ref="${dimension}"/>` +
    (cols ? `<cols>${cols}</cols>` : "") +
    `<sheetData>${headerRow}${bodyRows}</sheetData>` +
    `</worksheet>`;

  const workbookXml =
    `${XML_HEADER}<workbook xmlns="${MAIN_NS}" xmlns:r="${REL_NS}">` +
    `<sheets><sheet name="${escapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`;

  const workbookRelsXml =
    `${XML_HEADER}<Relationships xmlns="${PKG_REL_NS}">` +
    `<Relationship Id="rId1" Type="${REL_NS}/worksheet" Target="worksheets/sheet1.xml"/>` +
    `<Relationship Id="rId2" Type="${REL_NS}/styles" Target="styles.xml"/>` +
    `</Relationships>`;

  const rootRelsXml =
    `${XML_HEADER}<Relationships xmlns="${PKG_REL_NS}">` +
    `<Relationship Id="rId1" Type="${REL_NS}/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`;

  const contentTypesXml =
    `${XML_HEADER}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
    `</Types>`;

  const stylesXml =
    `${XML_HEADER}<styleSheet xmlns="${MAIN_NS}">` +
    `<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>` +
    `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>` +
    `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
    `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>` +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
    `</styleSheet>`;

  return zipSync(
    {
      "[Content_Types].xml": strToU8(contentTypesXml),
      "_rels/.rels": strToU8(rootRelsXml),
      "xl/workbook.xml": strToU8(workbookXml),
      "xl/_rels/workbook.xml.rels": strToU8(workbookRelsXml),
      "xl/styles.xml": strToU8(stylesXml),
      "xl/worksheets/sheet1.xml": strToU8(sheetXml),
    },
    { level: 6 },
  );
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function downloadPdf<T>(
  filename: string,
  title: string,
  subtitle: string,
  columns: ExportColumn<T>[],
  rows: T[],
): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(cleanText(title), 32, 38);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(cleanText(subtitle), 32, 54);
  doc.setTextColor(0);

  autoTable(doc, {
    startY: 68,
    head: [columns.map((column) => cleanText(column.header))],
    body: rows.map((row) =>
      columns.map((column) => {
        const value = column.value(row);
        return value == null ? "" : cleanText(String(value));
      }),
    ),
    margin: { left: 32, right: 32, top: 40, bottom: 36 },
    styles: { font: "helvetica", fontSize: 9, cellPadding: 5, overflow: "linebreak" },
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [246, 248, 252] },
    didDrawPage: () => {
      const pageNumber = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(130);
      doc.text(`Page ${pageNumber}`, pageWidth - 32, doc.internal.pageSize.getHeight() - 18, {
        align: "right",
      });
      doc.setTextColor(0);
    },
  });

  doc.save(filename);
}

function guestExportColumns(): ExportColumn<Guest>[] {
  return [
    { header: "Nom", width: 20, value: (guest) => guest.last_name ?? "" },
    { header: "Prénom", width: 20, value: (guest) => guest.first_name ?? "" },
    { header: "Email", width: 30, value: (guest) => guest.email ?? "" },
    { header: "Téléphone", width: 18, value: (guest) => guest.phone ?? "" },
    { header: "Société", width: 24, value: (guest) => guest.company ?? "" },
    { header: "Fonction", width: 24, value: (guest) => guest.job_title ?? "" },
    {
      header: "Statut",
      width: 14,
      value: (guest) =>
        guest.status === "present" ? "Présent" : guest.status === "absent" ? "Absent" : "Non répondu",
    },
  ];
}

export function exportGuestsToExcel(eventName: string, guests: Guest[]): void {
  const columns = guestExportColumns();
  const data = buildXlsx("Invités", columns, guests);
  downloadBlob(new Blob([data], { type: XLSX_MIME }), `invites-${slugify(eventName)}.xlsx`);
}

export async function exportGuestsToPdf(eventName: string, guests: Guest[]): Promise<void> {
  const columns = guestExportColumns();
  const subtitle = `${guests.length} invité${guests.length > 1 ? "s" : ""} - ${new Date().toLocaleDateString("fr-FR")}`;
  await downloadPdf(`invites-${slugify(eventName)}.pdf`, `Invités - ${eventName}`, subtitle, columns, guests);
}

function productExportColumns(): ExportColumn<Product>[] {
  return [
    { header: "Nom", width: 24, value: (product) => product.name },
    { header: "Quantité", width: 10, value: (product) => product.quantity },
    { header: "Société", width: 24, value: (product) => product.company ?? "" },
    {
      header: "Prix (DT)",
      width: 14,
      value: (product) => (product.price != null ? product.price : ""),
    },
    { header: "Étape", width: 24, value: (product) => productStatusMeta[product.status].label },
    { header: "Description", width: 40, value: (product) => product.description ?? "" },
  ];
}

function productPdfColumns(): ExportColumn<Product>[] {
  return productExportColumns().map((column) =>
    column.header === "Prix (DT)"
      ? { ...column, value: (product) => (product.price != null ? formatPrice(product.price) : "") }
      : column,
  );
}

export function exportProductsToExcel(eventName: string, products: Product[]): void {
  const columns = productExportColumns();
  const data = buildXlsx("Produits", columns, products);
  downloadBlob(new Blob([data], { type: XLSX_MIME }), `produits-${slugify(eventName)}.xlsx`);
}

export async function exportProductsToPdf(eventName: string, products: Product[]): Promise<void> {
  const columns = productPdfColumns();
  const subtitle = `${products.length} produit${products.length > 1 ? "s" : ""} - ${new Date().toLocaleDateString("fr-FR")}`;
  await downloadPdf(`produits-${slugify(eventName)}.pdf`, `Produits - ${eventName}`, subtitle, columns, products);
}
