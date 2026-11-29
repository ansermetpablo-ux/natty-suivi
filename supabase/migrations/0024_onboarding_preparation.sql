-- 2026-11-29 · appliquée par MCP. Le questionnaire complet (preparation.html) suit le compte,
-- et le nutritionniste choisi à la commande Made For Me est gardé sur la fiche.
alter table public.onboarding add column if not exists preparation jsonb;
alter table public.onboarding add column if not exists nutritionniste_id uuid;
