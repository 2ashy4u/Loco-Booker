import "react";

type CustomEl = React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;

// Ninja Forms markup uses these custom tags; the CSS targets them.
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "nf-field": CustomEl;
      "nf-fields-wrap": CustomEl;
      "nf-section": CustomEl;
      "nf-errors": CustomEl;
    }
  }
}
