import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import Truck from "../components/Truck";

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
    timer.current = window.setTimeout(() => navigate(`/track/${encodeURIComponent(code.trim())}`), still ? 0 : 650);
  };

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Send it across Pakistan. Watch it get there.</h1>
          <form className="track-form" onSubmit={track}>
            <label htmlFor="hero-code">Tracking number</label>
            <div className="joined">
              <input id="hero-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="AMU-XXXXX-XXXXX" autoComplete="off" spellCheck={false} maxLength={40} required />
              <button className="button">Track parcel</button>
            </div>
          </form>
          <p>Nothing to track yet? <Link to="/book">Book a pickup</Link></p>
        </div>
        <div className={`road ${leaving ? "leaving" : ""}`} aria-hidden="true">
          <div className="milestones"><span>Karachi</span><span>Multan</span><span>Lahore</span></div>
          <div className="hero-truck"><Truck /></div>
          <div className="tarmac" />
        </div>
      </section>
      <div className="patti" aria-hidden="true" />

      <section className="page how">
        <h2>From your door to theirs</h2>
        <ol>
          <li><h3>Book a pickup</h3><p>Fill in who is sending, who is receiving and the weight. You see the price before you confirm.</p></li>
          <li><h3>Keep your tracking number</h3><p>You get it the moment you book. Share it with the person waiting.</p></li>
          <li><h3>Follow the truck</h3><p>The tracking page shows each stop, from pickup to delivery, with the city and time.</p></li>
        </ol>
        <Link className="button" to="/book">Book a pickup</Link>
      </section>
    </>
  );
}
