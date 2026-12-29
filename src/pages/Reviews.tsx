import { useEffect, useState, type FormEvent } from "react";
import { reviewSchema, type Review } from "../../shared/shipping";
import { api, ApiError, messageOf } from "../api";
import { Field, Input } from "../components/form";
import { Rating, RatingInput } from "../components/Rating";

const day = new Intl.DateTimeFormat("en-PK", { dateStyle: "long" });

export default function Reviews() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState({ name: "", rating: 5, comment: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api<Review[]>("GET", "/reviews").then(setReviews, (err) => setLoadError(messageOf(err)));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFailure("");
    const parsed = reviewSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join("."), i.message])));
      return;
    }
    setErrors({});
    setSending(true);
    try {
      await api("POST", "/reviews", parsed.data);
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fields);
      setFailure(messageOf(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="page">
      <h1>Reviews</h1>
      <div className="reviews">
        <div>
          {loadError && <p className="notice bad" role="alert">{loadError}</p>}
          {reviews?.length === 0 && <p className="lead">No reviews yet. Yours can be the first.</p>}
          {reviews?.map((r) => (
            <article className="review" key={r.id}>
              <Rating value={r.rating} />
              <p>{r.comment}</p>
              <footer>{r.name}, {day.format(new Date(r.createdAt))}</footer>
            </article>
          ))}
        </div>
        {sent ? (
          <p className="notice good" role="status">Thank you. Your review appears here once our staff approve it.</p>
        ) : (
          <form onSubmit={submit} noValidate className="panel">
            <h2>Write a review</h2>
            <Input label="Your name" value={form.name} error={errors.name} maxLength={60} autoComplete="name" onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <RatingInput value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
            <Field label="How did it go?" error={errors.comment}>
              {(props) => <textarea {...props} rows={4} maxLength={500} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />}
            </Field>
            {failure && <p className="notice bad" role="alert">{failure}</p>}
            <button className="button" disabled={sending}>{sending ? "Sending" : "Send review"}</button>
          </form>
        )}
      </div>
    </section>
  );
}
