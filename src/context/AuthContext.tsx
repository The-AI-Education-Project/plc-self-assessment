import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, UserProfile } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

const ADMIN_EMAIL = 'kristen@aiedu.org';

async function withPlcName(profile: UserProfile): Promise<UserProfile> {
  if (!profile.plc_id) return profile;
  const { data: plc } = await supabase
    .from('plcs').select('name').eq('id', profile.plc_id).single();
  return { ...profile, plc_name: plc?.name ?? null };
}

// Fetch the most recent non-expired invite for an email.
// Uses .limit(1) to avoid maybeSingle() failing on duplicate rows.
async function fetchValidInvite(email: string) {
  const { data: invite } = await supabase
    .from('invites')
    .select('*')
    .eq('email', email)
    .order('invited_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!invite) return null;
  // Treat invites with no expires_at as valid (pre-migration rows)
  if (invite.expires_at && new Date(invite.expires_at) <= new Date()) return null;
  return invite;
}

async function ensureProfile(user: User): Promise<UserProfile | null> {
  try {
    const { data: existing } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (existing) {
      const prof = existing as UserProfile;
      // If user exists but has no PLC, check whether an invite has arrived since signup
      if (prof.role === 'user' && !prof.plc_id) {
        const invite = await fetchValidInvite(user.email!);
        if (invite) {
          const { data: updated } = await supabase
            .from('user_profiles')
            .update({ role: invite.role, plc_id: invite.plc_id })
            .eq('id', user.id)
            .select()
            .single();
          await supabase.from('invites').delete().eq('id', invite.id);
          return updated ? withPlcName(updated as UserProfile) : withPlcName(prof);
        }
      }
      return withPlcName(prof);
    }

    // New user — consume invite if one exists
    const invite = await fetchValidInvite(user.email!);

    const role = user.email === ADMIN_EMAIL ? 'aiEDU_admin' : (invite?.role ?? 'user');
    const plc_id = invite?.plc_id ?? null;
    const name =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'User';

    const { data: newProfile, error } = await supabase
      .from('user_profiles')
      .upsert(
        { id: user.id, name, email: user.email!, role, plc_id },
        { onConflict: 'id', ignoreDuplicates: true }
      )
      .select()
      .single();

    if (error) {
      console.error('Error creating profile:', error);
      return null;
    }

    if (invite) {
      await supabase.from('invites').delete().eq('id', invite.id);
    }

    return withPlcName(newProfile as UserProfile);
  } catch (err) {
    console.error('ensureProfile error:', err);
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  async function handleSession(event: string, session: Session | null) {
    // Skip profile re-fetch on token refresh — session data hasn't changed
    if (event === 'TOKEN_REFRESHED') return;

    if (!session?.user) {
      setUser(null);
      setProfile(null);
      return;
    }
    setUser(session.user);
    const prof = await ensureProfile(session.user);
    setProfile(prof);
  }

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        await handleSession(event, session);
        setLoading(false);
      }
    );
    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
