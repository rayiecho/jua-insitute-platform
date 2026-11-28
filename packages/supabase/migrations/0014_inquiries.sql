-- Jua Institute — messages from the public website: "Get involved"
-- (partner / sponsor / volunteer / company), "Want a hub in my village?" and
-- the Contact form. One table, with the form's own fields in `details`.

create table inquiries (
  id uuid primary key default gen_random_uuid(),
  -- get_involved | hub_request | contact
  kind text not null check (kind in ('get_involved', 'hub_request', 'contact')),
  -- for get_involved: partner | sponsor | volunteer | company | other
  topic text,
  name text not null,
  organisation text,
  email text,
  phone text,
  country text,
  village text,
  county text,
  message text,
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index idx_inquiries_created on inquiries(created_at desc);

-- Same pattern as every other table here: RLS on, accessed only through the
-- server's service-role client (see packages/supabase/README.md).
alter table inquiries enable row level security;
