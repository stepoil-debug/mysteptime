-- 2026-12-01: usuário desligado some da lista de Usuários (Configurações) sem apagar o histórico
-- (vários registros referenciam o usuário e impedem o DELETE). Marca a Bruna Roque como desligada.
-- Rollback:
--   update mysteptime.profiles set desligado_em = null where id = '41fc1944-55ad-4c7e-88ff-dafce960bbd4';
--   alter table mysteptime.profiles drop column desligado_em;
alter table mysteptime.profiles add column if not exists desligado_em timestamptz;
update mysteptime.profiles set desligado_em = now()
where id = '41fc1944-55ad-4c7e-88ff-dafce960bbd4' and email = 'bruna.roque@step-og.com';
