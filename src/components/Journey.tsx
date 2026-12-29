import { useEffect, useState } from "react";
import { JOURNEY, STATUS_LABEL, type Status } from "../../shared/shipping";
import Truck from "./Truck";

/** A road with one stop per status. The truck drives to the stop the parcel has reached. */
export default function Journey({ status }: { status: Status }) {
  const stop = JOURNEY.indexOf(status);
  const [at, setAt] = useState(0);
  useEffect(() => {
    // The next frame, so the truck is painted at the start before it drives.
    const frame = requestAnimationFrame(() => setAt(stop));
    return () => cancelAnimationFrame(frame);
  }, [stop]);

  return (
    <div className="journey" style={{ "--at": at / (JOURNEY.length - 1) } as React.CSSProperties}>
      <div className="journey-truck"><Truck key={stop} /></div>
      <div className="journey-road" />
      <ol>
        {JOURNEY.map((s, i) => (
          <li key={s} className={i <= stop ? "reached" : ""} aria-current={i === stop ? "step" : undefined}>
            {STATUS_LABEL[s]}
          </li>
        ))}
      </ol>
    </div>
  );
}
