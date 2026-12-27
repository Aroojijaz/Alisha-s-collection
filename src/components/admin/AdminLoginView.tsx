import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, LogOut, MailCheck, ShieldCheck } from 'lucide-react';
import { AUTHORIZED_ADMIN_EMAILS, BRAND_LOGO_URL } from '../../types/catalog';

interface AdminLoginViewProps {
  loading: boolean;
  userEmail: string | null;
  unauthorized: boolean;
  emailUnverified?: boolean;
  errorMessage: string | null;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onGoogleSignIn: () => void;
  onSendVerification?: () => Promise<void>;
  onSignOut: () => void;
  onBackToStore: () => void;
}

export function AdminLoginView({
  loading,
  userEmail,
  unauthorized,
  emailUnverified = false,
  errorMessage,
  onEmailSignIn,
  onGoogleSignIn,
  onSendVerification,
  onSignOut,
  onBackToStore,
}: AdminLoginViewProps) {
  const [email, setEmail] = useState('revivestudio.uae@gmail.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    await onEmailSignIn(email.trim(), password);
  };

  const handleResendVerification = async () => {
    if (!onSendVerification) return;
    await onSendVerification();
    setVerificationSent(true);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F8] flex flex-col items-center justify-center px-5 py-12">
      <div className="max-w-md w-full bg-white border border-[#E8DFE2] p-8 sm:p-10">
        <div className="text-center">
          <img
            src={BRAND_LOGO_URL}
            alt="Alisha's Collection"
            className="h-11 w-auto mx-auto mb-5 object-contain brand-logo-original"
            referrerPolicy="no-referrer"
          />

          <div className="inline-flex items-center justify-center w-9 h-9 bg-blush text-charcoal mb-3">
            <ShieldCheck className="w-4 h-4" strokeWidth={1.6} />
          </div>

          <h1 className="font-serif text-3xl font-normal text-ink">Admin Sign In</h1>
          <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">
            Manage products, categories, pricing, and store settings.
          </p>
        </div>

        {unauthorized && (
          <div className="mt-5 border border-amber-300 bg-amber-50 px-4 py-3 text-left text-xs text-amber-900 space-y-1.5">
            <p className="font-medium">
              {emailUnverified ? 'Email verification needed' : 'Access restricted'}
            </p>
            {emailUnverified ? (
              <p className="leading-relaxed">
                Signed in as <strong>{userEmail}</strong>, please verify your email link first, then sign in again to unlock admin access.
              </p>
            ) : (
              <>
                <p className="leading-relaxed">
                  <strong>{userEmail}</strong> is not authorized for this admin console. Authorized accounts:
                </p>
                <ul className="list-disc list-inside space-y-0.5 font-mono text-[11px]">
                  {AUTHORIZED_ADMIN_EMAILS.map((addr) => (
                    <li key={addr}>{addr}</li>
                  ))}
                </ul>
              </>
            )}
            {emailUnverified && onSendVerification && (
              <button
                type="button"
                onClick={() => void handleResendVerification()}
                disabled={verificationSent}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-400 text-amber-900 font-medium hover:bg-amber-100 disabled:opacity-60 cursor-pointer"
              >
                <MailCheck className="w-3.5 h-3.5" />
                <span>{verificationSent ? 'Verification Email Sent' : 'Send Verification Email'}</span>
              </button>
            )}
          </div>
        )}

        {errorMessage && (
          <div className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-left text-xs text-red-800 leading-relaxed">
            {errorMessage}
          </div>
        )}

        {unauthorized ? (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={onSignOut}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-charcoal text-white text-xs font-medium tracking-[0.12em] uppercase hover:bg-rose-deep transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out &amp; Switch Account</span>
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 border border-[#DCD1D5] text-ink text-xs font-medium tracking-[0.12em] uppercase hover:bg-blush transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Storefront</span>
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email-input"
                  className="block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted mb-1.5"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email-input"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="revivestudio.uae@gmail.com"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#DCD1D5] text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-charcoal"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password-input"
                  className="block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-[#DCD1D5] text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-charcoal"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !email.trim() || !password}
                className="w-full py-3 bg-charcoal text-white text-xs font-medium tracking-[0.12em] uppercase hover:bg-rose-deep disabled:opacity-50 transition-colors cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="relative flex items-center py-0.5">
              <div className="flex-1 border-t border-[#EAE2E5]" />
              <span className="px-3 text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                or
              </span>
              <div className="flex-1 border-t border-[#EAE2E5]" />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={onGoogleSignIn}
              className="w-full py-2.5 border border-[#D4C5CB] bg-white text-ink text-xs font-medium tracking-[0.1em] uppercase hover:bg-blush hover:border-charcoal disabled:opacity-50 transition-colors cursor-pointer"
            >
              Continue with Google
            </button>

            <button
              type="button"
              onClick={onBackToStore}
              className="w-full inline-flex items-center justify-center gap-2 pt-2 text-xs text-ink-muted hover:text-ink transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Storefront</span>
            </button>
          </div>
        )}

        <p className="mt-6 pt-5 border-t border-[#F1E9EC] text-center text-[11px] text-ink-muted leading-relaxed">
          Authorized: {AUTHORIZED_ADMIN_EMAILS.join(' · ')}
        </p>
      </div>
    </div>
  );
}
