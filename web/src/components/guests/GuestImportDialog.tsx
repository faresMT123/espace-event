import { FileSpreadsheet, Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui/Button";
import { FormError } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api";
import { parseGuestWorkbook } from "@/lib/guestExcel";
import type { GuestImportRow } from "@/types";

interface GuestImportDialogProps {
  open: boolean;
  eventId: string;
  onClose: () => void;
  onImported: (count: number) => void;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export function GuestImportDialog({ open, eventId, onClose, onImported }: GuestImportDialogProps) {
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<GuestImportRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const selectFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    setRows([]);
    setFileName(file?.name ?? "");
    setError(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setError("Sélectionnez un fichier Excel au format .xlsx.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Le fichier ne doit pas dépasser 10 Mo.");
      return;
    }
    try {
      setRows(await parseGuestWorkbook(await file.arrayBuffer()));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Lecture du fichier impossible.");
    }
  };

  const importFile = async () => {
    if (!rows.length) return;
    setImporting(true);
    setError(null);
    try {
      const result = await api.guests.import(eventId, rows);
      onImported(result.imported_count);
      onClose();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Import impossible.");
    } finally {
      setImporting(false);
    }
  };

  const headers = rows[0]?.source_data.map((cell) => cell.header || "Colonne sans titre") ?? [];

  return (
    <Modal
      open={open}
      title="Importer des invités depuis Excel"
      description="Les réponses sont ajoutées à cet événement sans fusionner les doublons. Toutes les colonnes d’origine sont conservées."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose}>
            Annuler
          </Button>
          <Button type="button" loading={importing} disabled={!rows.length} onClick={() => void importFile()}>
            <Upload className="h-4 w-4" />
            Importer {rows.length ? `${rows.length} réponse${rows.length > 1 ? "s" : ""}` : ""}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-slate-200 px-4 py-8 text-center transition hover:border-brand-400 hover:bg-brand-50/40">
          <FileSpreadsheet className="h-8 w-8 text-brand-600" />
          <span className="text-sm font-semibold text-slate-800">
            {fileName || "Choisir un fichier Excel .xlsx"}
          </span>
          <span className="text-xs text-slate-500">Maximum 10 Mo · première feuille du classeur</span>
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            onChange={(event) => void selectFile(event)}
          />
        </label>

        {rows.length > 0 && (
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-800">
              {rows.length} réponse{rows.length > 1 ? "s" : ""} détectée{rows.length > 1 ? "s" : ""}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Colonnes conservées : {headers.join(" · ")}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              La réponse RSVP reste une donnée du fichier; le statut de présence sera laissé inchangé.
            </p>
          </div>
        )}

        <FormError>{error}</FormError>
      </div>
    </Modal>
  );
}
