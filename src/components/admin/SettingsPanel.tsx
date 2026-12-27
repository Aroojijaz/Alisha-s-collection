import { useState } from 'react';
import { Check, Film, ShieldCheck } from 'lucide-react';
import {
  AUTHORIZED_ADMIN_EMAILS,
  DEFAULT_HERO_VIDEO,
  SOUL_IMAGE,
  SWAG_COMMERCIAL_VIDEO,
  SWAG_IMAGE,
  type AdminProfile,
  type StoreSettings,
} from '../../types/catalog';

interface SettingsPanelProps {
  settings: StoreSettings;
  adminProfile: AdminProfile | null;
  userEmail: string | null;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
}

export function SettingsPanel({
  settings,
  adminProfile,
  userEmail,
  onSaveSettings,
}: SettingsPanelProps) {
  const [draft, setDraft] = useState<StoreSettings>({ ...settings });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await onSaveSettings(draft);
      setMessage('Storefront hero video and WhatsApp settings saved.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white border border-[#EAE2E5] p-6 space-y-6">
        <div className="flex items-center gap-2 border-b border-[#F1E9EC] pb-4">
          <Film className="w-4 h-4 text-charcoal" strokeWidth={1.6} />
          <h3 className="font-serif text-2xl font-normal text-ink">
            Hero Video &amp; WhatsApp Contact
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.08em] text-ink-muted mb-1.5">
              Hero Title
            </label>
            <input
              type="text"
              value={draft.heroTitle}
              onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#DCD1D5] text-sm focus:outline-none focus:border-charcoal"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.08em] text-ink-muted mb-1.5">
              Hero Subtitle
            </label>
            <input
              type="text"
              value={draft.heroSubtitle}
              onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#DCD1D5] text-sm focus:outline-none focus:border-charcoal"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] uppercase tracking-[0.08em] text-ink-muted mb-1.5">
              Primary Soul Hero Video URL (.mp4 — automatically followed by Swag video)
            </label>
            <input
              type="text"
              value={draft.heroVideoUrl}
              onChange={(e) => setDraft({ ...draft, heroVideoUrl: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#DCD1D5] text-sm font-mono focus:outline-none focus:border-charcoal"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    heroVideoUrl: DEFAULT_HERO_VIDEO,
                    heroPosterUrl: SOUL_IMAGE,
                  })
                }
                className="px-3 py-1.5 border border-[#E2CFD6] bg-blush/60 text-[11px] text-ink hover:bg-blush cursor-pointer"
              >
                Use Soul Studio Video
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    heroVideoUrl: SWAG_COMMERCIAL_VIDEO,
                    heroPosterUrl: SWAG_IMAGE,
                  })
                }
                className="px-3 py-1.5 border border-[#E2CFD6] bg-blush/60 text-[11px] text-ink hover:bg-blush cursor-pointer"
              >
                Use Swag Commercial Video
              </button>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] uppercase tracking-[0.08em] text-ink-muted mb-1.5">
              Fallback Poster Image URL
            </label>
            <input
              type="text"
              value={draft.heroPosterUrl}
              onChange={(e) => setDraft({ ...draft, heroPosterUrl: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#DCD1D5] text-sm font-mono focus:outline-none focus:border-charcoal"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.08em] text-ink-muted mb-1.5">
              WhatsApp Ordering Number
            </label>
            <input
              type="text"
              value={draft.whatsappNumber}
              onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
              placeholder="+971503749484"
              className="w-full px-3.5 py-2.5 border border-[#DCD1D5] text-sm font-mono focus:outline-none focus:border-charcoal"
            />
          </div>
        </div>

        {draft.heroVideoUrl && (
          <div className="aspect-[16/6] overflow-hidden bg-charcoal border border-[#EAE2E5]">
            <video
              key={draft.heroVideoUrl}
              src={draft.heroVideoUrl}
              poster={draft.heroPosterUrl}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#F1E9EC]">
          <p className="text-xs text-ink-muted">{message ?? 'Changes reflect live on the storefront.'}</p>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 bg-charcoal text-white text-[11px] font-medium tracking-[0.12em] uppercase hover:bg-rose-deep disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </div>

      {/* Authorized Admin Accounts */}
      <div className="bg-white border border-[#EAE2E5] p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-[#F1E9EC] pb-4">
          <ShieldCheck className="w-4 h-4 text-charcoal" strokeWidth={1.6} />
          <h3 className="font-serif text-2xl font-normal text-ink">Authorized Admin Access</h3>
        </div>

        <div className="divide-y divide-[#F1E9EC]">
          {AUTHORIZED_ADMIN_EMAILS.map((email) => (
            <div key={email} className="py-3 flex items-center justify-between gap-4 text-xs">
              <span className="font-mono text-ink truncate">{email}</span>
              <span className="text-[11px] uppercase tracking-[0.08em] text-emerald-700 font-medium shrink-0">
                Authorized Admin
              </span>
            </div>
          ))}
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-3 border-t border-[#F1E9EC]">
          <div>
            <dt className="text-[10px] uppercase tracking-[0.1em] text-ink-muted">Current Session</dt>
            <dd className="text-ink font-mono mt-1">{adminProfile?.email || userEmail || '—'}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-[0.1em] text-ink-muted">Role</dt>
            <dd className="text-ink font-medium mt-1 capitalize">{adminProfile?.role || 'owner'}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
