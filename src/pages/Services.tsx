import { Link } from "react-router";
import { CITIES, MAX_WEIGHT_KG, quote } from "../../shared/shipping";

const SAMPLE_WEIGHTS = [0.5, 1, 2, 5, 10, 25];

export default function Services() {
  return (
    <section className="page services">
      <h1>One price, any city</h1>
      <p className="lead">The price depends on weight, not distance. We carry parcels up to {MAX_WEIGHT_KG} kg between {CITIES.length} cities.</p>
      <div className="services-columns">
        <table>
          <caption>What it costs</caption>
          <thead><tr><th scope="col">Weight</th><th scope="col">Price</th></tr></thead>
          <tbody>
            {SAMPLE_WEIGHTS.map((kg) => (
              <tr key={kg}><td>{kg} kg</td><td>Rs {quote(kg).toLocaleString("en-PK")}</td></tr>
            ))}
          </tbody>
        </table>
        <div>
          <h2>Where we go</h2>
          <ul className="cities">{CITIES.map((c) => <li key={c}>{c}</li>)}</ul>
          <Link className="button" to="/book">Book a pickup</Link>
        </div>
      </div>
    </section>
  );
}
