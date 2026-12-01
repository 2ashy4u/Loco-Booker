import { NextResponse } from "next/server";
import { Resend } from "resend";
import { FORMS, EMAIL_RE, MAX_FIELD_LENGTH, escapeHtml, type FormKey } from "@/lib/forms";

export async function POST(req: Request) {
  let body: { form?: string; values?: Record<string, unknown>; hp?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const def = FORMS[body.form as FormKey];
  if (!def || typeof body.values !== "object" || body.values === null) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  // Honeypot filled in: pretend success so bots learn nothing.
  if (body.hp) return NextResponse.json({ ok: true });

  const values: Record<string, string> = {};
  for (const f of def.fields) {
    const raw = body.values[f.id];
    const v = typeof raw === "string" ? raw.trim().slice(0, MAX_FIELD_LENGTH) : "";
    if (f.required && !v) return NextResponse.json({ error: `${f.label} is required.` }, { status: 422 });
    if (f.type === "email" && v && !EMAIL_RE.test(v)) {
      return NextResponse.json({ error: "Please enter a valid email address!" }, { status: 422 });
    }
    values[f.id] = v;
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || !to || !from) {
    console.error("Contact form: RESEND_API_KEY, CONTACT_TO_EMAIL and CONTACT_FROM_EMAIL must be set.");
    return NextResponse.json({ error: "There was an error submitting the form." }, { status: 500 });
  }

  const emailField = def.fields.find((f) => f.type === "email");
  const nameField = def.fields.find((f) => f.type === "textbox" || f.type === "firstname");
  const replyTo = emailField && values[emailField.id] ? values[emailField.id] : undefined;
  const name = nameField ? values[nameField.id] : "";
  const rows = def.fields
    .map((f) => `<tr><th align="left" valign="top">${escapeHtml(f.label)}</th><td>${escapeHtml(values[f.id] || "").replace(/\n/g, "<br>")}</td></tr>`)
    .join("");

  const resend = new Resend(apiKey);
  const subject = subjectFor(def.title, name);
  const { error } = await resend.emails.send({
    from,
    to: to.split(",").map((s) => s.trim()),
    replyTo,
    subject,
    html: `<table cellpadding="6">${rows}</table>`,
  });
  if (error) {
    console.error("Contact form send failed:", error);
    return NextResponse.json({ error: "There was an error submitting the form." }, { status: 502 });
  }

  // The old site emailed submitters a confirmation; keep it, but never echo their input
  // back (that would let anyone send arbitrary content to any address from our domain).
  if (def.sendConfirmation && replyTo) {
    await resend.emails.send({
      from,
      to: replyTo,
      subject: "Submission Confirmation",
      html: "<p>Thanks for contacting BookerLAB. We received your message and will get back to you soon.</p>",
    });
  }

  return NextResponse.json({ ok: true });
}

function subjectFor(title: string, name: string) {
  return title === "Feedback" ? "Feedback Form Submission" : `New message from ${name}`.replace(/[\r\n]/g, " ");
}
