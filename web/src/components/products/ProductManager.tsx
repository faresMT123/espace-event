import { FileDown, FileText, Package, PackagePlus, Plus, Search, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { ProductBoard } from "@/components/products/ProductBoard";
import { ProductFormDialog } from "@/components/products/ProductFormDialog";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorBanner, LoadingBlock } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { api } from "@/lib/api";
import { exportProductsToExcel, exportProductsToPdf } from "@/lib/export";
import type { Product, ProductPayload, ProductStatus } from "@/types";

interface ProductManagerProps {
  eventId: string;
  eventName: string;
  onChanged: () => void;
}

export function ProductManager({ eventId, eventName, onChanged }: ProductManagerProps) {
  const { notify } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 250);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyStatusId, setBusyStatusId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProducts(await api.products.list(eventId, debouncedSearch));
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

  const openEdit = (product: Product) => {
    setEditing(product);
    setFormError(null);
    setDialogOpen(true);
  };

  const submit = async (payload: ProductPayload) => {
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        const updated = await api.products.update(editing.id, payload);
        setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
        notify("Produit mis à jour.");
      } else {
        await api.products.create(eventId, payload);
        notify("Produit ajouté.");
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

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.products.remove(pendingDelete.id);
      setProducts((current) => current.filter((item) => item.id !== pendingDelete.id));
      notify("Produit supprimé.");
      setPendingDelete(null);
      onChanged();
    } catch (issue) {
      notify(issue instanceof Error ? issue.message : "Suppression impossible.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const changeStatus = async (product: Product, status: ProductStatus) => {
    setBusyStatusId(product.id);
    try {
      const updated = await api.products.update(product.id, { status });
      setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (issue) {
      notify(issue instanceof Error ? issue.message : "Mise à jour du statut impossible.", "error");
    } finally {
      setBusyStatusId(null);
    }
  };

  const exportPdf = async () => {
    try {
      await exportProductsToPdf(eventName, products);
    } catch {
      notify("Export PDF impossible.", "error");
    }
  };

  const totalQuantity = products.reduce((sum, product) => sum + product.quantity, 0);
  const filtered = debouncedSearch.trim().length > 0;

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Package className="h-4.5 w-4.5 text-brand-600" />
            Produits de l'événement
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {products.length} produit{products.length > 1 ? "s" : ""} · {totalQuantity} unité
            {totalQuantity > 1 ? "s" : ""} au total
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex gap-2">
            <Button
              onClick={() => exportProductsToExcel(eventName, products)}
              size="sm"
              variant="secondary"
              disabled={products.length === 0}
              className="flex-1 sm:flex-none"
            >
              <FileDown className="h-4 w-4" />
              Exporter Excel
            </Button>
            <Button
              onClick={() => void exportPdf()}
              size="sm"
              variant="secondary"
              disabled={products.length === 0}
              className="flex-1 sm:flex-none"
            >
              <FileText className="h-4 w-4" />
              Exporter PDF
            </Button>
          </div>
          <Button onClick={openCreate} size="sm" variant="secondary" className="w-full sm:w-auto">
            <PackagePlus className="h-4 w-4" />
            Ajouter un produit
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
            placeholder="Rechercher un produit ou une société…"
            aria-label="Rechercher un produit"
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
        <LoadingBlock label="Chargement des produits…" />
      ) : products.length === 0 ? (
        <EmptyState
          icon={PackagePlus}
          title={filtered ? "Aucun résultat" : "Aucun produit pour le moment"}
          message={
            filtered
              ? "Aucun produit ne correspond à cette recherche."
              : "Ajoutez les produits nécessaires à cet événement : chaises, fleurs, boissons…"
          }
          action={
            filtered ? (
              <Button variant="secondary" size="sm" onClick={() => setSearch("")}>
                Effacer la recherche
              </Button>
            ) : (
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Ajouter un produit
              </Button>
            )
          }
        />
      ) : (
        <ProductBoard
          products={products}
          onEdit={openEdit}
          onDelete={setPendingDelete}
          busyStatusId={busyStatusId}
          onStatusChange={(product, status) => void changeStatus(product, status)}
        />
      )}

      <ProductFormDialog
        open={dialogOpen}
        product={editing}
        saving={saving}
        error={formError}
        onClose={() => setDialogOpen(false)}
        onSubmit={(payload) => void submit(payload)}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Supprimer ce produit ?"
        message={
          pendingDelete
            ? `« ${pendingDelete.name} » sera retiré de la liste des produits. Cette action est définitive.`
            : ""
        }
        loading={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
}
