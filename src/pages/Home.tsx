import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { CITIES, quote } from "../../shared/shipping";
import Highway from "../components/Highway";
import Truck from "../components/Truck";

function PriceCard() {
  const [kg, setKg] = useState(2);
  return (
    <section className="card sky">
      <h2>Know the price before you book</h2>
      <div className="price">
        <label htmlFor="kg">Weight: {kg} kg</label>
        <input id="kg" type="range" min="0.5" max="25" step="0.5" value={kg} onChange={(e) => setKg(Number(e.target.value))} />
        <output htmlFor="kg">Rs {quote(kg).toLocaleString("en-PK")}</output>
      </div>
      <Link className="button dark-button" to="/book">Book a pickup</Link>
    </section>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const track = (e: FormEvent) => {
    e.preventDefault();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLeaving(true);
    timer.current = window.setTimeout(() => navigate(`/track/${encodeURIComponent(code.trim())}`), still ? 0 : 600);
  };

  return (
    <>
      <section className={`hero ${leaving ? "leaving" : ""}`}>
        <Highway />
        <div className="hero-copy">
          <h1>Your parcel, on the road tonight</h1>
          <div>
            <p>Book a pickup in any of {CITIES.length} cities across Pakistan and follow it to the door.</p>
            <form className="hero-form" onSubmit={track}>
              <label htmlFor="hero-code">Tracking number</label>
              <div>
                <input id="hero-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="AMU-XXXXX-XXXXX" autoComplete="off" spellCheck={false} maxLength={40} required />
                <button aria-label="Track parcel"><ArrowRight size={24} /></button>
              </div>
            </form>
          </div>
        </div>
      </section>

      <div className="cards">
        <section className="card black">
          <h2>See every stop on the way</h2>
          <p>Each city and time is added to your tracking page as the parcel moves.</p>
          <div className="card-road" aria-hidden="true"><Truck /></div>
        </section>
        <PriceCard />
        <section className="card blue">
          <h2>{CITIES.length} cities, one price</h2>
          <p>{CITIES.join(", ")}.</p>
        </section>
      </div>

      <section className="page how">
        <h2>From your door to theirs</h2>
        <ol>
          <li><h3>Book a pickup</h3><p>Fill in who is sending, who is receiving and the weight.</p></li>
          <li><h3>Keep your tracking number</h3><p>You get it the moment you book. Share it with the person waiting.</p></li>
          <li><h3>Follow the truck</h3><p>The tracking page shows where the parcel is, from pickup to delivery.</p></li>
        </ol>
      </section>
    </>
  );
}
