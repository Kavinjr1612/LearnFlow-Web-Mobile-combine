import { createClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/integrations/supabase/client';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

interface CreateUserInput {
  email: string;
  password: string;
  name: string;
}

interface CreateUserResult {
  userId: string | null;
  error: string | null;
}

function isInvalidApiKeyError(message?: string): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return (
    lower.includes('invalid api key') ||
    lower.includes('base64url') ||
    lower.includes('jwt') ||
    lower.includes('not allowed')
  );
}

async function getEmailAuthStatus(): Promise<{ emailEnabled: boolean; autoConfirm: boolean }> {
  if (!supabaseUrl || !supabaseAnonKey) return { emailEnabled: false, autoConfirm: false };
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseAnonKey },
    });
    if (!res.ok) return { emailEnabled: false, autoConfirm: false };
    const settings = await res.json();
    return {
      emailEnabled: settings?.external?.email !== false,
      autoConfirm: settings?.mailer_autoconfirm === true,
    };
  } catch {
    return { emailEnabled: false, autoConfirm: false };
  }
}

/**
 * Create a Supabase Auth user without disturbing the currently signed-in admin session.
 * Prefers supabaseAdmin when a valid service role key is configured; otherwise falls
 * back to a non-persisting anon signUp client when Supabase email auto-confirm is enabled.
 */
export async function createUserAccount({
  email,
  password,
  name,
}: CreateUserInput): Promise<CreateUserResult> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    });

    if (!error && data.user) {
      return { userId: data.user.id, error: null };
    }

    if (error && !isInvalidApiKeyError(error.message)) {
      return { userId: null, error: error.message };
    }
  }

  // Admin key is missing or invalid; only use anon signUp if Email is enabled and auto-confirms
  const { emailEnabled, autoConfirm } = await getEmailAuthStatus();
  if (!emailEnabled) {
    return {
      userId: null,
      error:
        'Email provider is disabled in Supabase. In Supabase Dashboard → Authentication → Providers → Email, keep "Enable Email provider" ON and turn OFF "Confirm email".',
    };
  }
  if (!autoConfirm) {
    return {
      userId: null,
      error:
        'Invalid Supabase service role key in .env while "Confirm email" is enabled. Either turn OFF "Confirm email" (keep Email provider ON) in Supabase Dashboard → Authentication → Providers → Email, or paste the valid service_role key into VITE_SUPABASE_SERVICE_ROLE_KEY in .env.',
    };
  }

  const signUpClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'learnflow-admin-user-creator',
    },
  });

  const { data, error } = await signUpClient.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });

  if (error) {
    return { userId: null, error: error.message };
  }

  if (!data.user || (data.user.identities && data.user.identities.length === 0)) {
    return { userId: null, error: 'A user with this email already exists.' };
  }

  return { userId: data.user.id, error: null };
}
