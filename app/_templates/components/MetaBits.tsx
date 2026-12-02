import type { PublicPortfolio } from "@/lib/supabase/types";
import { zoneFor } from "@/lib/timezone";
import { LocalTime } from "./LocalTime";
import { ViewCount } from "./ViewCount";
import "./fx.css";

/**
 * The owner's live local time and the all-time visit count, side by side, in the template's own type.
 * Either part hides itself when there's nothing to show (no recognisable location, or the editor preview).
 */
export function MetaBits({ p, className }: { p: PublicPortfolio; className?: string }) {
  const zone = zoneFor(p.location);
  if (!zone && p.visits == null) return null;
  return (
    <span className={`fx-meta${className ? ` ${className}` : ""}`}>
      {zone && <span className="fx-meta-time"><i aria-hidden="true" /><LocalTime zone={zone} /></span>}
      <ViewCount visits={p.visits} className="fx-meta-views" />
    </span>
  );
}
