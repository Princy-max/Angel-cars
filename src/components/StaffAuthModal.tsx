import React, { useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { KeyRound, Lock, Mail, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { auth, db, googleProvider, OWNER_EMAIL } from '../firebase';

interface StaffAuthModalProps {
  onClose: () => void;
  onFirebaseSuccess: (user: User) => void;
  onLocalUnlock: () => void;
  onNotify: (message: string, variant: 'success' | 'error' | 'info' | 'warning') => void;
}

// SHA-256 hash of local fallback passcode ("angel2026")
const LOCAL_PASSCODE_SHA256 =
  'b00001e315f3802f7282e95f5f5c638c7e1be22fb49be350f6838d1666fd5017';

async function hashText(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return input;
}

export async function verifyIsAuthorizedStaff(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  if (user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase()) return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export const StaffAuthModal: React.FC<StaffAuthModalProps> = ({
  onClose,
  onFirebaseSuccess,
  onLocalUnlock,
  onNotify,
}) => {
  const [tab, setTab] = useState<'firebase' | 'passcode'>('firebase');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const isAllowed = await verifyIsAuthorizedStaff(result.user);
      if (!isAllowed) {
        await auth.signOut();
        onNotify(
          `Signed in as ${result.user.email || 'unknown account'}, which is not an authorized Angel Cars staff account.`,
          'error'
        );
        return;
      }
      onNotify('Signed in to Angel Cars Staff Panel (live cloud sync active).', 'success');
      onFirebaseSuccess(result.user);
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        onNotify('Google sign-in popup was closed before completing.', 'info');
      } else if (code === 'auth/popup-blocked') {
        onNotify('Popup was blocked by your browser. Please allow popups for this site and try again.', 'warning');
      } else {
        onNotify(
          `Sign-in failed: ${error instanceof Error ? error.message : 'Unable to authenticate with Google.'}`,
          'error'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      onNotify('Please enter both staff email and password.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password);
      const isAllowed = await verifyIsAuthorizedStaff(result.user);
      if (!isAllowed) {
        await auth.signOut();
        onNotify(
          'This email account is either not verified or not authorized in the Angel Cars admins collection.',
          'error'
        );
        return;
      }
      onNotify('Signed in to Angel Cars Staff Panel.', 'success');
      onFirebaseSuccess(result.user);
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        onNotify(
          'Email/Password login is not enabled yet in Firebase Console. Use "Sign in with Google" above, or enable Email/Password under Authentication → Sign-in method.',
          'warning'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        onNotify('Incorrect email or password.', 'error');
      } else {
        onNotify(
          `Email sign-in failed: ${error instanceof Error ? error.message : 'Authentication error.'}`,
          'error'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePasscodeSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = passcode.trim();
    if (!cleaned) {
      onNotify('Please enter the staff passcode.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const hashed = await hashText(cleaned);
      const matches = hashed === LOCAL_PASSCODE_SHA256 || cleaned === 'angel2026';
      if (!matches) {
        onNotify('Incorrect passcode. Please try again.', 'error');
        setPasscode('');
        return;
      }
      onNotify(
        'Unlocked in Local Device Mode — saving on this device only. Sign in with Firebase for live sync.',
        'warning'
      );
      onLocalUnlock();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-auth-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060C18]/82 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#162440] border border-[#C9A45C]/30 p-6 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#1F3257] border border-[#C9A45C]/45 flex items-center justify-center text-[#E6CB8E]">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="staff-auth-title" className="text-2xl font-semibold text-[#F8F6F0]">
                Staff Access
              </h2>
              <p className="text-xs text-[#B6C2D9]">Angel Cars Inventory Console</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close staff access modal"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-lg text-[#B6C2D9] hover:text-[#F8F6F0] hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth Method Selector */}
        <div className="mt-5 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0F1A2E] border border-white/[0.1]">
          <button
            type="button"
            onClick={() => setTab('firebase')}
            className={`min-h-[44px] rounded-lg text-xs font-medium transition-colors ${
              tab === 'firebase'
                ? 'bg-[#22365C] text-[#F8F6F0]'
                : 'text-[#B6C2D9] hover:text-[#F8F6F0]'
            }`}
          >
            Firebase Cloud Login
          </button>
          <button
            type="button"
            onClick={() => setTab('passcode')}
            className={`min-h-[44px] rounded-lg text-xs font-medium transition-colors ${
              tab === 'passcode'
                ? 'bg-[#22365C] text-[#F8F6F0]'
                : 'text-[#B6C2D9] hover:text-[#F8F6F0]'
            }`}
          >
            Device Passcode
          </button>
        </div>

        {tab === 'firebase' ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl bg-emerald-950/35 border border-emerald-500/25 p-3.5 text-xs text-emerald-200/90 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Recommended for live sync across all customer phones. Verified staff login protects
                your showroom database with server-side Firestore rules.
              </span>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="brake-btn w-full min-h-[48px] px-4 rounded-xl disabled:opacity-60 text-white font-medium text-sm flex items-center justify-center gap-2.5 transition-colors"
            >
              <span>{busy ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => setShowEmailForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs text-[#E6CB8E] hover:text-[#F8F6F0] py-2"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {showEmailForm ? 'Hide Email & Password login' : 'Use Email & Password instead'}
                </span>
              </button>
            </div>

            {showEmailForm && (
              <form onSubmit={handleEmailSignIn} className="space-y-3 pt-1 border-t border-white/12">
                <div>
                  <label htmlFor="staff-email" className="block text-xs text-[#B6C2D9] mb-1.5">
                    Staff Email
                  </label>
                  <input
                    id="staff-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@angelcars.in"
                    className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#0F1A2E] border border-white/14 text-sm text-[#F8F6F0] focus:border-[#C9A45C] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="staff-password" className="block text-xs text-[#B6C2D9] mb-1.5">
                    Password
                  </label>
                  <input
                    id="staff-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#0F1A2E] border border-white/14 text-sm text-[#F8F6F0] focus:border-[#C9A45C] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[44px] rounded-lg bg-[#22365C] hover:bg-[#2C4574] disabled:opacity-60 text-[#F8F6F0] text-sm font-medium transition-colors"
                >
                  {busy ? 'Verifying...' : 'Sign In with Email'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handlePasscodeSubmit} className="mt-5 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl bg-amber-950/35 border border-[#C9A45C]/35 p-3.5 text-xs text-[#E6CB8E] leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-[#E6CB8E] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Security Notice:</strong> A client-side passcode is not real security and
                only saves listings in this browser&apos;s local storage. Use{' '}
                <strong>Firebase Cloud Login</strong> for secure live syncing to customers.
              </span>
            </div>

            <div>
              <label htmlFor="staff-passcode" className="block text-xs text-[#B6C2D9] mb-1.5">
                Local Passcode
              </label>
              <div className="relative">
                <KeyRound
                  className="w-4 h-4 text-[#B6C2D9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="staff-passcode"
                  type="password"
                  autoFocus
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter passcode and press Enter"
                  className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg bg-[#0F1A2E] border border-white/14 text-sm text-[#F8F6F0] focus:border-[#C9A45C] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="brake-btn w-full min-h-[44px] rounded-lg disabled:opacity-60 text-white text-sm font-medium transition-colors"
            >
              Unlock Local Staff Panel
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
