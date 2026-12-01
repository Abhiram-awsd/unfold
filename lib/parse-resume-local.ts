import { labelForUrl, normalizeUrl } from "@/lib/links";
import type { ResumeData } from "@/lib/parse-resume";

/**
 * Free resume reader: turns the plain text of a resume into ResumeData with rules, no AI and no cost.
 *
 * Facts (name, email, links, location, skills, dates, schools, roles, employers, bullet points) are
 * copied as written. Headline, bio and project stories are assembled from the resume's own words and
 * never invented: a bio is a plain sentence built from the role, years and employers found in the file.
 *
 * parse-resume.ts uses this on its own when no AI key is set, as the fallback when AI fails or is slow,
 * and to fill any field the AI left empty. Pure and synchronous, so it is easy to test.
 */
export function extractResume(text: string): ResumeData {
  const lines = toLines(text);
  const { header, sections } = splitSections(lines);
  const all = lines.map(l => l.text).join("\n");
  const byKind = (k: Kind) => sections.filter(s => s.kind === k).flatMap(s => s.lines);

  const email = EMAIL.exec(all)?.[0] ?? null;
  const name = findName(header.length ? header : lines.slice(0, 6));
  const headerParts = header.flatMap(l => splitParts(l.text, false));
  const location = headerParts.find(p => isLocation(p) && p !== name) ?? null;
  const headerRole =
    headerParts.find(p => p !== name && ROLE.test(p) && p.split(/\s+/).length <= 8 && !/[@\d]/.test(p) && !isUrlish(p)) ?? null;

  const experience = entriesFrom(byKind("experience")).map(e => toProject(e, "experience")).filter(isProject);
  const projects = entriesFrom(byKind("projects")).map(e => toProject(e, "projects")).filter(isProject);
  const education = educationFrom(byKind("education"));

  const skillLines = byKind("skills");
  const skills = skillLines.length ? skillsFrom(skillLines) : knownSkillsIn(all);

  const summaryLines = byKind("summary");
  const headerParagraph = header.find(l => l.text.length > 80 && !EMAIL.test(l.text) && !isUrlish(l.text));
  const ownWords = summaryLines.length ? summaryLines.map(l => l.text).join(" ") : (headerParagraph?.text ?? "");

  const role = headerRole ?? experience[0]?.title ?? null;
  const headline = cutWords(
    headerRole ?? (experience[0] ? [experience[0].title, experience[0].organization].filter(Boolean).join(" at ") : ""),
    12,
  );
  const bio = ownWords ? firstSentences(ownWords, 3, 600) : templateBio(role, experience, skills);

  return {
    name,
    headline,
    bio,
    location,
    email,
    skills: skills.slice(0, 15),
    links: linksIn(all, header.map(l => l.text).join("\n")),
    education,
    projects: [...experience, ...projects].slice(0, 8),
  };
}

/**
 * Combines an AI result with the rule-based one: the AI's writing wins, the rules fill whatever the
 * AI left empty. Email and links come from the rules first, because pattern matching copies them exactly.
 */
export function mergeResumes(ai: ResumeData, rules: ResumeData): ResumeData {
  const seen = new Set<string>();
  return {
    name: ai.name || rules.name,
    headline: ai.headline || rules.headline,
    bio: ai.bio || rules.bio,
    location: ai.location || rules.location,
    email: rules.email || ai.email,
    skills: ai.skills.length ? ai.skills : rules.skills,
    links: [...rules.links, ...ai.links].filter(l => !seen.has(l.url.toLowerCase()) && !!seen.add(l.url.toLowerCase())),
    education: ai.education.length ? ai.education : rules.education,
    projects: ai.projects.length ? ai.projects : rules.projects,
  };
}

/* ---------- Lines and sections ---------- */

interface Line {
  text: string;
  bullet: boolean;
  /** The line before whitespace was collapsed: "W O R K   E X P E R I E N C E" needs its wide gaps. */
  raw?: string;
}

type Kind = "summary" | "experience" | "projects" | "education" | "skills" | "other";

const BULLET = /^\s*(?:[•●▪◦■□➢➤►▸‣⁃∙·*]|[-–—](?=\s)|\d{1,2}[.)](?=\s))\s*/;

function toLines(text: string): Line[] {
  const out: Line[] = [];
  const raw = text.replace(/\r/g, "").replace(/[\u00a0\u2007\u202f]/g, " ").split("\n");
  for (const row of raw) {
    // PDF extraction sometimes puts several bullets on one line.
    for (const piece of row.split(/\s+(?=[•●▪◦■➢➤►▸]\s)/)) {
      const bullet = BULLET.test(piece);
      const t = piece.replace(BULLET, "").replace(/[ \t]+/g, " ").trim();
      if (t) out.push({ text: t, bullet, raw: piece.replace(BULLET, "").trim() });
    }
  }
  return out;
}

const HEADINGS: Array<[RegExp, Kind]> = [
  [/^(professional |career |personal )?(summary|profile|objective|about( me)?|introduction)$/, "summary"],
  [/^((work|professional|relevant|industry|employment|career) )?(experience|employment)( history)?$/, "experience"],
  [/^(work history|career history|internships?|volunteer(ing)?( experience)?|leadership( experience)?|freelance( work)?)$/, "experience"],
  [/^((personal|academic|selected|key|side|notable|featured|technical) )?(projects|portfolio)$|^selected work$/, "projects"],
  [
    /^(education|academics?|academic background|qualifications|certifications?|licenses( (and|&) certifications)?|courses|training|education (and|&) (certifications|training))$/,
    "education",
  ],
  [
    /^((technical|core|key|professional) )?(skills|competencies|technologies|tools|tech stack|toolkit|expertise)$|^skills (and|&) (tools|technologies|expertise|interests)$/,
    "skills",
  ],
  [
    /^(languages|interests|hobbies|awards|honou?rs|achievements|awards (and|&) achievements|publications|references|activities|extracurricular( activities)?|additional information|personal details)$/,
    "other",
  ],
];

function headingKind(line: string): Kind | null {
  let t = line.trim();
  if (t.length > 48) return null;
  // "E X P E R I E N C E" or "W O R K   E X P E R I E N C E"
  if (/^(?:[A-Za-z]\s+){2,}[A-Za-z]$/.test(t)) t = t.split(/\s{2,}/).map(w => w.replace(/\s/g, "")).join(" ");
  t = t
    .toLowerCase()
    .replace(/^[#\-–—•\s]+/, "")
    .replace(/[\s:：|\-–—]+$/, "")
    .replace(/\s+/g, " ");
  for (const [re, kind] of HEADINGS) if (re.test(t)) return kind;
  return null;
}

function splitSections(lines: Line[]) {
  const header: Line[] = [];
  const sections: Array<{ kind: Kind; lines: Line[] }> = [];
  let current: { kind: Kind; lines: Line[] } | null = null;
  for (const l of lines) {
    const kind = l.bullet ? null : headingKind(l.raw ?? l.text);
    if (kind) {
      // "Languages" under Skills usually lists programming languages: stay in Skills.
      if (kind === "other" && current?.kind === "skills" && /^languages/i.test(l.text)) continue;
      current = { kind, lines: [] };
      sections.push(current);
      continue;
    }
    // "Skills: Figma, React" on one line, wherever it is.
    const inline = /^([A-Za-z][A-Za-z &]{2,30}?)\s*[:：]\s*(.+)$/.exec(l.text);
    if (inline && !l.bullet && current?.kind !== "skills" && headingKind(inline[1]) === "skills") {
      sections.push({ kind: "skills", lines: [{ text: inline[2], bullet: false }] });
      continue;
    }
    (current ? current.lines : header).push(l);
  }
  return { header, sections };
}

/* ---------- Patterns ---------- */

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const DATE = `(?:${MONTH},?\\s*'?\\d{2,4}|\\d{1,2}[/.-](?:19|20)\\d{2}|(?:19|20)\\d{2})`;
const END = `(?:${DATE}|present|current|now|today|ongoing|date)`;
const PERIOD = new RegExp(`(?<![\\w])(?:${DATE}\\s*(?:[-–—~]|to|until|till)\\s*${END}|${DATE})(?![\\w])`, "i");

const ROLE =
  /\b(engineer|developer|designer|manager|intern|internship|analyst|lead|consultant|architect|scientist|specialist|director|founder|co-founder|head|officer|associate|coordinator|assistant|researcher|writer|editor|administrator|technician|teacher|tutor|trainee|volunteer|owner|freelancer|strategist|marketer|programmer|accountant|nurse|executive|representative|supervisor|president|vp|cto|ceo|cfo|coo|scrum master|artist|illustrator|photographer|producer|instructor|professor|lecturer|fellow|apprentice|captain|secretary|chair)\b/i;
const ORG =
  /\b(inc|llc|ltd|limited|pvt|private|corp|corporation|company|group|technologies|technology|labs?|solutions|systems|software|studios?|agency|consulting|bank|health|university|college|institute|school|foundation|gmbh|plc|ventures|partners|services|media|digital|networks?|global|international|hospital)\b/i;
const NOISE = /^(remote|hybrid|on-?site|full[- ]?time|part[- ]?time|contract|permanent|temporary|present|current)$/i;
const LOCATION = /^[\p{Lu}][\p{L}.'’-]*(?:\s[\p{Lu}][\p{L}.'’-]*){0,2},\s*[\p{Lu}][\p{L}.'’-]*(?:\s[\p{Lu}][\p{L}.'’-]*){0,2}$/u;

const SCHOOL =
  /\b(university|universit[éeà]|universidad|college|institute|institution|school|academy|polytechnic|iit|nit|iiit|bootcamp|conservatory|coursera|udemy|edx)\b/i;
const DEGREE =
  /\b(bachelor'?s?|master'?s?|b\.?\s?tech|m\.?\s?tech|b\.?\s?e|m\.?\s?e|b\.?\s?sc|m\.?\s?sc|b\.?\s?s|m\.?\s?s|b\.?\s?a|m\.?\s?a|b\.?\s?com|m\.?\s?com|bba|mba|bca|mca|ph\.?\s?d|doctorate|diploma|degree|certificate|certification|certified|associate'?s?|high school|higher secondary|secondary|hsc|ssc|cbse|icse|a-levels?|gcse)\b/i;

const isLocation = (p: string) => p.length <= 48 && (LOCATION.test(p) || /^remote$/i.test(p));
const isUrlish = (p: string) => /https?:\/\/|www\.|\.(com|io|dev|me|net|org|in)\b\/?/i.test(p);

/** Splits a header-style line on the separators resumes use between title, employer, place and dates. */
function splitParts(t: string, commas = true): string[] {
  const sep = commas
    ? /\s*(?:\||•|·|●|\s[–—-]\s|\t|\s{3,}|,\s+|\s+at\s+|\s+@\s+)\s*/i
    : /\s*(?:\||•|·|●|\s[–—-]\s|\t|\s{3,})\s*/;
  return t
    .split(sep)
    .map(p => p.replace(/^[(\[]+|[)\]]+$/g, "").trim())
    .filter(Boolean);
}

/** Finds a date or date range, returns it tidied and the line without it. */
function takePeriod(t: string): { period: string | null; rest: string } {
  const m = PERIOD.exec(t);
  if (!m) return { period: null, rest: t };
  const rest = (t.slice(0, m.index) + " " + t.slice(m.index + m[0].length))
    .replace(/\(\s*\)/g, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s|,–—\-(]+|[\s|,–—\-(]+$/g, "")
    .trim();
  const period = m[0].replace(/\s*(?:[-–—~]|\bto\b|\buntil\b|\btill\b)\s*/i, "–").replace(/\s+/g, " ");
  return { period, rest };
}

/* ---------- Name and links ---------- */

function findName(lines: Line[]): string {
  const candidates: string[] = [];
  for (const l of lines.slice(0, 6)) for (const p of splitParts(l.text, false)) candidates.push(p);
  const ok = (p: string, minWords: number) => {
    const words = p.split(/\s+/);
    return (
      p.length >= 2 &&
      p.length <= 50 &&
      words.length >= minWords &&
      words.length <= 5 &&
      /^[\p{L}][\p{L}.'’\- ]*$/u.test(p) &&
      !headingKind(p) &&
      !ROLE.test(p) &&
      !/^(resume|résumé|curriculum vitae|cv)$/i.test(p)
    );
  };
  const found = candidates.find(p => ok(p, 2)) ?? candidates.find(p => ok(p, 1)) ?? "";
  return found === found.toUpperCase() ? titleCase(found) : found;
}

function titleCase(s: string): string {
  return s.toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
}

const URL_IN_TEXT =
  /\b(?:https?:\/\/)?(?:www\.)?(?:[a-z0-9-]+\.)+(?:com|net|org|io|dev|me|co|in|ai|app|design|site|xyz|page|tech|art|studio|info|us|uk|ca)\b(?:\/[^\s,;|()<>"']*)?/gi;
const PROFILE_SITE = /(linkedin|github|gitlab|behance|dribbble|medium|twitter|x|instagram|youtube|kaggle|figma|stackoverflow)\.com|behance\.net|youtu\.be/i;

/** Links written in the resume. Bare domains count only in the header or on profile sites (so "ASP.NET" isn't a link). */
function linksIn(all: string, header: string): ResumeData["links"] {
  const withoutEmails = (s: string) => s.replace(new RegExp(EMAIL.source, "g"), " ");
  const headerText = withoutEmails(header);
  const out: ResumeData["links"] = [];
  const seen = new Set<string>();
  for (const m of withoutEmails(all).matchAll(URL_IN_TEXT)) {
    const raw = m[0].replace(/[.)]+$/, "");
    const strong = /^(https?:\/\/|www\.)/i.test(raw) || raw.includes("/") || PROFILE_SITE.test(raw) || headerText.includes(raw);
    if (!strong) continue;
    const url = normalizeUrl(raw);
    if (!url || seen.has(url.toLowerCase())) continue;
    seen.add(url.toLowerCase());
    out.push({ label: labelForUrl(url), url });
  }
  return out.slice(0, 6);
}

/* ---------- Experience and projects ---------- */

interface Entry {
  head: string[];
  bullets: string[];
}

function looksLikeHead(t: string): boolean {
  if (t.length <= 90 && PERIOD.test(t)) return true;
  if (t.length > 90 || /[.;]$/.test(t)) return false;
  const words = t.split(/\s+/);
  if (words.length <= 10 && (ROLE.test(t) || ORG.test(t))) return true;
  const caps = words.filter(w => /^[\p{Lu}\d&(]/u.test(w)).length;
  return words.length <= 8 && caps / words.length >= 0.6;
}

function entriesFrom(lines: Line[]): Entry[] {
  const entries: Entry[] = [];
  let e: Entry | null = null;
  let lastWasContent = false;
  for (const l of lines) {
    const content = l.bullet || !looksLikeHead(l.text);
    // A wrapped bullet: the next line carries on in lower case.
    if (!l.bullet && e?.bullets.length && lastWasContent && /^\p{Ll}/u.test(l.text)) {
      e.bullets[e.bullets.length - 1] += ` ${l.text}`;
      continue;
    }
    if (content) {
      if (!e) entries.push((e = { head: [], bullets: [] }));
      e.bullets.push(l.text);
      lastWasContent = true;
    } else {
      if (!e || (lastWasContent && e.bullets.length) || e.head.length >= 3) entries.push((e = { head: [], bullets: [] }));
      e.head.push(l.text);
      lastWasContent = false;
    }
  }
  return entries;
}

type Project = ResumeData["projects"][number];
const isProject = (p: Project | null): p is Project => p !== null;

function toProject(e: Entry, kind: "experience" | "projects"): Project | null {
  let period: string | null = null;
  const parts: string[] = [];
  for (const h of e.head) {
    const t = takePeriod(h);
    period ??= t.period;
    parts.push(...splitParts(t.rest));
  }
  const useful = parts.filter(p => !NOISE.test(p) && !isLocation(p) && !isUrlish(p));
  let title = kind === "experience" ? useful.find(p => ROLE.test(p)) : undefined;
  title ??= useful[0];
  let organization =
    kind === "experience" ? (useful.find(p => p !== title && ORG.test(p)) ?? useful.find(p => p !== title) ?? null) : (useful.find(p => p !== title && ORG.test(p)) ?? null);

  const sentences = e.bullets.map(asSentence).filter(Boolean);
  if (!title) {
    if (!sentences.length) return null;
    title = organization ?? cutWords(sentences[0].replace(/[.!?]$/, ""), 5);
    if (title === organization) organization = null;
  }
  return {
    kind: kind === "experience" ? "experience" : "project",
    title: cutChars(title, 60),
    organization: organization ? cutChars(organization, 80) : null,
    period,
    summary: sentences[0] ?? "",
    story: sentences.slice(0, 4).join(" "),
  };
}

/* ---------- Education ---------- */

function educationFrom(lines: Line[]): ResumeData["education"] {
  const out: ResumeData["education"] = [];
  let cur: { school: string | null; degree: string | null; period: string | null } | null = null;
  const flush = () => {
    if (cur && (cur.school || cur.degree)) out.push({ school: (cur.school ?? cur.degree)!, degree: cur.school ? cur.degree : null, period: cur.period });
    cur = null;
  };
  for (const l of lines) {
    const { period, rest } = takePeriod(l.text);
    if (/^(gpa|cgpa|grade|percentage|relevant coursework|coursework|courses|honou?rs|thesis|activities)\b/i.test(rest) || (l.bullet && cur?.school)) {
      if (cur && period && !cur.period) cur.period = period;
      continue;
    }
    let school: string | null = null;
    let degree: string | null = null;
    let afterDegree = false;
    for (const p of splitParts(rest).filter(p => !isLocation(p))) {
      if (!school && SCHOOL.test(p)) {
        school = p;
        afterDegree = false;
      } else if (!degree && DEGREE.test(p)) {
        degree = p;
        afterDegree = true;
      } else if (afterDegree && !school && degree) {
        degree += `, ${p}`; // "Bachelor of Technology, Computer Science"
      }
    }
    // A certificate line: "AWS Certified Developer | Amazon Web Services"
    if (degree && !school && /certif/i.test(degree)) {
      const issuer = splitParts(rest).find(p => p !== degree && !degree!.includes(p) && !isLocation(p));
      if (issuer) school = issuer;
    }
    if (!school && !degree) {
      if (!cur && !l.bullet && rest) school = splitParts(rest)[0] ?? null;
      else {
        if (cur && period && !cur.period) cur.period = period;
        continue;
      }
    }
    const c = cur as { school: string | null; degree: string | null; period: string | null } | null;
    if (!c || (school && c.school) || (degree && c.degree)) {
      flush();
      cur = { school: null, degree: null, period: null };
    }
    const target = cur!;
    if (school) target.school = cutChars(school, 120);
    if (degree) target.degree = cutChars(degree, 120);
    if (period && !target.period) target.period = period;
  }
  flush();
  return out.slice(0, 5);
}

/* ---------- Skills ---------- */

function skillsFrom(lines: Line[]): string[] {
  const out: string[] = [];
  for (const l of lines) {
    const t = l.text.replace(/^[^:：]{2,30}[:：]\s*/, ""); // "Languages: Python, Go"
    for (const s of t.split(/\s*(?:[,;|•·●▪]|\s\/\s|\s[–—-]\s|\t)\s*/)) {
      const v = s.replace(/^(and|&)\s+/i, "").replace(/[.;:]+$/, "").trim();
      if (v && v.length <= 32 && v.split(/\s+/).length <= 4 && !/^\d+$/.test(v)) out.push(v);
    }
  }
  return dedupe(out);
}

const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "Python", "Java", "Kotlin", "Swift", "Rust", "Golang", "C++", "C#", "PHP", "Ruby", "SQL",
  "HTML", "CSS", "React", "Next.js", "Vue", "Angular", "Svelte", "Node.js", "Express", "Django", "Flask", "Spring",
  "GraphQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Firebase", "Supabase", "AWS", "Azure", "GCP", "Docker",
  "Kubernetes", "Terraform", "Git", "Linux", "TensorFlow", "PyTorch", "Pandas", "NumPy", "Tableau", "Power BI", "Excel",
  "Figma", "Sketch", "Adobe XD", "Photoshop", "Illustrator", "InDesign", "After Effects", "Premiere Pro", "Blender",
  "Framer", "Webflow", "Jira", "Notion", "Salesforce", "HubSpot", "SEO", "Google Analytics", "User research",
  "Prototyping", "Wireframing", "Design systems", "Accessibility", "Agile", "Scrum",
];

/** Without a Skills section, picks well-known tools that the resume mentions. */
function knownSkillsIn(all: string): string[] {
  return KNOWN_SKILLS.filter(s => new RegExp(`(?<![\\w.+#])${s.replace(/[.+#]/g, "\\$&")}(?![\\w+#])`, "i").test(all));
}

/* ---------- Writing from the resume's own words ---------- */

function templateBio(role: string | null, experience: Project[], skills: string[]): string {
  const orgs = dedupe(experience.map(p => p.organization).filter((o): o is string => !!o)).slice(0, 3);
  const years = yearsOf(experience.map(p => p.period));
  const parts: string[] = [];
  if (role) {
    const article = /^[aeiou]/i.test(role) ? "an" : "a";
    parts.push(`I'm ${article} ${role}${years ? ` with ${years} years of experience` : ""}${orgs.length ? ` at ${list(orgs)}` : ""}.`);
  } else if (orgs.length) {
    parts.push(`I've worked at ${list(orgs)}.`);
  }
  if (skills.length) parts.push(`I work with ${list(skills.slice(0, 3))}.`);
  return parts.join(" ");
}

/** Whole years between the earliest start and the latest end ("Present" counts as this year). */
function yearsOf(periods: Array<string | null>): number | null {
  const now = new Date().getFullYear();
  let start = Infinity;
  let end = -Infinity;
  for (const p of periods) {
    if (!p) continue;
    for (const y of p.match(/(?:19|20)\d{2}/g) ?? []) {
      start = Math.min(start, +y);
      end = Math.max(end, +y);
    }
    if (/present|current|now|today|ongoing/i.test(p)) end = Math.max(end, now);
  }
  const years = end - start;
  return Number.isFinite(years) && years >= 1 && years <= 50 ? years : null;
}

const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

function asSentence(s: string): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (!t) return "";
  const first = t.charAt(0).toUpperCase() + t.slice(1);
  return /[.!?]$/.test(first) ? first : `${first}.`;
}

function firstSentences(s: string, n: number, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  const sentences = t.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? [t];
  return cutChars(sentences.slice(0, n).join(" ").replace(/\s+/g, " ").trim(), max);
}

function cutWords(s: string, n: number): string {
  const words = s.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, n).join(" ");
}

function cutChars(s: string, n: number): string {
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), Math.floor(n * 0.6))).trim();
}

function dedupe(xs: string[]): string[] {
  const seen = new Set<string>();
  return xs.filter(x => !seen.has(x.toLowerCase()) && !!seen.add(x.toLowerCase()));
}
