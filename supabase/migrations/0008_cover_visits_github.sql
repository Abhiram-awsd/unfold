-- 0008: cover photo, public visit count and the GitHub contribution map switch.
-- portfolios.cover_url: an optional wide cover image (Minimal draws it as a tiled banner).
-- portfolios.show_github: show the GitHub contribution map (any template). On for Developer sites
--   that already showed it; off for everyone else until they tick it.
-- get_public_portfolio() also returns 'cover_url', 'show_github' and 'visits' (all-time page views;
-- only the count is exposed, never the view rows).

alter table public.portfolios
  add column if not exists cover_url text
    check (cover_url is null or cover_url ~* '^https://'),
  add column if not exists show_github boolean not null default false;

update public.portfolios set show_github = true where theme = 'developer';

grant update (cover_url, show_github) on public.portfolios to authenticated;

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
    'cover_url', p.cover_url,
    'show_github', p.show_github,
    'theme_options', p.theme_options,
    'contact', p.contact_enabled,
    'resume_url', p.resume_url,
    'visits', (select count(*) from public.page_views pv where pv.portfolio_id = p.id),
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
