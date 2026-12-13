import { useState } from 'react';
import Modal from '../components/Modal.jsx';

const ROLE_OPTIONS = ['Sales Rep', 'Account Executive', 'Sales Manager', 'Admin'];

export default function TeamModal({ open, member, onClose, onSave }) {
  const isEditing = Boolean(member);
  const [name, setName] = useState(member?.name || '');
  const [email, setEmail] = useState(member?.email || '');
  const [role, setRole] = useState(member?.role || 'Sales Rep');
  const [phone, setPhone] = useState(member?.phone || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim()) {
      setError('Full name and email are required.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        email: email.trim(),
        role,
        phone: phone.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save team member.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Team Member' : 'Add Team Member'}
      subtitle={
        isEditing
          ? `Updating profile for ${member.name}`
          : 'Add someone on your sales team to assign leads and switch profiles'
      }
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#57534E]">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Jordan Lee"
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="jordan@company.com"
            className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Role *
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (555) 000-0000"
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#E7E5E0] pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-[#E7E5E0] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#065F46] px-4 py-2 text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Member'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
