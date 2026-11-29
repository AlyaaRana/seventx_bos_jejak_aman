import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const ROLE_CREDENTIALS: Record<'victim' | 'responder', { email: string; password: string }> = {
  victim: {
    email: (import.meta.env.VITE_DEMO_VICTIM_EMAIL as string) || 'maya@demo.id',
    password: (import.meta.env.VITE_DEMO_PASSWORD as string) || 'Demo12345!',
  },
  responder: {
    email: (import.meta.env.VITE_DEMO_RESPONDER_EMAIL as string) || 'raka@lbh.id',
    password: (import.meta.env.VITE_DEMO_PASSWORD as string) || 'Demo12345!',
  },
};

export async function ensureRoleSession(role: 'victim' | 'responder'): Promise<string> {
  const target = ROLE_CREDENTIALS[role];
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (session?.access_token && session.user.email === target.email) {
    return session.access_token;
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: target.email,
    password: target.password,
  });

  if (error || !data.session) {
    throw new Error(error?.message || 'Gagal membuat sesi autentikasi');
  }

  return data.session.access_token;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { role?: 'victim' | 'responder' } = {}
): Promise<T> {
  const { role = 'victim', ...fetchOptions } = options;
  const token = await ensureRoleSession(role);

  const headers = new Headers(fetchOptions.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...fetchOptions,
    headers,
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || 'Permintaan ke server gagal');
  }

  return payload as T;
}