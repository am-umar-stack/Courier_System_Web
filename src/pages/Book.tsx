import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { bookingSchema, MAX_WEIGHT_KG, quote } from "../../shared/shipping";
import { api, ApiError, messageOf } from "../api";
import { CitySelect, Input } from "../components/form";
import { Mark } from "../components/Logo";

const EMPTY = { senderName: "", senderPhone: "", receiverName: "", receiverPhone: "", fromCity: "", toCity: "", weightKg: "1" };
const rupees = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

export default function Book() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [sending, setSending] = useState(false);
  const [booked, setBooked] = useState<{ trackingNo: string; price: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const slip = useRef<HTMLElement>(null);

  useEffect(() => {
    if (booked) slip.current?.focus();
  }, [booked]);

  const bind = (key: keyof typeof EMPTY) => ({
    value: form[key],
    error: errors[key],
    onChange: (e: { target: { value: string } }) => {
      setForm({ ...form, [key]: e.target.value });
      setErrors({ ...errors, [key]: "" });
    },
  });

  const showErrors = (fields: Record<string, string>) => {
    setErrors(fields);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
  };

  const weight = Number(form.weightKg);
  const price = weight > 0 && weight <= MAX_WEIGHT_KG ? quote(weight) : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFailure("");
    const parsed = bookingSchema.safeParse({ ...form, weightKg: form.weightKg === "" ? undefined : weight });
    if (!parsed.success) {
      showErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join("."), i.message])));
      return;
    }
    setSending(true);
    try {
      setBooked(await api("POST", "/shipments", parsed.data));
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) showErrors(err.fields);
      setFailure(messageOf(err));
    } finally {
      setSending(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(booked!.trackingNo);
      setCopied(true);
    } catch {
      setFailure("Your browser blocked copying. Select the number and copy it yourself.");
    }
  };

  const again = () => {
    setForm(EMPTY);
    setBooked(null);
    setCopied(false);
    setFailure("");
  };

  return (
    <section className="page">
      <h1>Book a pickup</h1>
      <div className="booking">
        {booked ? (
          <div className="booked">
            <h2>Your pickup is requested</h2>
            <p>Keep this tracking number. You need it to follow the parcel.</p>
            <p className="big-code">{booked.trackingNo}</p>
            <div className="actions">
              <Link className="button" to={`/track/${booked.trackingNo}`}>Track parcel</Link>
              <button className="button plain" onClick={copy}>{copied ? "Copied" : "Copy number"}</button>
              <button className="button plain" onClick={again}>Book another</button>
            </div>
            {failure && <p className="notice bad" role="alert">{failure}</p>}
          </div>
        ) : (
          <form ref={formRef} onSubmit={submit} noValidate>
            <fieldset>
              <legend>Sender</legend>
              <Input label="Name" maxLength={60} autoComplete="name" {...bind("senderName")} />
              <Input label="Mobile number" type="tel" placeholder="0300 1234567" autoComplete="tel" {...bind("senderPhone")} />
              <CitySelect label="Pickup city" {...bind("fromCity")} />
            </fieldset>
            <fieldset>
              <legend>Receiver</legend>
              <Input label="Name" maxLength={60} autoComplete="off" {...bind("receiverName")} />
              <Input label="Mobile number" type="tel" placeholder="0333 1234567" autoComplete="off" {...bind("receiverPhone")} />
              <CitySelect label="Delivery city" {...bind("toCity")} />
            </fieldset>
            <fieldset>
              <legend>Parcel</legend>
              <Input label="Weight in kg" type="number" min="0.1" max={MAX_WEIGHT_KG} step="0.1" {...bind("weightKg")} />
            </fieldset>
            {failure && <p className="notice bad" role="alert">{failure}</p>}
            <button className="button" disabled={sending}>{sending ? "Booking" : "Book pickup"}</button>
          </form>
        )}

        <aside className={`slip ${booked ? "stamped" : ""}`} ref={slip} tabIndex={-1} aria-label="Booking slip">
          <p className="slip-title"><Mark size={30} /> Booking slip</p>
          <div className="slip-route">
            <div><span>From</span><strong>{form.fromCity || "Pickup city"}</strong><small>{form.senderName}</small></div>
            <div><span>To</span><strong>{form.toCity || "Delivery city"}</strong><small>{form.receiverName}</small></div>
          </div>
          <div className="slip-total">
            <span>{price === null ? `Up to ${MAX_WEIGHT_KG} kg` : `${weight} kg`}</span>
            <strong>{price === null ? "Enter a weight" : rupees(booked?.price ?? price)}</strong>
          </div>
          {booked && <div className="stamp" aria-hidden="true">Booked</div>}
        </aside>
      </div>
    </section>
  );
}
