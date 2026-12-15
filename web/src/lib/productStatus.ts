import type { ProductStatus } from "@/types";

export const PRODUCT_STATUSES: ProductStatus[] = ["discussion", "in_progress", "production_done", "delivered"];

interface ProductStatusMeta {
  label: string;
  column: string;
  header: string;
  dot: string;
}

/** Labels and colours of the four production steps. */
export const productStatusMeta: Record<ProductStatus, ProductStatusMeta> = {
  discussion: {
    label: "En discussion",
    column: "border-sky-200 bg-sky-50/60",
    header: "border-sky-200 bg-sky-100/70 text-sky-800",
    dot: "bg-sky-500",
  },
  in_progress: {
    label: "En cours de production",
    column: "border-amber-200 bg-amber-50/60",
    header: "border-amber-200 bg-amber-100/70 text-amber-800",
    dot: "bg-amber-500",
  },
  production_done: {
    label: "Production terminée",
    column: "border-brand-200 bg-brand-50/60",
    header: "border-brand-200 bg-brand-100/70 text-brand-800",
    dot: "bg-brand-500",
  },
  delivered: {
    label: "Livrée à nous",
    column: "border-emerald-200 bg-emerald-50/60",
    header: "border-emerald-200 bg-emerald-100/70 text-emerald-800",
    dot: "bg-emerald-500",
  },
};
