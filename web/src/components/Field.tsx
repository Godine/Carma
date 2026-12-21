import type { ReactNode } from "react";

/** A labelled form control with its error message tied to it for screen readers. */
export function Field({ name, label, error, hint, children }: {
  name: string; label: string; error?: string; hint?: string; children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={`f-${name}`}>{label}</label>
      {children}
      {hint && !error && <span className="hint" id={`f-${name}-hint`}>{hint}</span>}
      {error && <span className="field-error" id={`f-${name}-err`} role="alert">{error}</span>}
    </div>
  );
}

/** Props for the control inside a Field: id, name and error wiring. */
export function ctl(name: string, errors?: Record<string, string>) {
  return {
    id: `f-${name}`, name,
    "aria-invalid": errors?.[name] ? true : undefined,
    "aria-describedby": errors?.[name] ? `f-${name}-err` : undefined,
  } as const;
}

/** Hidden from people, tempting to bots. */
export function Honeypot() {
  return (
    <div className="hp" aria-hidden="true">
      <label>Site web <input name="website" tabIndex={-1} autoComplete="off" /></label>
    </div>
  );
}

export function Consent({ error, text }: { error?: string; text: string }) {
  return (
    <div className="field">
      <label className="check">
        <input type="checkbox" name="consent" id="f-consent" required aria-invalid={error ? true : undefined} />
        <span>{text}</span>
      </label>
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}
