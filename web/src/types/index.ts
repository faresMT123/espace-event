export type GuestStatus = "present" | "absent" | null;

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  auth_provider: string;
}

export interface EventItem {
  id: string;
  name: string;
  location: string | null;
  description: string | null;
  event_date: string | null;
  created_at: string;
  guest_count: number;
  present_count: number;
  absent_count: number;
  product_count: number;
}

export interface Guest {
  id: string;
  event_id: string;
  last_name: string | null;
  first_name: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  job_title: string | null;
  status: GuestStatus;
  created_at: string;
  source_data: GuestSourceCell[] | null;
}

export interface GuestSourceCell {
  header: string;
  value: string | null;
}

export interface GuestImportRow {
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  job_title: string | null;
  source_data: GuestSourceCell[];
}

export interface Product {
  id: string;
  event_id: string;
  name: string;
  quantity: number;
  company: string | null;
  description: string | null;
  price: number | null;
  status: ProductStatus;
  created_at: string;
}

export type ProductStatus = "discussion" | "in_progress" | "production_done" | "delivered";

export interface EventPayload {
  name: string;
  location?: string | null;
  description?: string | null;
  event_date?: string | null;
}

export interface GuestPayload {
  last_name?: string | null;
  first_name?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  job_title?: string | null;
  status?: GuestStatus;
}

export interface ProductPayload {
  name: string;
  quantity: number;
  company?: string | null;
  description?: string | null;
  price?: number | null;
  status?: ProductStatus;
}
