-- Experience vs projects: templates show jobs and side/academic projects in separate sections.

alter table public.projects
  add column if not exists kind text not null default 'project'
  check (kind in ('experience', 'project'));

-- Existing rows: anything tied to an employer and not imported from GitHub is a job.
update public.projects
set kind = 'experience'
where organization is not null and organization <> '' and repo is null
  and organization !~* '^(side|personal|academic|university|college|school|hackathon|freelance project)';

-- Same function as 0004, plus 'kind'.
create or replace function public.get_public_portfolio(site text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'slug', p.slug,
    'theme', p.theme,
    'show_badge', p.show_badge,
    'name', p.name,
    'headline', p.headline,
    'bio', p.bio,
    'location', p.location,
    'email', case when p.show_email then p.email end,
    'skills', to_jsonb(p.skills),
    'links', p.links,
    'education', p.education,
    'avatar_url', p.avatar_url,
    'theme_options', p.theme_options,
    'contact', p.contact_enabled,
    'resume_url', p.resume_url,
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', pr.id,
        'kind', pr.kind,
        'title', pr.title,
        'organization', pr.organization,
        'period', pr.period,
        'summary', pr.summary,
        'story', pr.story,
        'image_url', pr.image_url,
        'link_url', pr.link_url,
        'stars', pr.stars,
        'language', pr.language
      ) order by pr.position, pr.created_at)
      from public.projects pr
      where pr.portfolio_id = p.id and pr.approved  -- drafts never go public
    ), '[]'::jsonb)
  )
  from public.portfolios p
  where p.published
    and (p.slug = lower(site) or p.custom_domain = lower(site))
  limit 1;
$$;
