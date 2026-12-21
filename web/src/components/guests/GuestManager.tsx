import { FileDown, FileSpreadsheet, FileText, Plus, Search, UserPlus, Users, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { GuestFormDialog } from "@/components/guests/GuestFormDialog";
import { GuestImportDialog } from "@/components/guests/GuestImportDialog";
import { GuestTable } from "@/components/guests/GuestTable";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorBanner, LoadingBlock } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { api } from "@/lib/api";
import { exportGuestsToExcel, exportGuestsToPdf } from "@/lib/export";
import { guestName } from "@/lib/format";
import type { Guest, GuestPayload, GuestStatus } from "@/types";

interface GuestManagerProps {
  eventId: string;
  eventName: string;
  onChanged: () => void;
}

export function GuestManager({ eventId, eventName, onChanged }: GuestManagerProps) {
  const { notify } = useToast();

  const [guests, setGuests] = useState<Guest[]>([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 250);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<Guest | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [pendingDelete, setPendingDelete] = useState<Guest | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setGuests(await api.guests.list(eventId, debouncedSearch));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Chargement impossible.");
    } finally {
      setLoading(false);
    }
  }, [eventId, debouncedSearch]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (guest: Guest) => {
    setEditing(guest);
    setFormError(null);
    setDialogOpen(true);
  };

  const submit = async (payload: GuestPayload) => {
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        const updated = await api.guests.update(editing.id, payload);
        setGuests((current) => current.map((item) => (item.id === updated.id ? updated : item)));
        notify("Invité mis à jour.");
      } else {
        await api.guests.create(eventId, payload);
        notify("Invité ajouté.");
        await load();
      }
      setDialogOpen(false);
      onChanged();
    } catch (issue) {
      setFormError(issue instanceof Error ? issue.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (guest: Guest, status: GuestStatus) => {
    setBusyId(guest.id);
    try {
      const updated = await api.guests.update(guest.id, { status });
      setGuests((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      onChanged();
    } catch (issue) {
      notify(issue instanceof Error ? issue.message : "Mise à jour impossible.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.guests.remove(pendingDelete.id);
      setGuests((current) => current.filter((item) => item.id !== pendingDelete.id));
      notify("Invité supprimé.");
      setPendingDelete(null);
      onChanged();
    } catch (issue) {
      notify(issue instanceof Error ? issue.message : "Suppression impossible.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const exportPdf = async () => {
    try {
      await exportGuestsToPdf(eventName, guests);
    } catch {
      notify("Export PDF impossible.", "error");
    }
  };

  const filtered = debouncedSearch.trim().length > 0;

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Users className="h-4.5 w-4.5 text-brand-600" />
            Liste des invités
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {guests.length} invité{guests.length > 1 ? "s" : ""}
            {filtered ? " trouvé(s)" : ""} · tous les champs sont facultatifs
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => exportGuestsToExcel(eventName, guests)}
              size="sm"
              disabled={guests.length === 0}
              className="flex-1 sm:flex-none"
            >
              <FileDown className="h-4 w-4" />
              Exporter Excel
            </Button>
            <Button
              variant="secondary"
              onClick={() => void exportPdf()}
              size="sm"
              disabled={guests.length === 0}
              className="flex-1 sm:flex-none"
            >
              <FileText className="h-4 w-4" />
              Exporter PDF
            </Button>
          </div>
          <Button
            variant="secondary"
            onClick={() => setImportOpen(true)}
            size="sm"
            className="w-full sm:w-auto"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Importer Excel
          </Button>
          <Button onClick={openCreate} size="sm" className="w-full sm:w-auto">
            <UserPlus className="h-4 w-4" />
            Ajouter un invité
          </Button>
        </div>
      </div>

      <div className="border-b border-slate-100 p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher par nom, prénom, société ou fonction…"
            aria-label="Rechercher un invité"
            className="input pl-9 pr-9"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Effacer la recherche"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {error ? (
        <div className="p-4 sm:p-5">
          <ErrorBanner message={error} onRetry={() => void load()} />
        </div>
      ) : loading ? (
        <LoadingBlock label="Chargement des invités…" />
      ) : guests.length === 0 ? (
        <EmptyState
          icon={Plus}
          title={filtered ? "Aucun résultat" : "Aucun invité pour le moment"}
          message={
            filtered
              ? "Aucun invité ne correspond à cette recherche. Essayez un autre mot."
              : "Ajoutez le premier invité de cet événement."
          }
          action={
            filtered ? (
              <Button variant="secondary" size="sm" onClick={() => setSearch("")}>
                Effacer la recherche
              </Button>
            ) : (
              <Button size="sm" onClick={openCreate}>
                <UserPlus className="h-4 w-4" />
                Ajouter un invité
              </Button>
            )
          }
        />
      ) : (
        <GuestTable
          guests={guests}
          busyId={busyId}
          onEdit={openEdit}
          onDelete={setPendingDelete}
          onStatusChange={(guest, status) => void changeStatus(guest, status)}
        />
      )}

      <GuestFormDialog
        open={dialogOpen}
        guest={editing}
        saving={saving}
        error={formError}
        onClose={() => setDialogOpen(false)}
        onSubmit={(payload) => void submit(payload)}
      />

      <GuestImportDialog
        open={importOpen}
        eventId={eventId}
        onClose={() => setImportOpen(false)}
        onImported={(count) => {
          void load();
          onChanged();
          notify(`${count} réponse${count > 1 ? "s" : ""} importée${count > 1 ? "s" : ""}.`);
        }}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Supprimer cet invité ?"
        message={
          pendingDelete
            ? `« ${guestName(pendingDelete)} » sera retiré de la liste. Cette action est définitive.`
            : ""
        }
        loading={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
}
