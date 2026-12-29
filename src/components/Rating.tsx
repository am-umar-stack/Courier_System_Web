import { Flower } from "./Truck";

const Bloom = ({ on }: { on: boolean }) => (
  <svg viewBox="-26 -26 52 52" className={on ? "bloom on" : "bloom"} aria-hidden="true"><Flower /></svg>
);

export function Rating({ value }: { value: number }) {
  return (
    <span className="rating" role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Bloom key={n} on={n <= value} />)}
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
          <Bloom on={n <= value} />
        </label>
      ))}
    </fieldset>
  );
}
