import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import BrandMark from '../components/BrandMark.jsx';

export default function PasscodeGate({ companyName = 'LeadFlow Studio', onUnlock }) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!passcode.trim()) {
      setError('Enter your workspace passcode.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onUnlock(passcode.trim());
    } catch (err) {
      setError(err.message || 'Incorrect passcode.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E7E5E0] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <BrandMark size={32} />
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#78716C] uppercase">
              Workspace Lock
            </p>
            <h1 className="text-lg font-semibold text-[#1C1917]">{companyName}</h1>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-4">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#065F46]" />
            <p className="text-sm text-[#57534E]">
              Passcode lock is enabled in workspace settings. Enter your team passcode to access leads and analytics.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="workspace-passcode"
              className="block text-sm font-medium text-[#1C1917]"
            >
              Passcode
            </label>
            <input
              id="workspace-passcode"
              type="password"
              autoFocus
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode"
              className="mt-1.5 w-full rounded-lg border border-[#E7E5E0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#065F46] focus:outline-none"
            />
            {error && <p className="mt-1.5 text-xs font-medium text-red-700">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#065F46] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
          >
            {submitting ? 'Unlocking...' : 'Unlock Workspace'}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E7E5E0] pt-4 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] transition-colors hover:text-[#1C1917]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Public Site
          </Link>
        </div>
      </div>
    </div>
  );
}
