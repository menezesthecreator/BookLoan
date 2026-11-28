import { createClient } from '@supabase/supabase-js'

// URL e chave anon vêm do .env (que está no .gitignore).
// A segurança real fica nas políticas RLS do banco, não em esconder a chave anon.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
