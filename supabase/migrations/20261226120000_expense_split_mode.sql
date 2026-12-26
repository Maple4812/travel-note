-- 경비 나누는 방식: 'each' = 각자 냄 (나눌 사람마다 자기 몫을 직접 냄 → 정산할 돈 없음)
-- 비어 있으면(null) 지금처럼 낸 사람 1명 + 나눌 사람들 (나중에 정산)
alter table public.expenses
  add column if not exists split_mode text
  check (split_mode is null or split_mode in ('each'));

comment on column public.expenses.split_mode is '경비 나누는 방식: null = 낸 사람이 대신 냄(정산), each = 각자 냄(정산 없음)';
