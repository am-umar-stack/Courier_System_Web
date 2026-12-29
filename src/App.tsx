import { Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router";
import { Flower } from "./components/Truck";
import Book from "./pages/Book";
import Desk from "./pages/Desk";
import Home from "./pages/Home";
import Reviews from "./pages/Reviews";
import Services from "./pages/Services";
import Track from "./pages/Track";

const PAGES = [
  ["/track", "Track"],
  ["/book", "Book"],
  ["/services", "Services"],
  ["/reviews", "Reviews"],
] as const;

function ThemeButton() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const toggle = () => {
    document.documentElement.classList.toggle("dark", !dark);
    try {
      localStorage.setItem("amu-theme", dark ? "light" : "dark");
    } catch {
      // Storage can be blocked. The choice then lasts until the page closes.
    }
    setDark(!dark);
  };
  return (
    <button className="icon-button" onClick={toggle} aria-label={dark ? "Use the day theme" : "Use the night theme"}>
      {dark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const firstPage = useRef(true);

  useEffect(() => {
    const page = PAGES.find(([to]) => pathname.startsWith(to))?.[1] ?? (pathname === "/desk" ? "Desk" : "");
    document.title = page ? `${page} | A.M.U Courriers` : "A.M.U Courriers";
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <Link to="/" className="brand">
          <svg viewBox="-26 -26 52 52" width="34" height="34" aria-hidden="true"><Flower /></svg>
          A.M.U Courriers
        </Link>
        <nav aria-label="Main">
          {PAGES.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
        <ThemeButton />
      </header>
      <main id="main" ref={main} tabIndex={-1}>
        <Routes>
          <Route index element={<Home />} />
          <Route path="/track/:trackingNo?" element={<Track />} />
          <Route path="/book" element={<Book />} />
          <Route path="/services" element={<Services />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/desk" element={<Desk />} />
          <Route
            path="*"
            element={
              <section className="page">
                <h1>This road goes nowhere</h1>
                <p className="lead">There is no page at this address.</p>
                <Link className="button" to="/">Go to the home page</Link>
              </section>
            }
          />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="patti" aria-hidden="true" />
        <div className="footer-row">
          <p>A.M.U Courriers is a portfolio project. It does not carry real parcels.</p>
          <Link to="/desk">Staff sign in</Link>
        </div>
      </footer>
    </>
  );
}
