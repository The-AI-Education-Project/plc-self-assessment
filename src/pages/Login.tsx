import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

export default function Login() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const isEmbed = new URLSearchParams(location.search).get('embed') === 'true';

  const [email, setEmail] = useState('');
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return null;
  if (user) return <Navigate to="/" replace />;

  const handleGoogleSignIn = async () => {
    if (isEmbed) {
      // Google OAuth cannot run inside an iframe — open a popup instead.
      // After auth completes the popup closes and the iframe reloads to pick up the session.
      const popup = window.open(
        `${window.location.origin}/login`,
        'supabase-auth',
        'width=480,height=640,menubar=no,toolbar=no,location=no'
      );
      const poll = setInterval(() => {
        if (popup?.closed) {
          clearInterval(poll);
          window.location.reload();
        }
      }, 500);
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setError('');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      setError(error.message);
    } else {
      setMagicLinkSent(true);
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-white rounded-2xl border border-gray-200 p-8"
      >
        <div className="text-center mb-8">
          <div className="w-20 h-20 flex items-center justify-center mx-auto mb-5">
            <img src="/logo.png" alt="aiEDU" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">PLC Self-Assessment</h1>
          <p className="text-gray-500 mt-2 text-sm max-w-xs mx-auto">
            Log in to track your self-assessments and view your activity history.
          </p>
        </div>

        {magicLinkSent ? (
          <div className="text-center py-6 bg-green-50 rounded-xl border border-green-100">
            <p className="text-green-700 font-semibold">Check your email!</p>
            <p className="text-green-600 text-sm mt-1">
              We sent a sign-in link to <span className="font-medium">{email}</span>
            </p>
          </div>
        ) : (
          <>
            <button
              onClick={handleGoogleSignIn}
              className="w-full flex items-center justify-center gap-3 border border-gray-200 rounded-xl py-3 px-4 hover:bg-gray-50 transition-colors mb-6 text-gray-700 font-medium"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path fill="#4285F4" d="M16.51 8H8.98v3h4.3c-.18 1-.74 1.48-1.6 2.04v2.01h2.6a7.8 7.8 0 002.38-5.88c0-.57-.05-.66-.15-1.18z"/>
                <path fill="#34A853" d="M8.98 17c2.16 0 3.97-.72 5.3-1.94l-2.6-2a4.8 4.8 0 01-7.18-2.54H1.83v2.07A8 8 0 008.98 17z"/>
                <path fill="#FBBC05" d="M4.5 10.52a4.8 4.8 0 010-3.04V5.41H1.83a8 8 0 000 7.18l2.67-2.07z"/>
                <path fill="#EA4335" d="M8.98 4.18c1.17 0 2.23.4 3.06 1.2l2.3-2.3A8 8 0 001.83 5.4L4.5 7.49a4.77 4.77 0 014.48-3.3z"/>
              </svg>
              Continue with Google
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-gray-400 text-sm">or</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            <form onSubmit={handleMagicLink} className="space-y-3">
              <input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full border border-gray-200 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-aiedu-aqua"
                required
              />
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-aiedu-navy text-white rounded-xl py-3 font-medium hover:bg-opacity-90 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Sending…' : 'Send Magic Link'}
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
}
