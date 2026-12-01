"use server";

import { redirect } from "next/navigation";
import { AccountsUnavailableError, getAccountBackend } from "@/lib/account/backend";
import { createSession, destroySession, getSessionCustomerId } from "@/lib/account/session";
import type { Address, AddressType } from "@/lib/account/types";
import { EMAIL_RE } from "@/lib/forms";

export type FormState = { error?: string; success?: string };

const UNAVAILABLE =
  "Customer accounts are not available yet. For help with an order, please email Info@BookerLAB.com.";

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);

async function requireCustomer() {
  const id = await getSessionCustomerId();
  if (!id) redirect("/my-account/");
  return id;
}

type Guarded<T> = { ok: true; value: T } | { ok: false; state: FormState };

async function guard<T>(fn: () => Promise<T>): Promise<Guarded<T>> {
  try {
    return { ok: true, value: await fn() };
  } catch (e) {
    if (e instanceof AccountsUnavailableError) return { ok: false, state: { error: UNAVAILABLE } };
    console.error("account action failed:", e instanceof Error ? e.message : e);
    return { ok: false, state: { error: "Something went wrong. Please try again." } };
  }
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const username = str(fd, "username");
  const password = String(fd.get("password") ?? "").slice(0, 200);
  if (!username) return { error: "Error: Username is required." };
  if (!password) return { error: "Error: The password field is empty." };
  const backend = await getAccountBackend();
  const result = await guard(() => backend.authenticate(username, password));
  if (!result.ok) return result.state;
  if (!result.value) return { error: "Error: The username/email or password you entered is incorrect." };
  await createSession(result.value.id, fd.get("rememberme") === "forever");
  redirect("/my-account/");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/my-account/");
}

export async function lostPassword(_: FormState, fd: FormData): Promise<FormState> {
  const login = str(fd, "user_login");
  if (!login) return { error: "Enter a username or email address." };
  const backend = await getAccountBackend();
  const r = await guard(() => backend.requestPasswordReset(login));
  if (!r.ok) return r.state;
  return {
    success:
      "A password reset email has been sent to the email address on file for your account, but may take several minutes to show up in your inbox. Please wait at least 10 minutes before attempting another reset.",
  };
}

const ADDRESS_FIELDS = ["first_name", "last_name", "company", "country", "address_1", "address_2", "city", "state", "postcode", "phone", "email"] as const;

export async function saveAddress(type: AddressType, _: FormState, fd: FormData): Promise<FormState> {
  const id = await requireCustomer();
  const a = Object.fromEntries(ADDRESS_FIELDS.map((k) => [k, str(fd, `${type}_${k}`)])) as unknown as Address;
  const required: [keyof Address, string][] = [
    ["first_name", "First name"], ["last_name", "Last name"], ["country", "Country / Region"],
    ["address_1", "Street address"], ["city", "Town / City"], ["state", "State"], ["postcode", "ZIP Code"],
  ];
  if (type === "billing") required.push(["phone", "Phone"], ["email", "Email address"]);
  const missing = required.find(([k]) => !a[k]);
  if (missing) return { error: `${type === "billing" ? "Billing" : "Shipping"} ${missing[1]} is a required field.` };
  if (type === "billing" && !EMAIL_RE.test(a.email || "")) return { error: "Invalid billing email address" };
  if (type === "shipping") {
    delete a.phone;
    delete a.email;
  }
  const backend = await getAccountBackend();
  const r = await guard(() => backend.updateAddress(id, type, a));
  if (!r.ok) return r.state;
  return { success: "Address changed successfully." };
}

export async function saveDetails(_: FormState, fd: FormData): Promise<FormState> {
  const id = await requireCustomer();
  const details = {
    first_name: str(fd, "account_first_name"),
    last_name: str(fd, "account_last_name"),
    display_name: str(fd, "account_display_name"),
    email: str(fd, "account_email"),
  };
  if (!details.first_name) return { error: "First name is a required field." };
  if (!details.last_name) return { error: "Last name is a required field." };
  if (!details.display_name) return { error: "Display name is a required field." };
  if (!EMAIL_RE.test(details.email)) return { error: "Please provide a valid email address." };

  const current = String(fd.get("password_current") ?? "");
  const pass1 = String(fd.get("password_1") ?? "");
  const pass2 = String(fd.get("password_2") ?? "");
  const changing = current || pass1 || pass2;
  if (changing) {
    if (!current) return { error: "Please enter your current password." };
    if (!pass1) return { error: "Please fill out all password fields." };
    if (pass1 !== pass2) return { error: "New passwords do not match." };
    if (pass1.length < 8) return { error: "Please use a password of at least 8 characters." };
  }

  const backend = await getAccountBackend();
  const r = await guard(async (): Promise<FormState | null> => {
    if (changing && !(await backend.changePassword(id, current, pass1))) return { error: "Your current password is incorrect." };
    await backend.updateDetails(id, details);
    return null;
  });
  if (!r.ok) return r.state;
  if (r.value) return r.value;
  return { success: "Account details changed successfully." };
}
