import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { FormError, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { StatusSelector } from "@/components/ui/StatusSelector";
import type { Guest, GuestPayload, GuestStatus } from "@/types";

interface GuestFormDialogProps {
  open: boolean;
  guest: Guest | null;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (payload: GuestPayload) => void;
}

interface FormState {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  company: string;
  job_title: string;
  status: GuestStatus;
}

const emptyForm: FormState = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  company: "",
  job_title: "",
  status: null,
};

function clean(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function GuestFormDialog({ open, guest, saving, error, onClose, onSubmit }: GuestFormDialogProps) {
  const [form, setForm] = useState<FormState>(emptyForm);

  useEffect(() => {
    if (!open) return;
    setForm(
      guest
        ? {
            first_name: guest.first_name ?? "",
            last_name: guest.last_name ?? "",
            email: guest.email ?? "",
            phone: guest.phone ?? "",
            company: guest.company ?? "",
            job_title: guest.job_title ?? "",
            status: guest.status ?? null,
          }
        : emptyForm,
    );
  }, [open, guest]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({
      first_name: clean(form.first_name),
      last_name: clean(form.last_name),
      email: clean(form.email),
      phone: clean(form.phone),
      company: clean(form.company),
      job_title: clean(form.job_title),
      status: form.status,
    });
  };

  return (
    <Modal
      open={open}
      title={guest ? "Modifier l'invité" : "Nouvel invité"}
      description="Tous les champs sont facultatifs."
      onClose={onClose}
      size="lg"
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="guest-form" loading={saving}>
            {guest ? "Enregistrer" : "Ajouter l'invité"}
          </Button>
        </>
      }
    >
      <form id="guest-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Prénom"
            optional
            value={form.first_name}
            onChange={(event) => update("first_name", event.target.value)}
            placeholder="Sami"
            autoFocus
          />
          <Input
            label="Nom"
            optional
            value={form.last_name}
            onChange={(event) => update("last_name", event.target.value)}
            placeholder="Ben Ali"
          />
          <Input
            label="Email"
            optional
            type="email"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            placeholder="sami@example.com"
          />
          <Input
            label="Téléphone"
            optional
            type="tel"
            value={form.phone}
            onChange={(event) => update("phone", event.target.value)}
            placeholder="+216 20 112 233"
          />
          <Input
            label="Société"
            optional
            value={form.company}
            onChange={(event) => update("company", event.target.value)}
            placeholder="Atlas Media"
          />
          <Input
            label="Fonction"
            optional
            value={form.job_title}
            onChange={(event) => update("job_title", event.target.value)}
            placeholder="Directeur"
          />
        </div>

        <div>
          <span className="field-label">Statut</span>
          <StatusSelector value={form.status} onChange={(value) => update("status", value)} />
          <p className="mt-1.5 text-xs text-slate-500">
            Cochez « Présent » ou « Absent ». Laissez vide si le statut n'est pas encore connu.
          </p>
        </div>

        <FormError>{error}</FormError>
      </form>
    </Modal>
  );
}
