import { createClient } from '@supabase/supabase-js';

// As variáveis de ambiente são injetadas pelo Vite
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Inicializa o cliente Supabase
// Certifique-se de que as variáveis de ambiente estejam definidas no seu .env ou no ambiente de deploy
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
