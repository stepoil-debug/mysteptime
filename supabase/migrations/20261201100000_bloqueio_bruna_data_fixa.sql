-- 2026-12-01: 'infinity' em auth.users.banned_until quebrava o listUsers do Auth
-- ("Diretório indisponível" para todos no login pela Intranet). Usa data fixa distante.
-- Rollback: update auth.users set banned_until = null where id = '41fc1944-55ad-4c7e-88ff-dafce960bbd4';
update auth.users set banned_until = '2999-12-31 00:00:00+00'
where id = '41fc1944-55ad-4c7e-88ff-dafce960bbd4';
