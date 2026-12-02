/* eslint-disable @next/next/no-img-element -- user images come from storage at any size; plain <img> keeps templates portable */
import { Fragment } from "react";
import { ClickSpark, Decrypt, HoverPreview, LocalTime, Magnet, TileBanner, ViewCount } from "./components";
import { ContactForm } from "./ContactForm";
import { displayName, ed, firstName, initials, linkHost, meta, repoMeta, resumeLabel, rootAttrs, track, UnfoldBadge, year, type TemplateProps, groupAnchor, workGroups } from "./shared";
import { zoneFor } from "@/lib/timezone";
import "./minimal.css";

const step = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** A section heading that scrambles into place; the readable copy stays for screen readers. */
function Label({ id, text }: { id: string; text: string }) {
  return (
    <h2 id={id} className="mn-label">
      <span className="mn-sr">{text}</span>
      <Decrypt text={text} />
    </h2>
  );
}

/**
 * Minimal: one quiet column. A cover photo drawn as interactive tiles (or an accent pattern without one),
 * a profile row (photo, name, headline, location with live local time, visit count), then work,
 * education, skills and contact. Case studies sit inside native <details>, so they work without JavaScript.
 * Interactions come from ./components and all stand still for reduced-motion users.
 */
export function Minimal({ p, github }: TemplateProps) {
  const name = displayName(p.name);
  const zone = zoneFor(p.location);
  const words = name.split(/\s+/).filter(Boolean);
  const hasAbout = p.skills.length > 0 || p.education.length > 0;
  const hasContact = !!p.email || p.links.length > 0 || p.contact; // the résumé link lives in the intro

  return (
    <div className="mn" {...rootAttrs(p)}>
      <ClickSpark />
      <div className="mn-col">
        <header className="mn-top mn-in" style={step(0)}>
          <a className="mn-brand" href="#top" {...ed("name")}>{name}</a>
          <nav className="mn-nav" aria-label="Sections">
            {p.projects.length > 0 && <a href="#work">Work</a>}
            {hasAbout && <a href="#about">About</a>}
            {hasContact && <a href="#contact">Contact</a>}
          </nav>
        </header>

        <TileBanner
          className="mn-banner mn-in"
          src={p.cover_url}
          label={p.cover_url ? `Cover image for ${name}, shown as small tiles` : "Decorative tile pattern"}
        />

        <section id="top" className="mn-profile">
          <div className="mn-avatar mn-in" style={step(1)}>
            {p.avatar_url ? <img src={p.avatar_url} alt={name} width={256} height={256} /> : <span aria-hidden="true">{initials(name)}</span>}
          </div>
          <div className="mn-who">
            <h1 {...ed("name")}>
              {words.map((w, i) => <Fragment key={i}>{i > 0 && " "}<span className="mn-w" style={{ "--w": i } as React.CSSProperties}>{w}</span></Fragment>)}
            </h1>
            {p.headline && <p className="mn-role mn-in" style={step(2)} {...ed("headline")}>{p.headline}</p>}
            {(p.location || zone) && (
              <p className="mn-meta mn-in" style={step(3)}>
                {p.location && <span {...ed("location")}>{p.location}</span>}
                {zone && <span><i className="mn-dot" aria-hidden="true" /><LocalTime zone={zone} compare className="mn-time" /></span>}
              </p>
            )}
          </div>
          <ViewCount visits={p.visits} className="mn-views mn-in" />
        </section>

        <div className="mn-in" style={step(4)}>
          {p.bio && <p className="mn-intro" {...ed("bio")}>{p.bio}</p>}
          <Magnet className="mn-links">
            {p.projects.length > 0 && <a href="#work">Selected work</a>}
            {p.email && <a href={`mailto:${p.email}`} {...track("email")}>Email me</a>}
            {!p.email && p.contact && <a href="#contact">Get in touch</a>}
            {p.resume_url && <a href={p.resume_url} {...track("resume")}>{resumeLabel(p.resume_url)}</a>}
          </Magnet>
        </div>

        <main>
          {workGroups(p.projects).map((g, gi) => (
            <section key={g.id} id={groupAnchor("work", g, gi)} className="mn-section mn-in" style={step(5)} aria-labelledby={`mn-work-${g.id}`}>
              <Label id={`mn-work-${g.id}`} text={g.label} />
              <HoverPreview>
                <ul className="mn-work">
                  {g.items.map(pr => (
                    <li key={pr.id}>
                      <details className="mn-item">
                        <summary data-preview={pr.image_url ?? undefined}>
                          <span className="mn-period" {...ed("project.period", pr.id)}>{pr.period}</span>
                          <span className="mn-title">
                            <b {...ed("project.title", pr.id)}>{pr.title}</b>
                            {pr.organization && <span className="mn-muted" {...ed("project.organization", pr.id)}>{pr.organization}</span>}
                          </span>
                          <span className="mn-plus" aria-hidden="true" />
                        </summary>
                        <div className="mn-body">
                          {pr.image_url && <img className="mn-shot" src={pr.image_url} alt={pr.title} loading="lazy" decoding="async" />}
                          {pr.summary && <p className="mn-summary" {...ed("project.summary", pr.id)}>{pr.summary}</p>}
                          {pr.story && <p {...ed("project.story", pr.id)}>{pr.story}</p>}
                          {(pr.link_url || repoMeta(pr)) && (
                            <p className="mn-proj-foot">
                              {pr.link_url && <a className="mn-visit" href={pr.link_url} target="_blank" rel="noopener noreferrer" {...track(`project:${pr.id}`)} {...ed("project.link_url", pr.id)}>{linkHost(pr.link_url)} ↗</a>}
                              {repoMeta(pr) && <span>{repoMeta(pr)}</span>}
                            </p>
                          )}
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </HoverPreview>
            </section>
          ))}

          {hasAbout && <span id="about" className="mn-anchor" />}
          {p.education.length > 0 && (
            <section className="mn-section mn-in" style={step(6)} aria-labelledby="mn-edu">
              <Label id="mn-edu" text="Education" />
              <ul className="mn-edu" {...ed("education")}>
                {p.education.map((e, i) => (
                  <li key={i}>
                    <span className="mn-period">{e.period}</span>
                    <span className="mn-title"><b>{e.school}</b>{e.degree && <span className="mn-muted">{e.degree}</span>}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.skills.length > 0 && (
            <section className="mn-section mn-in" style={step(6)} aria-labelledby="mn-skills">
              <Label id="mn-skills" text="Skills" />
              <ul className="mn-skills" {...ed("skills")}>
                {p.skills.map(s => <li key={s}>{s}</li>)}
              </ul>
            </section>
          )}

          {github && <section className="mn-section mn-in mn-gh" style={step(7)}>{github}</section>}

          {hasContact && (
            <section id="contact" className="mn-section mn-in" style={step(7)} aria-labelledby="mn-contact">
              <Label id="mn-contact" text="Contact" />
              <div className="mn-contact">
                {p.email && <a className="mn-email" href={`mailto:${p.email}`} {...track("email")} {...ed("email")}>{p.email}</a>}
                {p.links.length > 0 && (
                  <p className="mn-links mn-links-list" {...ed("links")}>
                    {p.links.map(l => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" {...track(`link:${l.url}`)}>{l.label} ↗</a>)}
                  </p>
                )}
                {p.contact && <ContactForm portfolioId={p.id} firstName={p.name ? firstName(p.name) : ""} />}
              </div>
            </section>
          )}
        </main>

        <footer className="mn-foot">
          <span>© {year()} {meta(name)}</span>
          <UnfoldBadge show={p.show_badge} className="mn-badge" />
        </footer>
      </div>
    </div>
  );
}
