// Ninja Forms definitions from the WordPress database (wp_nf3_fields), shared by the
// form UI and the /api/contact route.
export type FormField = {
  id: string;
  type: "textbox" | "email" | "phone" | "firstname" | "textarea";
  label: string;
  name: string;
  required?: boolean;
  autoComplete?: string;
  containerClass?: string;
};

export type FormDef = {
  id: string;
  /** Ninja Forms appends an instance suffix to field ids on some forms. */
  suffix: string;
  title: string;
  fields: FormField[];
  submitId: string;
  submitClass: string;
  submitContainerClass: string;
  showRequiredNote: boolean;
  successHtml: (email: string) => string;
  sendConfirmation: boolean;
};

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type FormKey = "contact" | "feedback";

export const FORMS: Record<FormKey, FormDef> = {
  contact: {
    id: "1",
    suffix: "",
    title: "Contact",
    fields: [
      { id: "1", type: "textbox", label: "Name", name: "nf-field-1", required: true, autoComplete: "on", containerClass: "col-12 col-md-6" },
      { id: "2", type: "email", label: "Email", name: "email", required: true, autoComplete: "email", containerClass: "col-12 col-md-6" },
      { id: "5", type: "phone", label: "Phone", name: "phone", autoComplete: "tel", containerClass: "col-12 col-md-6" },
      { id: "6", type: "textbox", label: "Subject", name: "nf-field-6", required: true, autoComplete: "on", containerClass: "col-12 col-md-6" },
      { id: "3", type: "textarea", label: "Message", name: "nf-field-3", required: true, autoComplete: "on", containerClass: "col-12" },
    ],
    submitId: "4",
    submitClass: "ninja-forms-field btn btn-primary nf-element btn btn-primary",
    submitContainerClass: "col-12",
    showRequiredNote: true,
    successHtml: (email: string) =>
      `<p>Form submitted successfully.</p><p>A confirmation email was sent to ${escapeHtml(email)}.</p>`,
    sendConfirmation: true,
  },
  feedback: {
    id: "2",
    suffix: "_1",
    title: "Feedback",
    fields: [
      { id: "7", type: "firstname", label: "Name", name: "fname", autoComplete: "given-name", containerClass: "one-half first" },
      { id: "9", type: "email", label: "Email", name: "email", autoComplete: "email" },
      { id: "14", type: "textarea", label: "What instrument(s) are you using to connect to a Leslie(s)?", name: "nf-field-14_1", autoComplete: "on" },
      { id: "15", type: "textarea", label: "What output(s) does your instrument(s) have? If multiple, please list with preferred connection.", name: "nf-field-15_1", autoComplete: "on" },
      { id: "18", type: "textarea", label: "Which Leslie(s) model(s) do you plan to connect from your instrument?", name: "nf-field-18_1", autoComplete: "on" },
      { id: "19", type: "textarea", label: "Would you like to be able to connect multiple Leslie speaker cabinets? If yes, would like to hook up different Leslie models or multiple of the same?", name: "nf-field-19_1", autoComplete: "on" },
      { id: "22", type: "textarea", label: "What other type of accessory equipment do you plan to use along with our equipment?", name: "nf-field-22_1", autoComplete: "on" },
      { id: "24", type: "textarea", label: "How did you hear about BookerLAB?", name: "nf-field-24_1", autoComplete: "on" },
    ],
    submitId: "13",
    submitClass: "ninja-forms-field nf-element btn btn-primary",
    submitContainerClass: "",
    showRequiredNote: false,
    successHtml: () => "Your form has been successfully submitted.",
    sendConfirmation: false,
  },
};

export const MAX_FIELD_LENGTH = 5000;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export { escapeHtml };
