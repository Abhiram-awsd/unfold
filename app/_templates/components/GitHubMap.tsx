import { getActivity, sampleActivity } from "@/lib/github";
import { githubUser } from "@/lib/links";
import { SAMPLE_ID } from "@/lib/sample-resume";
import type { PublicPortfolio } from "@/lib/supabase/types";
import "./github-map.css";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * The owner's public GitHub contribution calendar, for any template (Developer has its own richer one).
 * Server component: loads the calendar (cached for a day) and renders plain markup, so client templates
 * receive it as a ready-made node. Colours follow the template: ink for empty days, the accent for activity.
 * Renders nothing when the owner turned it off, has no GitHub link, or GitHub doesn't answer.
 */
export async function GitHubMap({ p }: { p: PublicPortfolio }) {
  if (!p.show_github) return null;
  const user = githubUser(p.links);
  const activity = p.id === SAMPLE_ID ? sampleActivity() : user ? await getActivity(user) : null;
  if (!activity) return null;

  const days = activity.days;
  const lead = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const weeks = Math.ceil((lead + days.length) / 7);
  const months: string[] = Array(weeks).fill("");
  let last = -1;
  days.forEach((d, i) => {
    const m = Number(d.date.slice(5, 7)) - 1;
    if (m !== last && Number(d.date.slice(8, 10)) <= 7) { months[Math.floor((lead + i) / 7)] = MONTHS[m]; last = m; }
  });
  const active = days.filter(d => d.level > 0).length;
  const total = activity.total ?? active;
  const label = activity.total != null ? `${total.toLocaleString("en-US")} contributions in the last year` : `${active} active days in the last year`;

  return (
    <div className="ghm">
      <div className="ghm-head">
        <h2 className="ghm-title">GitHub activity</h2>
        <p className="ghm-sub">
          {activity.sample ? "Sample activity for this preview" : label}
          {!activity.sample && (
            <> · <a href={`https://github.com/${activity.user}`} target="_blank" rel="noopener noreferrer" data-track={`link:https://github.com/${activity.user}`}>@{activity.user} ↗</a></>
          )}
        </p>
      </div>
      <div className="ghm-scroll">
        <div className="ghm-cal" style={{ "--weeks": weeks } as React.CSSProperties}>
          <div className="ghm-months" aria-hidden="true">{months.map((m, i) => <span key={i}>{m}</span>)}</div>
          <div className="ghm-cells" role="img" aria-label={label}>
            {Array.from({ length: lead }, (_, i) => <i key={`p${i}`} className="ghm-cell ghm-pad" />)}
            {days.map(d => (
              <i key={d.date} className="ghm-cell" data-l={d.level} title={d.count === null ? d.date : `${d.count || "No"} contribution${d.count === 1 ? "" : "s"} · ${d.date}`} />
            ))}
          </div>
        </div>
      </div>
      <p className="ghm-legend" aria-hidden="true">Less <i className="ghm-cell" /><i className="ghm-cell" data-l="1" /><i className="ghm-cell" data-l="2" /><i className="ghm-cell" data-l="3" /><i className="ghm-cell" data-l="4" /> More</p>
    </div>
  );
}
