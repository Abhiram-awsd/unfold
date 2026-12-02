/* eslint-disable @next/next/no-img-element -- user images come from storage at any size; plain <img> keeps templates portable */
import { CursorBubble, HoverPreview, LocalTime, Magnet, Marquee, ViewCount } from "./components";
import { ContactForm } from "./ContactForm";
import { displayName, ed, firstName, initials, linkHost, meta, repoMeta, resumeLabel, rootAttrs, track, UnfoldBadge, year, type TemplateProps, groupAnchor, workGroups } from "./shared";
import { zoneFor } from "@/lib/timezone";
import "./creative.css";

/**
 * Creative: a studio-style portfolio.
 * A portrait over a soft ground with the name sliding past in huge type, a big statement,
 * work as large rows that float a preview and a "View" bubble at the cursor, and a dark closing band
 * with a magnetic round button, local time and socials. Sections rise in as they scroll into view (CSS only).
 */
export function Creative({ p, github }: TemplateProps) {
  const name = displayName(p.name);
  const first = p.name ? firstName(p.name) : name;
  const zone = zoneFor(p.location);
  const hasAbout = !!p.bio || p.skills.length > 0 || p.education.length > 0;
  const hasContact = !!p.email || p.links.length > 0 || p.contact || !!p.resume_url;
  const reach = p.email ? `mailto:${p.email}` : p.contact ? "#form" : null;

  return (
    <div className="cr" {...rootAttrs(p)}>
      <CursorBubble>
        <section className="cr-hero" aria-labelledby="cr-name">
          <header className="cr-wrap cr-top">
            <a className="cr-brand" href="#top" aria-label={`${name}, back to top`}>
              <span className="cr-brand-c" aria-hidden="true">©</span>
              <span className="cr-brand-roll"><span>by {first}</span><span aria-hidden="true">{name}</span></span>
            </a>
            <nav className="cr-nav" aria-label="Sections">
              {p.projects.length > 0 && <a href="#work">Work</a>}
              {hasAbout && <a href="#about">About</a>}
              {hasContact && <a href="#contact">Contact</a>}
            </nav>
          </header>

          <h1 id="cr-name" className="cr-sr" {...ed("name")}>{name}</h1>
          <div id="top" className="cr-portrait">
            {p.avatar_url ? <img src={p.avatar_url} alt={name} width={512} height={512} /> : <span className="cr-orb" aria-hidden="true">{initials(name)}</span>}
          </div>

          <div className="cr-wrap cr-hero-meta">
            {p.location && (
              <p className="cr-where">
                <span {...ed("location")}>Based in<br /><b>{p.location}</b></span>
                <span className="cr-globe" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" /><ellipse className="cr-globe-m" cx="12" cy="12" rx="4" ry="9.5" /><path d="M2.5 12h19" /></svg></span>
              </p>
            )}
            {p.headline && (
              <p className="cr-role" {...ed("headline")}><span className="cr-arrow" aria-hidden="true">↘</span>{p.headline}</p>
            )}
          </div>

          <Marquee className="cr-marquee" text={`${name} —`} />
        </section>

        {hasAbout && (
          <section id="about" className="cr-wrap cr-about" aria-label="About">
            {p.bio && <p className="cr-statement cr-rise" {...ed("bio")}>{p.bio}</p>}
            <div className="cr-aside cr-rise">
              {p.skills.length > 0 && (
                <div>
                  <h2 className="cr-label">What I do</h2>
                  <ul className="cr-skills" {...ed("skills")}>{p.skills.map(s => <li key={s}>{s}</li>)}</ul>
                </div>
              )}
              {p.education.length > 0 && (
                <div>
                  <h2 className="cr-label">Education</h2>
                  <ul className="cr-edu" {...ed("education")}>
                    {p.education.map((e, i) => <li key={i}><b>{e.school}</b>{(e.degree || e.period) && <span>{meta(e.degree, e.period)}</span>}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {workGroups(p.projects).map((g, gi) => (
          <section key={g.id} id={groupAnchor("work", g, gi)} className="cr-wrap cr-work" aria-labelledby={`cr-work-${g.id}`}>
            <h2 id={`cr-work-${g.id}`} className="cr-label cr-rise">{g.id === "experience" ? "Experience" : "Recent work"}</h2>
            <HoverPreview>
              <ol className="cr-rows">
                {g.items.map(pr => (
                  <li key={pr.id} className="cr-rise">
                    <details className="cr-row">
                      <summary data-cursor="View" data-preview={pr.image_url ?? undefined}>
                        <span className="cr-row-title" {...ed("project.title", pr.id)}>{pr.title}</span>
                        <span className="cr-row-meta">
                          {pr.organization && <span {...ed("project.organization", pr.id)}>{pr.organization}</span>}
                          {pr.period && <span {...ed("project.period", pr.id)}>{pr.period}</span>}
                        </span>
                      </summary>
                      <div className="cr-row-body">
                        {pr.image_url && <img className="cr-shot" src={pr.image_url} alt={pr.title} loading="lazy" decoding="async" />}
                        <div>
                          {pr.summary && <p className="cr-summary" {...ed("project.summary", pr.id)}>{pr.summary}</p>}
                          {pr.story && <p {...ed("project.story", pr.id)}>{pr.story}</p>}
                          {(pr.link_url || repoMeta(pr)) && (
                            <p className="cr-row-foot">
                              {pr.link_url && <a className="cr-pill" href={pr.link_url} target="_blank" rel="noopener noreferrer" {...track(`project:${pr.id}`)} {...ed("project.link_url", pr.id)}>{linkHost(pr.link_url)} ↗</a>}
                              {repoMeta(pr) && <span>{repoMeta(pr)}</span>}
                            </p>
                          )}
                        </div>
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
            </HoverPreview>
          </section>
        ))}
        {github && <section className="cr-wrap cr-gh cr-rise">{github}</section>}
      </CursorBubble>

      <section id="contact" className="cr-band" aria-label="Contact">
        <div className="cr-wrap">
          {hasContact && (
            <>
              <h2 className="cr-cta cr-rise">
                {p.avatar_url && <img src={p.avatar_url} alt="" width={64} height={64} />}
                <span>Let’s work<br />together</span>
              </h2>
              <div className="cr-rule">
                {reach && (
                  <Magnet className="cr-mag" strength={0.35}>
                    <a className="cr-round" href={reach} {...(p.email ? track("email") : {})}>Get in touch</a>
                  </Magnet>
                )}
              </div>
            </>
          )}
          {hasContact && (
            <div className="cr-reach">
              {p.email && <a className="cr-pill cr-pill-lg" href={`mailto:${p.email}`} {...track("email")} {...ed("email")}>{p.email}</a>}
              {p.resume_url && <a className="cr-pill cr-pill-lg" href={p.resume_url} {...track("resume")}>{resumeLabel(p.resume_url)}</a>}
            </div>
          )}
          {p.contact && <div id="form" className="cr-form"><ContactForm portfolioId={p.id} firstName={first} /></div>}

          <footer className="cr-foot">
            <dl>
              <div><dt>Edition</dt><dd>© {year()} {name}</dd></div>
              {zone && <div><dt>Local time</dt><dd><LocalTime zone={zone} /></dd></div>}
              {p.visits != null && <div><dt>Visits</dt><dd><ViewCount visits={p.visits} className="cr-views" /></dd></div>}
            </dl>
            <div className="cr-socials">
              {p.links.length > 0 && (
                <>
                  <span className="cr-foot-k">Socials</span>
                  <p {...ed("links")}>
                    {p.links.map(l => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" {...track(`link:${l.url}`)}>{l.label}</a>)}
                  </p>
                </>
              )}
              <UnfoldBadge show={p.show_badge} className="cr-badge" />
            </div>
          </footer>
        </div>
      </section>
    </div>
  );
}
