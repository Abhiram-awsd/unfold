import { describe, expect, it } from "vitest";
import { groupAnchor, workGroups, type Project } from "@/app/_templates/shared";
import { cleanPublic } from "@/lib/data/public";
import { tidyResume } from "@/lib/parse-resume";

const item = (id: string, kind: Project["kind"]): Project => ({
  id, kind, title: id, organization: null, period: null, summary: "", story: "", image_url: null, link_url: null, stars: null, language: null,
});

describe("experience and projects", () => {
  it("puts jobs and projects in separate groups, keeping their order", () => {
    const groups = workGroups([item("a", "project"), item("b", "experience"), item("c", "project"), item("d", "experience")]);
    expect(groups.map(g => [g.id, g.items.map(i => i.id)])).toEqual([
      ["experience", ["b", "d"]],
      ["projects", ["a", "c"]],
    ]);
  });

  it("leaves out an empty group and keeps the template's anchor on the first one", () => {
    const groups = workGroups([item("a", "project")]);
    expect(groups.map(g => g.id)).toEqual(["projects"]);
    expect(groupAnchor("work", groups[0], 0)).toBe("work");
    expect(groupAnchor("work", groups[0], 1)).toBe("work-projects");
  });

  it("treats rows from before the kind column as projects", () => {
    const p = cleanPublic({ projects: [{ id: "x", title: "Old row" }] });
    expect(p.projects[0].kind).toBe("project");
  });

  it("guesses the kind when the AI leaves it out", () => {
    const base = { name: "A", headline: "", bio: "", location: null, email: null, skills: [], links: [], education: [] };
    const r = tidyResume({ ...base, projects: [
      { title: "Designer", organization: "Acme", period: null, summary: "", story: "" },
      { title: "Side thing", organization: null, period: null, summary: "", story: "" },
    ] });
    expect(r.projects.map(p => p.kind)).toEqual(["experience", "project"]);
  });
});
