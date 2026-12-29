import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { STATUS_LABEL, type TrackedParcel } from "../../shared/shipping";
import { api, messageOf } from "../api";
import Journey from "../components/Journey";

const REFRESH_MS = 30_000;
const time = new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" });

export default function Track() {
  const { trackingNo = "" } = useParams();
  const navigate = useNavigate();
  const [code, setCode] = useState(trackingNo);
  const [parcel, setParcel] = useState<TrackedParcel | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setCode(trackingNo);
    setParcel(null);
    setError("");
    if (!trackingNo) return;

    let current = true;
    const load = async (first: boolean) => {
      if (first) setLoading(true);
      try {
        const found = await api<TrackedParcel>("GET", `/track/${encodeURIComponent(trackingNo)}`);
        if (current) setParcel(found);
      } catch (err) {
        // A failed refresh keeps the last known position on screen.
        if (current && first) setError(messageOf(err));
      } finally {
        if (current && first) setLoading(false);
      }
    };
    load(true);
    const timer = setInterval(() => document.visibilityState === "visible" && load(false), REFRESH_MS);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [trackingNo]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/track/${encodeURIComponent(code.trim())}`);
  };

  return (
    <section className="page">
      <h1>Track a parcel</h1>
      <form className="track-form" onSubmit={submit}>
        <label htmlFor="code">Tracking number</label>
        <div className="joined">
          <input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="AMU-XXXXX-XXXXX" autoComplete="off" spellCheck={false} maxLength={40} required />
          <button className="button" disabled={loading}>{loading ? "Searching" : "Track parcel"}</button>
        </div>
      </form>
      <div aria-live="polite">
        {error && <p className="notice bad">{error}</p>}
        {parcel && (
          <article className="tracked">
            <header>
              <h2>{STATUS_LABEL[parcel.status]}</h2>
              <p>{parcel.fromCity} to {parcel.toCity}</p>
            </header>
            {parcel.status === "CANCELLED"
              ? <p className="notice bad">This parcel was cancelled and will not be delivered.</p>
              : <Journey status={parcel.status} />}
            <div className="tracked-details">
              <dl>
                <div><dt>Tracking number</dt><dd>{parcel.trackingNo}</dd></div>
                <div><dt>Sender</dt><dd>{parcel.sender}</dd></div>
                <div><dt>Receiver</dt><dd>{parcel.receiver}</dd></div>
                <div><dt>Weight</dt><dd>{parcel.weightKg} kg</dd></div>
              </dl>
              <ol className="log">
                {parcel.events.toReversed().map((e) => (
                  <li key={e.createdAt + e.status}>
                    <strong>{STATUS_LABEL[e.status]}</strong>
                    {e.location && <span>{e.location}</span>}
                    <time dateTime={e.createdAt}>{time.format(new Date(e.createdAt))}</time>
                  </li>
                ))}
              </ol>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
