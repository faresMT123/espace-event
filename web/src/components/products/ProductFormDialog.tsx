import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { FormError, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import type { Product, ProductPayload } from "@/types";

interface ProductFormDialogProps {
  open: boolean;
  product: Product | null;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (payload: ProductPayload) => void;
}

export function ProductFormDialog({ open, product, saving, error, onClose, onSubmit }: ProductFormDialogProps) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [company, setCompany] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(product?.name ?? "");
    setQuantity(String(product?.quantity ?? 1));
    setCompany(product?.company ?? "");
    setLocalError(null);
  }, [open, product]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setLocalError("Le nom du produit est obligatoire.");
      return;
    }
    const parsedQuantity = Number.parseInt(quantity, 10);
    if (Number.isNaN(parsedQuantity) || parsedQuantity < 0) {
      setLocalError("La quantité doit être un nombre positif.");
      return;
    }
    setLocalError(null);
    onSubmit({
      name: name.trim(),
      quantity: parsedQuantity,
      company: company.trim() ? company.trim() : null,
    });
  };

  return (
    <Modal
      open={open}
      title={product ? "Modifier le produit" : "Nouveau produit"}
      description="Nom, quantité et société du produit."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="product-form" loading={saving}>
            {product ? "Enregistrer" : "Ajouter le produit"}
          </Button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nom du produit"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Chaises dorées"
          autoFocus
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Quantité"
            required
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
          <Input
            label="Société du produit"
            optional
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            placeholder="Location Fête"
          />
        </div>
        <FormError>{localError ?? error}</FormError>
      </form>
    </Modal>
  );
}
