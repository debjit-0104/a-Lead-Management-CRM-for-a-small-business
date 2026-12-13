import { useState } from 'react';
import { Download, Lock, RotateCcw, Save } from 'lucide-react';
import { CURRENCY_CONFIG } from '../lib/format.js';

export default function SettingsView({
  settings,
  onSaveSettings,
  onLockNow,
  onExportBackup,
  onRequestResetSample,
}) {
  const [companyName, setCompanyName] = useState(settings?.companyName || '');
  const [email, setEmail] = useState(settings?.email || '');
  const [phone, setPhone] = useState(settings?.phone || '');
  const [currency, setCurrency] = useState(settings?.currency || 'USD');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    Boolean(settings?.notificationsEnabled ?? true)
  );
  const [passcodeEnabled, setPasscodeEnabled] = useState(
    Boolean(settings?.passcodeEnabled ?? false)
  );
  const [newPasscode, setNewPasscode] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (passcodeEnabled && !settings?.hasPasscode && newPasscode.trim().length < 4) {
      setError('Set a passcode of at least 4 characters before enabling Workspace Lock.');
      return;
    }

    if (newPasscode.trim() && (newPasscode.trim().length < 4 || newPasscode.trim().length > 24)) {
      setError('Passcode must be between 4 and 24 characters.');
      return;
    }

    setSaving(true);
    try {
      await onSaveSettings({
        companyName: companyName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        currency,
        notificationsEnabled,
        passcodeEnabled,
        passcode: newPasscode.trim() || undefined,
      });
      setNewPasscode('');
    } catch (err) {
      setError(err.message || 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* Workspace Profile */}
        <section className="rounded-2xl border border-[#E7E5E0] bg-white p-6">
          <h2 className="text-base font-semibold text-[#1C1917]">
            Workspace Profile
          </h2>
          <p className="mt-0.5 text-xs text-[#78716C]">
            Displayed in your workspace header and public inquiry summaries
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#57534E]">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#57534E]">
                Workspace Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#57534E]">
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Currency & Notifications */}
        <section className="rounded-2xl border border-[#E7E5E0] bg-white p-6">
          <h2 className="text-base font-semibold text-[#1C1917]">
            Currency & Preferences
          </h2>
          <p className="mt-0.5 text-xs text-[#78716C]">
            Switch display currency across dashboard KPIs, deal tables, and analytics
          </p>

          <div className="mt-5 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-[#57534E]">
                Default Workspace Currency
              </label>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {Object.values(CURRENCY_CONFIG).map((cfg) => {
                  const selected = currency === cfg.code;
                  return (
                    <button
                      key={cfg.code}
                      type="button"
                      onClick={() => setCurrency(cfg.code)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                        selected
                          ? 'border-[#065F46] bg-[#ECFDF5] font-semibold text-[#065F46]'
                          : 'border-[#E7E5E0] bg-[#FAF9F6] text-[#1C1917] hover:bg-[#F3F1EC]'
                      }`}
                    >
                      <span>{cfg.label}</span>
                      <span className="font-mono text-xs">{cfg.code}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[#F0EEE8] pt-4">
              <div>
                <p className="text-sm font-medium text-[#1C1917]">
                  Top-bar Follow-up & Inquiry Alerts
                </p>
                <p className="text-xs text-[#78716C]">
                  Highlight unread badge and overdue follow-up items in the notification bell
                </p>
              </div>
              <input
                type="checkbox"
                aria-label="Enable notifications"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="h-4 w-4 rounded accent-[#065F46]"
              />
            </div>
          </div>
        </section>

        {/* Optional Passcode Lock */}
        <section className="rounded-2xl border border-[#E7E5E0] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">
                Optional Passcode Lock
              </h2>
              <p className="mt-0.5 text-xs text-[#78716C]">
                Keep direct team access open, or require a shared passcode to unlock the workspace
              </p>
            </div>
            {settings?.passcodeEnabled && (
              <button
                type="button"
                onClick={onLockNow}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#F3F1EC]"
              >
                <Lock className="h-3.5 w-3.5" />
                Lock Workspace Now
              </button>
            )}
          </div>

          <div className="mt-5 space-y-4">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] px-4 py-3">
              <div>
                <p className="text-sm font-medium text-[#1C1917]">
                  Enable Workspace Passcode Lock
                </p>
                <p className="text-xs text-[#78716C]">
                  {passcodeEnabled
                    ? 'Visitors must enter your passcode before accessing workspace APIs.'
                    : 'Direct access enabled — anyone with the workspace link can open it.'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={passcodeEnabled}
                onChange={(e) => setPasscodeEnabled(e.target.checked)}
                className="h-4 w-4 rounded accent-[#065F46]"
              />
            </label>

            {passcodeEnabled && (
              <div>
                <label className="block text-xs font-semibold text-[#57534E]">
                  {settings?.hasPasscode
                    ? 'New Passcode (leave blank to keep existing)'
                    : 'Set Workspace Passcode (4–24 characters) *'}
                </label>
                <input
                  type="password"
                  maxLength={24}
                  value={newPasscode}
                  onChange={(e) => setNewPasscode(e.target.value)}
                  placeholder={
                    settings?.hasPasscode ? '••••••••' : 'Enter at least 4 characters'
                  }
                  className="mt-1 w-full max-w-sm rounded-lg border border-[#E7E5E0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
                />
              </div>
            )}
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#065F46] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Workspace Data Tools */}
      <section className="rounded-2xl border border-[#E7E5E0] bg-white p-6">
        <h2 className="text-base font-semibold text-[#1C1917]">
          Workspace Data & Backups
        </h2>
        <p className="mt-0.5 text-xs text-[#78716C]">
          Download a complete JSON snapshot or reset the database to sample small-business leads
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E7E5E0] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#FAF9F6]"
          >
            <Download className="h-4 w-4 text-[#57534E]" />
            Export JSON Backup
          </button>

          <button
            type="button"
            onClick={onRequestResetSample}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
          >
            <RotateCcw className="h-4 w-4" />
            Restore Sample Data
          </button>
        </div>
      </section>
    </div>
  );
}
