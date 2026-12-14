import { Mail, Pencil, Phone, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { StatusSelector } from "@/components/ui/StatusSelector";
import { guestName, initials } from "@/lib/format";
import type { Guest, GuestSourceCell, GuestStatus } from "@/types";

interface GuestTableProps {
  guests: Guest[];
  busyId: string | null;
  onEdit: (guest: Guest) => void;
  onDelete: (guest: Guest) => void;
  onStatusChange: (guest: Guest, status: GuestStatus) => void;
}

function SourceDataDetails({ cells }: { cells: GuestSourceCell[] | null }) {
  if (!cells?.length) return null;
  return (
    <details className="mt-1 text-xs">
      <summary className="w-fit cursor-pointer font-medium text-brand-600 hover:text-brand-700">
        Données originales Excel
      </summary>
      <dl className="mt-2 grid gap-x-3 gap-y-1 rounded-lg bg-slate-50 p-2 sm:grid-cols-2">
        {cells.map((cell, index) => (
          <div key={`${cell.header}-${index}`} className="min-w-0">
            <dt className="font-semibold text-slate-500">{cell.header || "Colonne sans titre"}</dt>
            <dd className="whitespace-pre-wrap break-words text-slate-700">{cell.value ?? ""}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

export function GuestTable({ guests, busyId, onEdit, onDelete, onStatusChange }: GuestTableProps) {
  return (
    <>
      {/* Desktop / tablet */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead className="table-head">
            <tr>
              <th className="px-4 py-3 font-semibold">Invité</th>
              <th className="px-4 py-3 font-semibold">Contact</th>
              <th className="px-4 py-3 font-semibold">Société</th>
              <th className="px-4 py-3 font-semibold">Fonction</th>
              <th className="px-4 py-3 font-semibold">Statut</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {guests.map((guest) => (
              <tr key={guest.id} className="transition hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                      {initials(guest.first_name, guest.last_name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800">{guestName(guest)}</p>
                      <p className="truncate text-xs text-slate-400">
                        {guest.company || guest.job_title || "Aucune information"}
                      </p>
                      <SourceDataDetails cells={guest.source_data} />
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="space-y-1 text-xs text-slate-600">
                    {guest.email ? (
                      <p className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        <span className="truncate">{guest.email}</span>
                      </p>
                    ) : null}
                    {guest.phone ? (
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {guest.phone}
                      </p>
                    ) : null}
                    {!guest.email && !guest.phone && <span className="text-slate-300">—</span>}
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">{guest.company ?? <span className="text-slate-300">—</span>}</td>
                <td className="px-4 py-3 text-slate-600">{guest.job_title ?? <span className="text-slate-300">—</span>}</td>
                <td className="px-4 py-3">
                  <StatusSelector
                    compact
                    value={guest.status}
                    disabled={busyId === guest.id}
                    onChange={(status) => onStatusChange(guest, status)}
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" aria-label="Modifier" onClick={() => onEdit(guest)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Supprimer"
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      onClick={() => onDelete(guest)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {guests.map((guest) => (
          <li key={guest.id} className="px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                  {initials(guest.first_name, guest.last_name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-800">{guestName(guest)}</p>
                  <p className="truncate text-xs text-slate-500">
                    {[guest.job_title, guest.company].filter(Boolean).join(" · ") || "Aucune information"}
                  </p>
                  <SourceDataDetails cells={guest.source_data} />
                </div>
              </div>
              <div className="flex shrink-0 gap-0.5">
                <Button variant="ghost" size="icon" aria-label="Modifier" onClick={() => onEdit(guest)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Supprimer"
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  onClick={() => onDelete(guest)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="mt-2 space-y-1 pl-13 text-xs text-slate-600">
              {guest.email && (
                <p className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {guest.email}
                </p>
              )}
              {guest.phone && (
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {guest.phone}
                </p>
              )}
            </div>

            <div className="mt-2.5">
              <StatusSelector
                compact
                value={guest.status}
                disabled={busyId === guest.id}
                onChange={(status) => onStatusChange(guest, status)}
              />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
