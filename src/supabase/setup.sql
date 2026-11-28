-- BookLoan: configuração do banco no Supabase

-- 1) Cria o perfil automaticamente quando alguém se cadastra
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, new.raw_user_meta_data->>'full_name', 'reader')
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users for each row execute function public.handle_new_user();

-- 2) O usuário logado é bibliotecário?
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- 3) Ligar o RLS
alter table profiles enable row level security;
alter table books    enable row level security;
alter table loans    enable row level security;

-- 4) Políticas (recriadas do zero)
drop policy if exists profiles_select on profiles;
drop policy if exists profiles_update on profiles;
drop policy if exists profiles_delete on profiles;
drop policy if exists books_select on books;
drop policy if exists books_insert on books;
drop policy if exists books_update on books;
drop policy if exists books_delete on books;
drop policy if exists loans_select on loans;
drop policy if exists loans_insert on loans;
drop policy if exists loans_update on loans;
drop policy if exists loans_delete on loans;

create policy profiles_select on profiles for select to authenticated using (id = auth.uid() or is_admin());
create policy profiles_update on profiles for update to authenticated using (is_admin());
create policy profiles_delete on profiles for delete to authenticated using (is_admin());

create policy books_select on books for select to authenticated using (true);
create policy books_insert on books for insert to authenticated with check (is_admin());
create policy books_update on books for update to authenticated using (is_admin());
create policy books_delete on books for delete to authenticated using (is_admin());

create policy loans_select on loans for select to authenticated using (user_id = auth.uid() or is_admin());
create policy loans_insert on loans for insert to authenticated with check (is_admin());
create policy loans_update on loans for update to authenticated using (is_admin());
create policy loans_delete on loans for delete to authenticated using (is_admin());

-- 5) Função para o leitor solicitar empréstimo com segurança
create or replace function public.request_loan(p_book_id bigint)
returns void language plpgsql security definer set search_path = public as $$
declare v_available int;
begin
  if auth.uid() is null then
    raise exception 'Faça login para solicitar.';
  end if;

  select available_copies into v_available from books where id = p_book_id for update;

  if v_available is null then raise exception 'Livro não encontrado.'; end if;
  if v_available < 1 then raise exception 'Sem exemplares disponíveis.'; end if;
  if exists (select 1 from loans
             where user_id = auth.uid() and book_id = p_book_id and returned_at is null) then
    raise exception 'Você já está com este livro emprestado.';
  end if;

  insert into loans (user_id, book_id, loaned_at, due_at, status)
  values (auth.uid(), p_book_id, now(), now() + interval '14 days', 'active');

  update books set available_copies = available_copies - 1 where id = p_book_id;
end; $$;

grant execute on function public.request_loan(bigint) to authenticated;
