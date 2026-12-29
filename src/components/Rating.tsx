import { Star } from "lucide-react";

export function Rating({ value }: { value: number }) {
  return (
    <span className="rating" role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={n <= value ? "star on" : "star"} size={24} />)}
    </span>
  );
}

export function RatingInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <fieldset className="rating-input">
      <legend>Rating</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n}>
          <input type="radio" name="rating" value={n} checked={value === n} onChange={() => onChange(n)} aria-label={`${n} out of 5`} />
          <Star className={n <= value ? "star on" : "star"} size={36} />
        </label>
      ))}
    </fieldset>
  );
}
