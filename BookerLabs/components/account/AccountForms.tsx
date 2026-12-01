"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, lostPassword, saveAddress, saveDetails, type FormState } from "@/app/my-account/actions";
import type { Address, AddressType, Customer } from "@/lib/account/types";
import { COUNTRIES } from "@/lib/account/countries";

export function Notices({ state }: { state: FormState }) {
  return (
    <div className="woocommerce-notices-wrapper">
      {state.error && (
        <ul className="woocommerce-error" role="alert">
          <li>{state.error}</li>
        </ul>
      )}
      {state.success && (
        <div className="woocommerce-message" role="alert">
          {state.success}
        </div>
      )}
    </div>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <>
      <Notices state={state} />
      <h2>Login</h2>
      <form className="woocommerce-form woocommerce-form-login login" method="post" action={action}>
        <p className="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">
          <label htmlFor="username">
            Username or email address&nbsp;<span className="required">*</span>
          </label>
          <input type="text" className="woocommerce-Input woocommerce-Input--text input-text" name="username" id="username" autoComplete="username" required />
        </p>
        <p className="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">
          <label htmlFor="password">
            Password&nbsp;<span className="required">*</span>
          </label>
          <input className="woocommerce-Input woocommerce-Input--text input-text" type="password" name="password" id="password" autoComplete="current-password" required />
        </p>
        <p className="form-row">
          <button type="submit" className="btn btn-outline-primary" name="login" value="Log in" disabled={pending}>
            Log in
          </button>{" "}
          <label className="woocommerce-form__label woocommerce-form__label-for-checkbox inline">
            <input className="woocommerce-form__input woocommerce-form__input-checkbox" name="rememberme" type="checkbox" id="rememberme" value="forever" />{" "}
            <span>Remember me</span>
          </label>
        </p>
        <p className="woocommerce-LostPassword lost_password">
          <Link href="/my-account/lost-password/">Lost your password?</Link>
        </p>
      </form>
    </>
  );
}

export function LostPasswordForm() {
  const [state, action, pending] = useActionState(lostPassword, {});
  if (state.success) return <Notices state={state} />;
  return (
    <>
      <Notices state={state} />
      <form method="post" className="woocommerce-ResetPassword lost_reset_password" action={action}>
        <p>Lost your password? Please enter your username or email address. You will receive a link to create a new password via email.</p>
        <p className="woocommerce-form-row woocommerce-form-row--first form-row form-row-first">
          <label htmlFor="user_login">
            Username or email&nbsp;<span className="required">*</span>
          </label>
          <input className="woocommerce-Input woocommerce-Input--text input-text" type="text" name="user_login" id="user_login" autoComplete="username" required />
        </p>
        <div className="clear"></div>
        <p className="woocommerce-form-row form-row">
          <button type="submit" className="btn btn-outline-primary" value="Reset password" disabled={pending}>
            Reset password
          </button>
        </p>
      </form>
    </>
  );
}

function Field({ id, label, required, value, type = "text", autoComplete, half }: {
  id: string; label: string; required?: boolean; value?: string; type?: string; autoComplete?: string; half?: "first" | "last";
}) {
  return (
    <p className={`form-row ${half ? `form-row-${half}` : "form-row-wide"}${required ? " validate-required" : ""}`} id={`${id}_field`}>
      <label htmlFor={id}>
        {label}&nbsp;{required ? <span className="required">*</span> : <span className="optional">(optional)</span>}
      </label>
      <span className="woocommerce-input-wrapper">
        <input type={type} className="input-text " name={id} id={id} defaultValue={value || ""} autoComplete={autoComplete} required={required} />
      </span>
    </p>
  );
}

export function AddressForm({ type, address }: { type: AddressType; address: Address | null }) {
  const [state, action, pending] = useActionState(saveAddress.bind(null, type), {});
  const a = address || ({} as Partial<Address>);
  const p = `${type}_`;
  return (
    <>
      <Notices state={state} />
      <form method="post" action={action}>
        <h2>{type === "billing" ? "Billing address" : "Shipping address"}</h2>
        <div className="woocommerce-address-fields">
          <div className="woocommerce-address-fields__field-wrapper">
            <Field id={`${p}first_name`} label="First name" required value={a.first_name} autoComplete="given-name" half="first" />
            <Field id={`${p}last_name`} label="Last name" required value={a.last_name} autoComplete="family-name" half="last" />
            <Field id={`${p}company`} label="Company name" value={a.company} autoComplete="organization" />
            <p className="form-row form-row-wide address-field update_totals_on_change validate-required" id={`${p}country_field`}>
              <label htmlFor={`${p}country`}>
                Country / Region&nbsp;<span className="required">*</span>
              </label>
              <span className="woocommerce-input-wrapper">
                <select name={`${p}country`} id={`${p}country`} className="country_to_state country_select" defaultValue={a.country || "US"} autoComplete="country">
                  {COUNTRIES.map(([code, name]) => (
                    <option key={code} value={code}>{name}</option>
                  ))}
                </select>
              </span>
            </p>
            <Field id={`${p}address_1`} label="Street address" required value={a.address_1} autoComplete="address-line1" />
            <Field id={`${p}address_2`} label="Apartment, suite, unit, etc." value={a.address_2} autoComplete="address-line2" />
            <Field id={`${p}city`} label="Town / City" required value={a.city} autoComplete="address-level2" />
            <Field id={`${p}state`} label="State" required value={a.state} autoComplete="address-level1" />
            <Field id={`${p}postcode`} label="ZIP Code" required value={a.postcode} autoComplete="postal-code" />
            {type === "billing" && (
              <>
                <Field id={`${p}phone`} label="Phone" type="tel" required value={a.phone} autoComplete="tel" />
                <Field id={`${p}email`} label="Email address" type="email" required value={a.email} autoComplete="email" />
              </>
            )}
          </div>
          <p>
            <button type="submit" className="btn btn-outline-primary" name="save_address" value="Save address" disabled={pending}>
              Save address
            </button>
          </p>
        </div>
      </form>
    </>
  );
}

export function DetailsForm({ customer }: { customer: Customer }) {
  const [state, action, pending] = useActionState(saveDetails, {});
  return (
    <>
      <Notices state={state} />
      <form className="woocommerce-EditAccountForm edit-account" action={action} method="post">
        <p className="woocommerce-form-row woocommerce-form-row--first form-row form-row-first">
          <label htmlFor="account_first_name">First name&nbsp;<span className="required">*</span></label>
          <input type="text" className="woocommerce-Input woocommerce-Input--text input-text" name="account_first_name" id="account_first_name" autoComplete="given-name" defaultValue={customer.first_name} required />
        </p>
        <p className="woocommerce-form-row woocommerce-form-row--last form-row form-row-last">
          <label htmlFor="account_last_name">Last name&nbsp;<span className="required">*</span></label>
          <input type="text" className="woocommerce-Input woocommerce-Input--text input-text" name="account_last_name" id="account_last_name" autoComplete="family-name" defaultValue={customer.last_name} required />
        </p>
        <div className="clear"></div>
        <p className="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">
          <label htmlFor="account_display_name">Display name&nbsp;<span className="required">*</span></label>
          <input type="text" className="woocommerce-Input woocommerce-Input--text input-text" name="account_display_name" id="account_display_name" defaultValue={customer.display_name} required />{" "}
          <span id="account_display_name_description">
            <em>This will be how your name will be displayed in the account section and in reviews</em>
          </span>
        </p>
        <div className="clear"></div>
        <p className="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">
          <label htmlFor="account_email">Email address&nbsp;<span className="required">*</span></label>
          <input type="email" className="woocommerce-Input woocommerce-Input--email input-text" name="account_email" id="account_email" autoComplete="email" defaultValue={customer.email} required />
        </p>
        <fieldset>
          <legend>Password change</legend>
          <p className="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">
            <label htmlFor="password_current">Current password (leave blank to leave unchanged)</label>
            <input type="password" className="woocommerce-Input woocommerce-Input--password input-text" name="password_current" id="password_current" autoComplete="current-password" />
          </p>
          <p className="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">
            <label htmlFor="password_1">New password (leave blank to leave unchanged)</label>
            <input type="password" className="woocommerce-Input woocommerce-Input--password input-text" name="password_1" id="password_1" autoComplete="new-password" />
          </p>
          <p className="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">
            <label htmlFor="password_2">Confirm new password</label>
            <input type="password" className="woocommerce-Input woocommerce-Input--password input-text" name="password_2" id="password_2" autoComplete="new-password" />
          </p>
        </fieldset>
        <div className="clear"></div>
        <p>
          <button type="submit" className="btn btn-outline-primary" name="save_account_details" value="Save changes" disabled={pending}>
            Save changes
          </button>
        </p>
      </form>
    </>
  );
}
