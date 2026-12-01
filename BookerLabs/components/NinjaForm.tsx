"use client";

import { useState, type FormEvent } from "react";
import { FORMS, EMAIL_RE, type FormKey, type FormField } from "@/lib/forms";

type Errors = Record<string, string>;

// Reproduces the Ninja Forms markup (and its CSS hooks) without the Ninja Forms JS.
export default function NinjaForm({ form }: { form: FormKey }) {
  const def = FORMS[form];
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const fid = (id: string) => `${id}${def.suffix}`;

  function validate(): Errors {
    const e: Errors = {};
    for (const f of def.fields) {
      const v = (values[f.id] || "").trim();
      if (f.required && !v) e[f.id] = "This is a required field.";
      else if (f.type === "email" && v && !EMAIL_RE.test(v)) e[f.id] = "Please enter a valid email address!";
    }
    return e;
  }

  async function submit(ev?: FormEvent) {
    ev?.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setFormError("Please correct errors before submitting this form.");
      return;
    }
    setFormError("");
    setSending(true);
    try {
      const hp = (document.getElementById(`nf-field-hp-${def.id}`) as HTMLInputElement | null)?.value || "";
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form, values, hp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "There was an error submitting the form.");
      const email = def.fields.find((f) => f.type === "email");
      setDone(def.successHtml(email ? values[email.id] || "" : ""));
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  const field = (f: FormField) => {
    const id = fid(f.id);
    const err = errors[f.id];
    const isTextbox = f.type === "phone";
    const containerClass = [
      "nf-field-container",
      `${f.type}-container`,
      " label-above",
      f.containerClass,
      isTextbox ? " textbox-container" : "",
      err ? "nf-fail nf-error" : "",
    ].filter(Boolean).join(" ");
    const common = {
      id: `nf-field-${id}`,
      name: f.name,
      className: "ninja-forms-field nf-element form-control",
      autoComplete: f.autoComplete,
      "aria-invalid": !!err,
      "aria-describedby": `nf-error-${id}`,
      "aria-labelledby": `nf-label-field-${id}`,
      "aria-required": f.required || undefined,
      required: f.required,
      value: values[f.id] || "",
      onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [f.id]: e.target.value })),
    };
    return (
      <nf-field key={f.id}>
        <div id={`nf-field-${id}-container`} className={containerClass}>
          <div className="nf-before-field"><nf-section></nf-section></div>
          <div className="nf-field">
            <div
              id={`nf-field-${id}-wrap`}
              className={`field-wrap ${f.type}-wrap${isTextbox ? " textbox-wrap" : ""} form-group`}
              data-field-id={id}
            >
              <div className="nf-field-label">
                <label htmlFor={`nf-field-${id}`} id={`nf-label-field-${id}`} className="">
                  {f.label} {f.required && <span className="ninja-forms-req-symbol">*</span>}
                </label>
              </div>
              <div className="nf-field-element">
                {f.type === "textarea" ? (
                  <textarea {...common} maxLength={5000}></textarea>
                ) : (
                  <input
                    type={f.type === "email" ? "email" : f.type === "phone" ? "tel" : "text"}
                    {...common}
                    maxLength={500}
                  />
                )}
              </div>
            </div>
          </div>
          <div className="nf-after-field">
            <nf-section>
              <div className="nf-input-limit"></div>
              <div id={`nf-error-${id}`} className="nf-error-wrap nf-error" role="alert">
                {err && <div className="nf-error-msg nf-error-required-error">{err}</div>}
              </div>
            </nf-section>
          </div>
        </div>
      </nf-field>
    );
  };

  const formId = fid(def.id);
  return (
    <div
      id={`nf-form-${formId}-cont`}
      className="nf-form-cont"
      aria-live="polite"
      aria-labelledby={`nf-form-title-${formId}`}
      aria-describedby={`nf-form-errors-${formId}`}
      role="form"
    >
      <span id={`nf-form-title-${formId}`} className="nf-form-title"></span>
      <div className="nf-form-wrap ninja-forms-form-wrap">
        <div className="nf-response-msg" dangerouslySetInnerHTML={{ __html: done || "" }}></div>
        <div className="nf-debug-msg"></div>
        <div className="nf-before-form"><nf-section></nf-section></div>
        {!done && (
          <div className="nf-form-layout">
            <form className="" onSubmit={submit} noValidate>
              <div>
                <div className="nf-before-form-content">
                  <nf-section>
                    {def.showRequiredNote && (
                      <div className="nf-form-fields-required">
                        Fields marked with an <span className="ninja-forms-req-symbol">*</span> are required
                      </div>
                    )}
                  </nf-section>
                </div>
                <div className="nf-form-content">
                  <nf-fields-wrap>
                    {def.fields.map(field)}
                    <nf-field>
                      <div
                        id={`nf-field-${fid(def.submitId)}-container`}
                        className={`nf-field-container submit-container  label-above ${def.submitContainerClass}  textbox-container`}
                      >
                        <div className="nf-before-field"><nf-section></nf-section></div>
                        <div className="nf-field">
                          <div
                            id={`nf-field-${fid(def.submitId)}-wrap`}
                            className="field-wrap submit-wrap textbox-wrap"
                            data-field-id={fid(def.submitId)}
                          >
                            <div className="nf-field-label"></div>
                            <div className="nf-field-element">
                              <input
                                id={`nf-field-${fid(def.submitId)}`}
                                className={def.submitClass}
                                type="submit"
                                value={sending ? "Processing" : "Submit"}
                                disabled={sending}
                              />
                            </div>
                          </div>
                        </div>
                        <div className="nf-after-field"><nf-section><div className="nf-input-limit"></div></nf-section></div>
                      </div>
                    </nf-field>
                  </nf-fields-wrap>
                </div>
                <div className="nf-after-form-content">
                  <nf-section>
                    <div id={`nf-form-errors-${formId}`} className="nf-form-errors" role="alert">
                      {formError && (
                        <nf-errors>
                          <div className="nf-error-msg nf-error-field-errors">{formError}</div>
                        </nf-errors>
                      )}
                    </div>
                    <div className="nf-form-hp">
                      <nf-section>
                        <label htmlFor={`nf-field-hp-${def.id}`} aria-hidden="true">
                          If you are a human seeing this field, please leave it empty.
                          <input id={`nf-field-hp-${def.id}`} name="nf-field-hp" className="nf-element nf-field-hp" type="text" tabIndex={-1} autoComplete="off" />
                        </label>
                      </nf-section>
                    </div>
                  </nf-section>
                </div>
              </div>
            </form>
          </div>
        )}
        <div className="nf-after-form"></div>
      </div>
    </div>
  );
}
