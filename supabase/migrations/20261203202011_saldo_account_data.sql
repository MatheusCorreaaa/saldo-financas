create table public.saldo_account_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null,
  version integer not null default 1 check (version > 0),
  constraint saldo_account_data_payload_shape check ((
    jsonb_typeof(payload) = 'object'
    and jsonb_typeof(payload -> 'transactions') = 'array'
    and jsonb_typeof(payload -> 'budgets') = 'array'
    and jsonb_typeof(payload -> 'recurring') = 'array'
    and jsonb_typeof(payload -> 'goal') in ('null', 'object')
    and jsonb_typeof(payload #> '{settings,categories}') = 'array'
    and jsonb_typeof(payload #> '{settings,subcategories}') = 'array'
    and jsonb_typeof(payload #> '{settings,accounts}') = 'array'
    and jsonb_typeof(payload #> '{settings,methods}') = 'array'
  ) is true)
);

alter table public.saldo_account_data enable row level security;

revoke all on public.saldo_account_data from public, anon, authenticated;
grant select on public.saldo_account_data to authenticated;
grant insert (user_id, payload), update (payload, version) on public.saldo_account_data to authenticated;

create policy "Read own Saldo data"
on public.saldo_account_data for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Insert own Saldo data"
on public.saldo_account_data for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Update own Saldo data"
on public.saldo_account_data for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
