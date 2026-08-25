import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type ScoreEntry = {
  id: number;
  player_name: string;
  score: number;
  created_at: string;
  user_id: string;
};

// O Supabase exige um e-mail para autenticar. Como só queremos usuário + senha,
// transformamos o nome de usuário num e-mail "fake" internamente, de forma
// consistente, sem que o jogador nunca veja ou digite um e-mail de verdade.
export function usernameToEmail(username: string): string {
  const clean = username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "");
  return `${clean}@jogodacobrinha.app`;
}