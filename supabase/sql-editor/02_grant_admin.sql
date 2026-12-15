-- Créer d'abord le compte dans Supabase > Authentication > Users.
-- Renseigner ci-dessous exactement l'adresse de ce compte.
do $$
declare
    admin_email text := 'REMPLACER_PAR_TON_EMAIL';
    admin_user_id uuid;
begin
    select id
    into admin_user_id
    from auth.users
    where lower(email) = lower(admin_email);

    if admin_user_id is null then
        raise exception 'Aucun utilisateur Auth trouvé avec cette adresse. Crée-le d’abord dans Authentication > Users.';
    end if;

    insert into public.portfolio_admins (user_id)
    values (admin_user_id)
    on conflict (user_id) do nothing;
end;
$$;

select admins.user_id, users.email, admins.created_at
from public.portfolio_admins as admins
join auth.users as users on users.id = admins.user_id;
