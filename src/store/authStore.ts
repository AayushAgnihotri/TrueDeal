import { Session, User } from '@supabase/supabase-js';
import { create } from 'zustand';
import {
  fetchUserProfile,
  requestPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutAccount,
  signUpWithEmail,
  updateAccountPassword,
  updateUserProfile,
  UserProfile,
} from '@/src/services/auth';
import { getSupabaseClient, isSupabaseConfigured } from '@/src/services/supabase';

export type AuthMode = 'guest' | 'authenticated';

interface AuthState {
  mode: AuthMode;
  configured: boolean;
  hydrated: boolean;
  loading: boolean;
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  error: string | null;
  notice: string | null;
  hydrate: () => Promise<void>;
  continueAsGuest: () => void;
  signIn: (email: string, password: string) => Promise<boolean>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
  ) => Promise<boolean>;
  signInGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resetPassword: (newPassword: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  saveProfile: (patch: {
    display_name: string;
    preferred_currency: string;
    region: string;
  }) => Promise<boolean>;
  clearMessages: () => void;
}

let subscriptionRegistered = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  mode: 'guest',
  configured: isSupabaseConfigured(),
  hydrated: false,
  loading: false,
  user: null,
  session: null,
  profile: null,
  error: null,
  notice: null,
  hydrate: async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      set({ hydrated: true, configured: false, mode: 'guest' });
      return;
    }

    const { data } = await supabase.auth.getSession();
    const session = data.session ?? null;
    const user = session?.user ?? null;
    const profile = user ? await fetchUserProfile(user.id) : null;

    set({
      configured: true,
      hydrated: true,
      session,
      user,
      profile,
      mode: user ? 'authenticated' : 'guest',
    });

    if (!subscriptionRegistered) {
      subscriptionRegistered = true;
      supabase.auth.onAuthStateChange(async (_event, nextSession) => {
        const nextUser = nextSession?.user ?? null;
        const nextProfile = nextUser
          ? await fetchUserProfile(nextUser.id)
          : null;
        set({
          session: nextSession,
          user: nextUser,
          profile: nextProfile,
          mode: nextUser ? 'authenticated' : 'guest',
        });
      });
    }
  },
  continueAsGuest: () => {
    set({ mode: 'guest', error: null, notice: null });
  },
  signIn: async (email, password) => {
    set({ loading: true, error: null, notice: null });
    const res = await signInWithEmail(email, password);
    if (res.error) {
      set({ loading: false, error: res.error });
      return false;
    }
    const profile = res.user ? await fetchUserProfile(res.user.id) : null;
    set({
      loading: false,
      user: res.user ?? null,
      session: res.session ?? null,
      profile,
      mode: res.user ? 'authenticated' : 'guest',
    });
    return true;
  },
  signUp: async (email, password, displayName) => {
    set({ loading: true, error: null, notice: null });
    const res = await signUpWithEmail(email, password, displayName);
    if (res.error) {
      set({ loading: false, error: res.error });
      return false;
    }
    if (res.needsEmailVerification) {
      set({
        loading: false,
        notice:
          'Account created. Check your inbox and click the verification link before signing in.',
      });
      return true;
    }
    const profile = res.user ? await fetchUserProfile(res.user.id) : null;
    set({
      loading: false,
      user: res.user ?? null,
      session: res.session ?? null,
      profile,
      mode: res.user ? 'authenticated' : 'guest',
    });
    return true;
  },
  signInGoogle: async () => {
    set({ loading: true, error: null, notice: null });
    const res = await signInWithGoogle();
    if (res.error) {
      set({ loading: false, error: res.error });
      return;
    }
    set({ loading: false });
  },
  sendPasswordReset: async (email) => {
    set({ loading: true, error: null, notice: null });
    const res = await requestPasswordReset(email);
    if (res.error) {
      set({ loading: false, error: res.error });
      return false;
    }
    set({
      loading: false,
      notice: 'Password reset link sent to your email.',
    });
    return true;
  },
  resetPassword: async (newPassword) => {
    set({ loading: true, error: null, notice: null });
    const res = await updateAccountPassword(newPassword);
    if (res.error) {
      set({ loading: false, error: res.error });
      return false;
    }
    set({ loading: false, notice: 'Password updated successfully.' });
    return true;
  },
  signOut: async () => {
    set({ loading: true, error: null, notice: null });
    await signOutAccount();
    set({
      loading: false,
      user: null,
      session: null,
      profile: null,
      mode: 'guest',
    });
  },
  saveProfile: async (patch) => {
    const user = get().user;
    if (!user) return false;
    set({ loading: true, error: null, notice: null });
    const res = await updateUserProfile(user.id, patch);
    if (res.error) {
      set({ loading: false, error: res.error });
      return false;
    }
    set({
      loading: false,
      profile: res.profile ?? get().profile,
      notice: 'Profile updated.',
    });
    return true;
  },
  clearMessages: () => set({ error: null, notice: null }),
}));
