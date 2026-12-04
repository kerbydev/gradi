import type { Session } from '@supabase/supabase-js';
import { requireSupabase, supabase } from '@/supabase';
import type { UserSession } from '@/types/gradi';

const RECOVERY_STORAGE_KEY = 'gradi:password-recovery';

function mapSession(authSession: Session | null): UserSession | null {
  if (!authSession?.user) return null;
  const fullName =
    typeof authSession.user.user_metadata?.full_name === 'string'
      ? authSession.user.user_metadata.full_name
      : undefined;
  return {
    user: {
      id: authSession.user.id,
      email: authSession.user.email ?? '',
      full_name: fullName,
    },
    access_token: authSession.access_token,
  };
}

export function authErrorMessage(
  error: unknown,
  context: 'login' | 'register' | 'forgot' | 'recovery' | 'logout' | 'general' = 'general',
): string {
  const err = error as { code?: string; message?: string; status?: number } | null;
  const code = String(err?.code ?? '').toLowerCase();
  const message = String(err?.message ?? '').toLowerCase();
  const status = Number(err?.status);

  if (code.includes('weak_password') || message.includes('password should be')) {
    return 'Choose a stronger password with at least 8 characters.';
  }
  if (
    code.includes('user_already_exists') ||
    message.includes('already registered') ||
    message.includes('already been registered')
  ) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (
    code.includes('email_not_confirmed') ||
    message.includes('email not confirmed')
  ) {
    return 'Please confirm your email using the link we sent before signing in.';
  }
  if (
    code.includes('invalid_credentials') ||
    message.includes('invalid login credentials')
  ) {
    return 'Email or password is incorrect. Check your details and try again.';
  }
  if (
    code.includes('signup_disabled') ||
    message.includes('signups not allowed')
  ) {
    return 'New account registration is currently unavailable.';
  }
  if (message.includes('supabase is not configured')) {
    return 'Authentication is not configured. Check your Supabase environment settings.';
  }
  if (status === 429) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (context === 'register') {
    return 'We could not create your account. Check your details and try again.';
  }
  if (context === 'forgot') {
    return 'We could not send a reset link right now. Please try again later.';
  }
  if (context === 'recovery') {
    return 'We could not update your password. Request a new reset link and try again.';
  }
  if (context === 'logout') {
    return 'We could not sign you out. Please try again.';
  }
  return 'We could not sign you in. Please try again.';
}

export function isRecoveryPending(): boolean {
  try {
    return sessionStorage.getItem(RECOVERY_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function clearRecoveryPending(): void {
  try {
    sessionStorage.removeItem(RECOVERY_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function onAuthStateChange(
  listener: (session: UserSession | null) => void,
  onRecovery?: () => void,
): () => void {
  if (!supabase) return () => {};

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, authSession) => {
    if (event === 'PASSWORD_RECOVERY') {
      try {
        sessionStorage.setItem(RECOVERY_STORAGE_KEY, 'true');
      } catch {
        // ignore storage errors
      }
      onRecovery?.();
      if (window.location.hash !== '#/reset-password') {
        window.location.hash = '#/reset-password';
      }
    } else if (event === 'SIGNED_OUT') {
      clearRecoveryPending();
    }
    listener(mapSession(authSession));
  });

  return () => subscription.unsubscribe();
}

export async function getSession(): Promise<UserSession | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return mapSession(data.session);
}

export async function signIn(
  email: string,
  password: string,
): Promise<{ session: UserSession | null; error: string | null }> {
  try {
    const client = requireSupabase();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { session: null, error: authErrorMessage(error, 'login') };
    }
    return { session: mapSession(data.session), error: null };
  } catch (err) {
    return { session: null, error: authErrorMessage(err, 'login') };
  }
}

export async function signUp(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<{
  session: UserSession | null;
  requiresEmailConfirmation: boolean;
  error: string | null;
}> {
  try {
    const client = requireSupabase();
    const { data, error } = await client.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: { full_name: input.fullName.trim() },
        emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
      },
    });
    if (error) {
      return {
        session: null,
        requiresEmailConfirmation: false,
        error: authErrorMessage(error, 'register'),
      };
    }
    if (data.user?.identities?.length === 0) {
      return {
        session: null,
        requiresEmailConfirmation: false,
        error: 'An account with this email already exists. Try signing in instead.',
      };
    }
    return {
      session: mapSession(data.session),
      requiresEmailConfirmation: !data.session,
      error: null,
    };
  } catch (err) {
    return {
      session: null,
      requiresEmailConfirmation: false,
      error: authErrorMessage(err, 'register'),
    };
  }
}

export async function sendPasswordReset(
  email: string,
): Promise<{ error: string | null }> {
  try {
    const client = requireSupabase();
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}${window.location.pathname}`,
    });
    if (error) {
      return { error: authErrorMessage(error, 'forgot') };
    }
    return { error: null };
  } catch (err) {
    return { error: authErrorMessage(err, 'forgot') };
  }
}

export async function updatePassword(
  newPassword: string,
): Promise<{ error: string | null }> {
  try {
    const client = requireSupabase();
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) {
      return { error: authErrorMessage(error, 'recovery') };
    }
    clearRecoveryPending();
    return { error: null };
  } catch (err) {
    return { error: authErrorMessage(err, 'recovery') };
  }
}

export async function signOut(): Promise<void> {
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(authErrorMessage(error, 'logout'));
  }
  clearRecoveryPending();
}
