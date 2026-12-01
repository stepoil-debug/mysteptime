-- 2026-12-01: Bruna Cristina Cruz Roque desligada. Remove o perfil administrador e o acesso de
-- editora de M.O e bloqueia o login (banned_until; a rota /api/auth/intranet recusa conta banida).
-- O perfil (profiles) e o histórico de autoria ficam.
-- Rollback:
--   update auth.users set banned_until = null where id = '41fc1944-55ad-4c7e-88ff-dafce960bbd4';
--   insert into mysteptime.user_roles (user_id, role) values ('41fc1944-55ad-4c7e-88ff-dafce960bbd4', 'administrador');
--   insert into mysteptime.mo_editores (user_id) values ('41fc1944-55ad-4c7e-88ff-dafce960bbd4');
do $$
declare uid constant uuid := '41fc1944-55ad-4c7e-88ff-dafce960bbd4';
begin
  if not exists (select 1 from mysteptime.profiles where id = uid and email = 'bruna.roque@step-og.com') then
    raise exception 'usuário inesperado';
  end if;
  delete from mysteptime.user_roles where user_id = uid;
  delete from mysteptime.mo_editores where user_id = uid;
  update auth.users set banned_until = 'infinity' where id = uid;
  delete from auth.sessions where user_id = uid;
  delete from auth.refresh_tokens where user_id = uid::text;
end $$;
