import { describe, expect, it } from "vitest";
import { ResumeSchema, tidyResume } from "@/lib/parse-resume";
import { extractResume, mergeResumes } from "@/lib/parse-resume-local";

const read = (text: string) => tidyResume(extractResume(text));

const DESIGNER = `TARA VANCE
Senior Product Designer
Bengaluru, India | tara@example.com | +91 98765 43210
linkedin.com/in/taravance | taravance.design

SUMMARY
Product designer with eight years in health and finance. I turn complicated workflows into screens people can trust.

EXPERIENCE
Senior Product Designer
Northwind Health | Bengaluru | Jan 2021 – Present
• Redesigned the nurse dashboard used by 1,200 staff
• Cut charting time by 30% across 14 hospitals
Product Designer
Fintrust Bank | Mumbai | 2017 – 2020
• Rebuilt onboarding for the mobile banking app
• Lifted completed sign-ups by 22%

EDUCATION
Bachelor of Design, Interaction Design
Coastline School of Design, 2013 – 2017

SKILLS
Figma, Prototyping, User research, Design systems, Accessibility
`;

const STUDENT = `Rahul Verma
rahul.verma@example.com · github.com/rahulv · Hyderabad, India

EDUCATION
B.Tech in Computer Science, ABC Institute of Technology, 2020 – 2024
CGPA: 8.7

TECHNICAL SKILLS
Languages: Python, Java, TypeScript
Frameworks: React, Node.js, Django

PROJECTS
Campus Voice | React, Supabase
- Built a feedback app used by 900 students
- Added anonymous posting with moderation
Expense Splitter
- Wrote a Django API for splitting group bills
`;

// Text as a two-line PDF export often comes out: letter-spaced headings, no bullet glyphs, inline skills.
const PDF_STYLE = `Ana López
ana.lopez@example.com
https://github.com/analopez
W O R K   E X P E R I E N C E
Backend Engineer at Globex Corp
March 2022 - Present
Designed the billing service that processes 2M invoices a month.
Moved deploys from weekly to daily with a new CI pipeline.
Skills: Go, PostgreSQL, Kubernetes, AWS
`;

describe("rule-based resume reader", () => {
  it("reads a classic resume", () => {
    const r = read(DESIGNER);
    expect(ResumeSchema.safeParse(r).success).toBe(true);
    expect(r.name).toBe("Tara Vance");
    expect(r.email).toBe("tara@example.com");
    expect(r.location).toBe("Bengaluru, India");
    expect(r.headline).toBe("Senior Product Designer");
    expect(r.bio).toMatch(/^Product designer with eight years/);
    expect(r.links.map(l => l.label)).toEqual(["LinkedIn", "taravance.design"]);
    expect(r.skills).toEqual(["Figma", "Prototyping", "User research", "Design systems", "Accessibility"]);
    expect(r.education).toEqual([{ school: "Coastline School of Design", degree: "Bachelor of Design, Interaction Design", period: "2013–2017" }]);
    expect(r.projects).toHaveLength(2);
    expect(r.projects[0]).toMatchObject({
      title: "Senior Product Designer",
      organization: "Northwind Health",
      period: "Jan 2021–Present",
      summary: "Redesigned the nurse dashboard used by 1,200 staff.",
    });
    expect(r.projects[0].story).toContain("Cut charting time by 30% across 14 hospitals.");
    expect(r.projects[1]).toMatchObject({ title: "Product Designer", organization: "Fintrust Bank", period: "2017–2020" });
    expect(r.projects.map(p => p.kind)).toEqual(["experience", "experience"]);
  });

  it("reads a student resume with projects instead of jobs", () => {
    const r = read(STUDENT);
    expect(ResumeSchema.safeParse(r).success).toBe(true);
    expect(r.name).toBe("Rahul Verma");
    expect(r.location).toBe("Hyderabad, India");
    expect(r.links[0]).toEqual({ label: "GitHub", url: "https://github.com/rahulv" });
    expect(r.skills).toEqual(["Python", "Java", "TypeScript", "React", "Node.js", "Django"]);
    expect(r.education[0]).toMatchObject({ school: "ABC Institute of Technology", degree: "B.Tech in Computer Science", period: "2020–2024" });
    expect(r.projects.map(p => p.title)).toEqual(["Campus Voice", "Expense Splitter"]);
    expect(r.projects.map(p => p.kind)).toEqual(["project", "project"]);
    expect(r.projects[0].summary).toBe("Built a feedback app used by 900 students.");
    expect(r.bio).toContain("I work with Python, Java and TypeScript.");
  });

  it("copes with PDF-style text: spaced headings, no bullets, inline skills", () => {
    const r = read(PDF_STYLE);
    expect(r.name).toBe("Ana López");
    expect(r.links).toEqual([{ label: "GitHub", url: "https://github.com/analopez" }]);
    expect(r.skills).toEqual(["Go", "PostgreSQL", "Kubernetes", "AWS"]);
    expect(r.projects[0]).toMatchObject({ title: "Backend Engineer", organization: "Globex Corp", period: "March 2022–Present" });
    expect(r.projects[0].story).toContain("2M invoices a month.");
    expect(r.headline).toBe("Backend Engineer at Globex Corp");
  });

  it("never invents content for a near-empty resume", () => {
    const r = read("Sam Lee\nsam@example.com\nLooking for my first role in design and happy to learn.");
    expect(ResumeSchema.safeParse(r).success).toBe(true);
    expect(r).toMatchObject({ name: "Sam Lee", email: "sam@example.com", projects: [], education: [], skills: [], headline: "" });
  });

  it("doesn't mistake tool names for links", () => {
    const r = read("Lee Chen\nlee@example.com\nSKILLS\nASP.NET, Node.js, Vue.js");
    expect(r.links).toEqual([]);
    expect(r.skills).toEqual(["ASP.NET", "Node.js", "Vue.js"]);
  });
});

describe("merging AI and rules", () => {
  it("keeps the AI's writing and fills its gaps from the rules", () => {
    const rules = read(DESIGNER);
    const ai = { ...rules, headline: "Designing calm software for busy teams.", email: "tara@exarnple.com", education: [], links: [] };
    const merged = mergeResumes(ai, rules);
    expect(merged.headline).toBe("Designing calm software for busy teams.");
    expect(merged.email).toBe("tara@example.com"); // copied exactly by the rules
    expect(merged.education).toEqual(rules.education);
    expect(merged.links).toEqual(rules.links);
  });
});

describe("hybrid reading", () => {
  const file = Buffer.from(DESIGNER, "utf8");
  const env = { ...process.env };
  const realFetch = globalThis.fetch;
  const reset = () => {
    process.env = { ...env };
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.AI_PROVIDER;
    globalThis.fetch = realFetch;
  };

  it("works with no AI key", async () => {
    reset();
    const { readResume } = await import("@/lib/parse-resume");
    const { data, source } = await readResume(file, "txt");
    expect(source).toBe("rules");
    expect(data.name).toBe("Tara Vance");
  });

  it("falls back to the rules when the AI fails", async () => {
    reset();
    process.env.GEMINI_API_KEY = "test";
    globalThis.fetch = (async () => new Response("quota", { status: 429 })) as typeof fetch;
    const { readResume } = await import("@/lib/parse-resume");
    const { data, source } = await readResume(file, "txt");
    expect(source).toBe("rules");
    expect(data.projects[0].organization).toBe("Northwind Health");
    reset();
  });

  it("uses the AI's writing when the AI answers", async () => {
    reset();
    process.env.GEMINI_API_KEY = "test";
    const ai = { ...read(DESIGNER), headline: "Designing calm software for busy teams.", education: [] };
    globalThis.fetch = (async () =>
      Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(ai) }] } }] })) as typeof fetch;
    const { readResume } = await import("@/lib/parse-resume");
    const { data, source } = await readResume(file, "txt");
    expect(source).toBe("ai+rules");
    expect(data.headline).toBe("Designing calm software for busy teams.");
    expect(data.education).toHaveLength(1); // filled in by the rules
    reset();
  });

  it("still rejects a file with no text", async () => {
    reset();
    const { readResume, ResumeParseError } = await import("@/lib/parse-resume");
    await expect(readResume(Buffer.from("   "), "txt")).rejects.toBeInstanceOf(ResumeParseError);
  });
});
