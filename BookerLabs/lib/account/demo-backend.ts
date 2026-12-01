import "server-only";
import type { AccountBackend } from "./backend";
import type { Address, Customer, OrderDetail } from "./types";

// Sample data for clicking through the account UI (ACCOUNT_BACKEND=demo).
// Log in with demo@bookerlab.com / demo. Changes live in memory only.

const DEMO_LOGIN = "demo@bookerlab.com";
const DEMO_PASSWORD = "demo";

const address: Address = {
  first_name: "Demo",
  last_name: "Customer",
  company: "",
  address_1: "100 Main Street",
  address_2: "",
  city: "Greenville",
  state: "SC",
  postcode: "29601",
  country: "US",
  phone: "555-0100",
  email: DEMO_LOGIN,
};

const customer: Customer = {
  id: "demo",
  email: DEMO_LOGIN,
  first_name: "Demo",
  last_name: "Customer",
  display_name: "Demo",
  billing: { ...address },
  shipping: { ...address, phone: undefined, email: undefined },
};

const orders: OrderDetail[] = [
  {
    id: "1001",
    number: "1001",
    date_created: "2024-11-02T15:20:00Z",
    status: "completed",
    total: 129.0,
    currency: "USD",
    item_count: 1,
    lines: [{ name: "AmpBox Cable System - NL8", quantity: 1, total: 119.0, meta: { "Plug Type": "NL8" }, product_path: "/product/ampbox/" }],
    subtotal: 119.0,
    shipping_total: 10.0,
    shipping_method: "Flat rate",
    discount_total: 0,
    tax_total: 0,
    payment_method_title: "Credit Card (Stripe)",
    customer_note: "",
    billing: { ...address },
    shipping: { ...address, phone: undefined, email: undefined },
  },
  {
    id: "1002",
    number: "1002",
    date_created: "2024-12-10T18:05:00Z",
    status: "processing",
    total: 1534.0,
    currency: "USD",
    item_count: 2,
    lines: [
      { name: "Rebellion Amplifier", quantity: 1, total: 1395.0, meta: {}, product_path: "/product/rebellion-amplifier/" },
      { name: "11-Pin to Dual 1/4\" Cable", quantity: 1, total: 99.0, meta: {}, product_path: "/product/11-pin-to-dual-1-4-cable/" },
    ],
    subtotal: 1494.0,
    shipping_total: 40.0,
    shipping_method: "UPS Ground",
    discount_total: 0,
    tax_total: 0,
    payment_method_title: "Credit Card (Stripe)",
    customer_note: "",
    billing: { ...address },
    shipping: { ...address, phone: undefined, email: undefined },
  },
];

export const demoBackend: AccountBackend = {
  async authenticate(login, password) {
    return login.trim().toLowerCase() === DEMO_LOGIN && password === DEMO_PASSWORD ? customer : null;
  },
  async getCustomer(id) {
    return id === customer.id ? customer : null;
  },
  async listOrders(id, page, perPage) {
    if (id !== customer.id) return { orders: [], totalPages: 0 };
    const sorted = [...orders].sort((a, b) => b.date_created.localeCompare(a.date_created));
    return { orders: sorted.slice((page - 1) * perPage, page * perPage), totalPages: Math.ceil(sorted.length / perPage) };
  },
  async getOrder(id, orderId) {
    return id === customer.id ? orders.find((o) => o.id === orderId) || null : null;
  },
  async listDownloads() {
    return [];
  },
  async updateAddress(id, type, value) {
    if (id === customer.id) customer[type] = value;
  },
  async updateDetails(id, details) {
    if (id === customer.id) Object.assign(customer, details);
  },
  async changePassword(id, current) {
    return id === customer.id && current === DEMO_PASSWORD;
  },
  async requestPasswordReset() {},
};
