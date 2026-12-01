// Customer-account domain types. Field names follow WooCommerce so migrated data maps 1:1.

export type Address = {
  first_name: string;
  last_name: string;
  company: string;
  address_1: string;
  address_2: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  phone?: string;
  email?: string;
};

export type AddressType = "billing" | "shipping";

export type Customer = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  display_name: string;
  billing: Address | null;
  shipping: Address | null;
};

export type OrderStatus = "pending" | "processing" | "on-hold" | "completed" | "cancelled" | "refunded" | "failed";

export type OrderSummary = {
  id: string;
  number: string;
  date_created: string; // ISO 8601
  status: OrderStatus;
  total: number;
  currency: string;
  item_count: number;
};

export type OrderLine = {
  name: string;
  quantity: number;
  total: number;
  /** Variation attributes, e.g. { "Plug Type": "NL8" } */
  meta: Record<string, string>;
  product_path?: string;
};

export type OrderDetail = OrderSummary & {
  lines: OrderLine[];
  subtotal: number;
  shipping_total: number;
  shipping_method: string;
  discount_total: number;
  tax_total: number;
  payment_method_title: string;
  customer_note: string;
  billing: Address;
  shipping: Address | null;
};

export type Download = {
  product_name: string;
  product_path: string;
  download_name: string;
  download_url: string;
  downloads_remaining: number | null;
  access_expires: string | null;
};

export type AccountDetails = {
  first_name: string;
  last_name: string;
  display_name: string;
  email: string;
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending payment",
  processing: "Processing",
  "on-hold": "On hold",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
  failed: "Failed",
};
