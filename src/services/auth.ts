import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { z } from 'zod';
import { getSupabaseClient } from './supabase';

export const profileUpdateSchema = z.object({
  display_name: z.string().trim().min(1, 'Display name is required').max(80),
  preferred_currency: z.string().length(3),
  region: z.string().trim().min(2).max(20),
});

export interface UserProfile {
  id: string;
  display_name: string;
  email: string;
  preferred_currency: string;
  region: string;
  updated_at?: string;
}

function getRedirectUrl(path = 'auth/callback'): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.origin}/${path}`;
  }
  return Linking.createURL(path);
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string,
) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: 'Supabase is not configured in .env.local.' };
  }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: getRedirectUrl('auth'),
      data: { display_name: displayName.trim() },
    },
  });
  if (error) return { error: error.message };
  return {
    user: data.user,
    session: data.session,
    needsEmailVerification: Boolean(data.user && !data.session),
  };
}

export async function signInWithEmail(email: string, password: string) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: 'Supabase is not configured in .env.local.' };
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) return { error: error.message };
  return { user: data.user, session: data.session };
}

export async function signInWithGoogle() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: 'Supabase is not configured in .env.local.' };
  }
  const redirectTo = getRedirectUrl('auth');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: Platform.OS !== 'web',
    },
  });
  if (error) return { error: error.message };

  if (Platform.OS !== 'web' && data.url) {
    await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  }
  return { url: data.url };
}

export async function requestPasswordReset(email: string) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: 'Supabase is not configured in .env.local.' };
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: getRedirectUrl('auth?mode=reset'),
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function updateAccountPassword(newPassword: string) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: 'Supabase is not configured in .env.local.' };
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function signOutAccount() {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchUserProfile(
  userId: string,
): Promise<UserProfile | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, email, preferred_currency, region, updated_at')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return data as UserProfile;
}

export async function updateUserProfile(
  userId: string,
  patch: z.infer<typeof profileUpdateSchema>,
): Promise<{ profile?: UserProfile; error?: string }> {
  const parsed = profileUpdateSchema.safeParse(patch);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid profile' };
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: 'Supabase is not configured in .env.local.' };
  }
  const { data, error } = await supabase
    .from('profiles')
    .update({
      ...parsed.data,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select('id, display_name, email, preferred_currency, region, updated_at')
    .single();
  if (error) return { error: error.message };
  return { profile: data as UserProfile };
}
