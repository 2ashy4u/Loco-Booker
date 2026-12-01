import "server-only";
import type { AccountDetails, Address, AddressType, Customer, Download, OrderDetail, OrderSummary } from "./types";

/**
 * Everything the My Account UI needs from a data store. The UI and server actions only
 * talk to this interface, so adding a real backend means writing one class that
 * implements it (see docs/accounts-backend-plan.md and ./postgres-backend.ts).
 */
export interface AccountBackend {
  /** Verify a username/email + password. Returns null on bad credentials. */
  authenticate(login: string, password: string): Promise<Customer | null>;
  getCustomer(customerId: string): Promise<Customer | null>;
  listOrders(customerId: string, page: number, perPage: number): Promise<{ orders: OrderSummary[]; totalPages: number }>;
  /** Must return null when the order does not belong to the customer. */
  getOrder(customerId: string, orderId: string): Promise<OrderDetail | null>;
  listDownloads(customerId: string): Promise<Download[]>;
  updateAddress(customerId: string, type: AddressType, address: Address): Promise<void>;
  updateDetails(customerId: string, details: AccountDetails): Promise<void>;
  /** Returns false when the current password is wrong. */
  changePassword(customerId: string, currentPassword: string, newPassword: string): Promise<boolean>;
  /** Always resolves (never reveal whether an account exists). Sends the reset email. */
  requestPasswordReset(login: string): Promise<void>;
}

export class AccountsUnavailableError extends Error {
  constructor() {
    super("Customer accounts are not connected to a backend yet.");
  }
}

/** Used until a backend is configured: the UI renders, every call reports "unavailable". */
const unavailable: AccountBackend = {
  authenticate: async () => {
    throw new AccountsUnavailableError();
  },
  getCustomer: async () => null,
  listOrders: async () => ({ orders: [], totalPages: 0 }),
  getOrder: async () => null,
  listDownloads: async () => [],
  updateAddress: async () => {
    throw new AccountsUnavailableError();
  },
  updateDetails: async () => {
    throw new AccountsUnavailableError();
  },
  changePassword: async () => {
    throw new AccountsUnavailableError();
  },
  requestPasswordReset: async () => {
    throw new AccountsUnavailableError();
  },
};

export type BackendName = "demo" | "postgres" | "none";

export function backendName(): BackendName {
  const v = process.env.ACCOUNT_BACKEND;
  return v === "demo" || v === "postgres" ? v : "none";
}

export async function getAccountBackend(): Promise<AccountBackend> {
  switch (backendName()) {
    case "demo":
      return (await import("./demo-backend")).demoBackend;
    case "postgres":
      return (await import("./postgres-backend")).postgresBackend;
    default:
      return unavailable;
  }
}
