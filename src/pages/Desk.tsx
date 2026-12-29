import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import {
  canMove, CITIES, JOURNEY, STATUS_LABEL, STATUSES, type AdminParcel, type Review, type Status,
} from "../../shared/shipping";
import { api, ApiError, messageOf } from "../api";
import { Input } from "../components/form";
import { Rating } from "../components/Rating";

const day = new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" });

export default function Desk() {
  const [email, setEmail] = useState<string | null>();
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ admin: { email: string } | null }>("GET", "/session").then(
      (s) => setEmail(s.admin?.email ?? null),
      (err) => setError(messageOf(err)),
    );
  }, []);

  if (error) return <section className="page"><p className="notice bad" role="alert">{error}</p></section>;
  if (email === undefined) return <section className="page" aria-busy="true" />;
  return email ? <Board email={email} onSignedOut={() => setEmail(null)} /> : <SignIn onSignedIn={setEmail} />;
}

function SignIn({ onSignedIn }: { onSignedIn: (email: string) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      onSignedIn((await api<{ admin: { email: string } }>("POST", "/session", data)).admin.email);
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  };

  return (
    <section className="page narrow">
      <h1>Staff sign in</h1>
      <form className="panel" onSubmit={submit}>
        <Input label="Email" name="email" type="email" autoComplete="username" required />
        <Input label="Password" name="password" type="password" autoComplete="current-password" required />
        {error && <p className="notice bad" role="alert">{error}</p>}
        <button className="button" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button>
      </form>
    </section>
  );
}

function Board({ email, onSignedOut }: { email: string; onSignedOut: () => void }) {
  const [tab, setTab] = useState<"parcels" | "reviews">("parcels");
  const [parcels, setParcels] = useState<AdminParcel[] | null>(null);
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const [asking, setAsking] = useState<{ title: string; action: string; go: () => void } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const fail = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) onSignedOut();
      else setMessage({ text: messageOf(err), bad: true });
    },
    [onSignedOut],
  );

  const load = useCallback(async () => {
    try {
      const [p, r] = await Promise.all([api<AdminParcel[]>("GET", "/admin/shipments"), api<Review[]>("GET", "/admin/reviews")]);
      setParcels(p);
      setReviews(r);
    } catch (err) {
      fail(err);
    }
  }, [fail]);

  useEffect(() => void load(), [load]);

  const run = async (method: string, url: string, done: string, body?: unknown) => {
    try {
      await api(method, url, body);
      setMessage({ text: done });
    } catch (err) {
      fail(err);
    }
    await load();
  };

  const signOut = async () => {
    try {
      await api("DELETE", "/session");
      onSignedOut();
    } catch (err) {
      fail(err);
    }
  };

  const confirm = (title: string, action: string, go: () => void) => {
    setAsking({ title, action, go });
    dialog.current?.showModal();
  };
  const askDelete = (url: string, what: string) => confirm(`Delete ${what}?`, "Delete", () => run("DELETE", url, "Deleted."));
  const move = (p: AdminParcel, status: Status, location: string) =>
    run("PATCH", `/admin/shipments/${p.id}`, `${p.trackingNo}: ${STATUS_LABEL[status].toLowerCase()}.`, { status, location: location || undefined });

  const waiting = reviews?.filter((r) => !r.approved).length ?? 0;

  return (
    <section className="page wide">
      <div className="desk-head">
        <h1>Desk</h1>
        <p>{email}</p>
        <Link className="button" to="/book">Book a parcel</Link>
        <button className="button plain" onClick={signOut}>Sign out</button>
      </div>
      <div className="tabs">
        <button aria-pressed={tab === "parcels"} onClick={() => setTab("parcels")}>Parcels</button>
        <button aria-pressed={tab === "reviews"} onClick={() => setTab("reviews")}>Reviews{waiting > 0 && ` (${waiting} to check)`}</button>
      </div>
      <div role="status">{message && <p className={`notice ${message.bad ? "bad" : "good"}`}>{message.text}</p>}</div>

      {tab === "parcels" && parcels && (
        <Parcels
          parcels={parcels}
          onMove={(p, status, location) => {
            if (status === "CANCELLED") confirm(`Cancel parcel ${p.trackingNo}?`, "Cancel parcel", () => move(p, status, location));
            else move(p, status, location);
          }}
          onDelete={(p) => askDelete(`/admin/shipments/${p.id}`, `parcel ${p.trackingNo} and its history`)}
        />
      )}
      {tab === "reviews" && reviews && (
        <>
          {reviews.length === 0 && <p className="lead">No reviews yet.</p>}
          {reviews.map((r) => (
            <article className="review" key={r.id}>
              <Rating value={r.rating} />
              <p>{r.comment}</p>
              <footer>{r.name}, {day.format(new Date(r.createdAt))}</footer>
              <div className="actions">
                {r.approved
                  ? <span className="tag done">Published</span>
                  : <button className="button small" onClick={() => run("POST", `/admin/reviews/${r.id}/approve`, "Review published.")}>Publish</button>}
                <button className="button small plain" onClick={() => askDelete(`/admin/reviews/${r.id}`, `the review by ${r.name}`)}>Delete</button>
              </div>
            </article>
          ))}
        </>
      )}

      <dialog ref={dialog} aria-labelledby="confirm-title">
        <h2 id="confirm-title">{asking?.title}</h2>
        <p>This cannot be undone.</p>
        <form method="dialog" className="actions">
          <button className="button plain">Go back</button>
          <button className="button" onClick={asking?.go}>{asking?.action}</button>
        </form>
      </dialog>
    </section>
  );
}

interface ParcelsProps {
  parcels: AdminParcel[];
  onMove: (p: AdminParcel, status: Status, location: string) => void;
  onDelete: (p: AdminParcel) => void;
}

function Parcels({ parcels, onMove, onDelete }: ParcelsProps) {
  const [filter, setFilter] = useState<Status | "">("");
  const [search, setSearch] = useState("");
  const wanted = search.trim().toLowerCase();
  const shown = parcels.filter(
    (p) =>
      (!filter || p.status === filter) &&
      [p.trackingNo, p.senderName, p.receiverName, p.senderPhone, p.receiverPhone, p.fromCity, p.toCity].some((v) => v.toLowerCase().includes(wanted)),
  );

  return (
    <>
      <div className="filters">
        <Input label="Search parcels" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="chips" role="group" aria-label="Filter by status">
          <button aria-pressed={!filter} onClick={() => setFilter("")}>All {parcels.length}</button>
          {STATUSES.map((s) => (
            <button key={s} aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {STATUS_LABEL[s]} {parcels.filter((p) => p.status === s).length}
            </button>
          ))}
        </div>
      </div>
      {shown.length === 0 && <p className="lead">{parcels.length ? "No parcels match. Clear the search or choose another status." : "No parcels yet. New bookings appear here."}</p>}
      <ul className="parcels">
        {shown.map((p) => <ParcelRow key={p.id} parcel={p} onMove={onMove} onDelete={onDelete} />)}
      </ul>
    </>
  );
}

function ParcelRow({ parcel: p, onMove, onDelete }: { parcel: AdminParcel } & Pick<ParcelsProps, "onMove" | "onDelete">) {
  const next = JOURNEY[JOURNEY.indexOf(p.status) + 1];
  const open = canMove(p.status, "CANCELLED");
  const [place, setPlace] = useState("");
  return (
    <li>
      <div>
        <Link to={`/track/${p.trackingNo}`} className="code">{p.trackingNo}</Link>
        <span className={`tag ${p.status === "DELIVERED" ? "done" : p.status === "CANCELLED" ? "off" : ""}`}>{STATUS_LABEL[p.status]}</span>
        <small>{day.format(new Date(p.createdAt))}</small>
      </div>
      <div><strong>{p.fromCity}</strong><span>{p.senderName}</span><a href={`tel:${p.senderPhone}`}>{p.senderPhone}</a></div>
      <div><strong>{p.toCity}</strong><span>{p.receiverName}</span><a href={`tel:${p.receiverPhone}`}>{p.receiverPhone}</a></div>
      <div><strong>Rs {p.price.toLocaleString("en-PK")}</strong><span>{p.weightKg} kg</span></div>
      <div className="row-actions">
        {open && (
          <>
            <select aria-label={`Where is ${p.trackingNo} now?`} value={place} onChange={(e) => setPlace(e.target.value)}>
              <option value="">City (optional)</option>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <button className="button small" onClick={() => { onMove(p, next, place); setPlace(""); }}>Mark {STATUS_LABEL[next].toLowerCase()}</button>
            <button className="button small plain" onClick={() => onMove(p, "CANCELLED", place)}>Cancel parcel</button>
          </>
        )}
        <button className="button small plain" onClick={() => onDelete(p)}>Delete</button>
      </div>
    </li>
  );
}
