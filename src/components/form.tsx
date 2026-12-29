import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { CITIES } from "../../shared/shipping";

interface Shared {
  label: string;
  error?: string;
}

export function Field({ label, error, children }: Shared & { children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error ? `${id}-error` : undefined })}
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export function Input({ label, error, ...rest }: Shared & InputHTMLAttributes<HTMLInputElement>) {
  return <Field label={label} error={error}>{(props) => <input {...props} {...rest} />}</Field>;
}

export function CitySelect({ label, error, ...rest }: Shared & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Field label={label} error={error}>
      {(props) => (
        <select {...props} {...rest}>
          <option value="">Choose a city</option>
          {CITIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      )}
    </Field>
  );
}
