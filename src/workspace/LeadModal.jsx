import { useState } from 'react';
import Modal from '../components/Modal.jsx';
import { getCurrencySymbol } from '../lib/format.js';

const STATUS_OPTIONS = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];
const SOURCE_OPTIONS = [
  'Manual',
  'Website Demo',
  'Website Contact',
  'Referral',
  'LinkedIn',
  'Cold Outreach',
  'Other',
];

function buildInitialState(lead, activeMemberId) {
  if (lead) {
    return {
      name: lead.name || '',
      email: lead.email || '',
      company: lead.company || '',
      phone: lead.phone || '',
      status: lead.status || 'New',
      value: lead.value ?? 0,
      source: lead.source || 'Manual',
      ownerId: lead.ownerId ? String(lead.ownerId) : '',
      followUpDate: lead.followUpDate || '',
      notes: lead.notes || '',
    };
  }
  return {
    name: '',
    email: '',
    company: '',
    phone: '',
    status: 'New',
    value: '',
    source: 'Manual',
    ownerId: activeMemberId ? String(activeMemberId) : '',
    followUpDate: '',
    notes: '',
  };
}

export default function LeadModal({
  open,
  lead,
  teamMembers,
  activeMemberId,
  currency,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(lead);
  const [form, setForm] = useState(() => buildInitialState(lead, activeMemberId));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const symbol = getCurrencySymbol(currency);

  function updateField(key, val) {
    setForm((prev) => ({ ...prev, [key]: val }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedCompany = form.company.trim();
    const numValue = form.value === '' ? 0 : Number(form.value);

    if (!trimmedName || !trimmedEmail || !trimmedCompany) {
      setError('Full name, email, and company are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!Number.isFinite(numValue) || numValue < 0) {
      setError('Deal value cannot be negative.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: trimmedName,
        email: trimmedEmail,
        company: trimmedCompany,
        phone: form.phone.trim(),
        status: form.status,
        value: numValue,
        source: form.source,
        ownerId: form.ownerId ? Number(form.ownerId) : null,
        followUpDate: form.followUpDate || null,
        notes: form.notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save lead.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Lead' : 'Add New Lead'}
      subtitle={
        isEditing
          ? `Updating record for ${lead.name}`
          : 'Add a prospective client to your pipeline'
      }
      maxWidth="max-w-xl"
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="e.g. Priya Nair"
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Email *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="name@company.com"
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Company *
            </label>
            <input
              type="text"
              required
              value={form.company}
              onChange={(e) => updateField('company', e.target.value)}
              placeholder="e.g. BrightCraft Goods"
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Phone
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              placeholder="+1 (555) 000-0000"
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Stage
            </label>
            <select
              value={form.status}
              onChange={(e) => updateField('status', e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Deal Value ({symbol})
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={form.value}
              onChange={(e) => updateField('value', e.target.value)}
              placeholder="0"
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] tabular-nums focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Source
            </label>
            <select
              value={form.source}
              onChange={(e) => updateField('source', e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
            >
              {SOURCE_OPTIONS.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Assigned Owner
            </label>
            <select
              value={form.ownerId}
              onChange={(e) => updateField('ownerId', e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
            >
              <option value="">Unassigned</option>
              {teamMembers.map((m) => (
                <option key={m.id} value={String(m.id)}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Next Follow-Up Date
            </label>
            <input
              type="date"
              value={form.followUpDate}
              onChange={(e) => updateField('followUpDate', e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#57534E]">
            Notes
          </label>
          <textarea
            rows={3}
            value={form.notes}
            onChange={(e) => updateField('notes', e.target.value)}
            placeholder="Context from last call, requested quote details, blockers..."
            className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#E7E5E0] pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-[#E7E5E0] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F3F1EC]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#065F46] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Lead'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
