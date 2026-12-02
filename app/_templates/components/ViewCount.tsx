import { CountUp } from "./CountUp";

/**
 * An eye icon and the portfolio's all-time visit count (PublicPortfolio.visits), counting up on first view.
 * Pass the count from the page; it adds this visit, which is recorded just after load. Renders nothing for null
 * (the editor preview). Server component; the count-up is the only client part.
 */
export function ViewCount({ visits, className }: { visits: number | null; className?: string }) {
  if (visits == null) return null;
  const n = visits + 1;
  return (
    <span className={className} title={`${n.toLocaleString("en")} visits`}>
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
      <span className="vc-sr">Visits: </span>
      <CountUp to={n} />
    </span>
  );
}
