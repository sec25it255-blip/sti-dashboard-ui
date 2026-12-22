import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, Pencil, Save, User, X } from 'lucide-react';
import { api } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { PageHeader, LoadingState } from '@/components/common/UI';

export function StudentProfilePage() {
  const qc = useQueryClient();
  const authUser = useAuthStore((s) => s.user);
  const { data, isLoading } = useQuery({
    queryKey: ['student-profile'],
    queryFn: () => api.get('/students/me/profile'),
  });

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    bio: '',
    phone: '',
    linkedin_url: '',
    github_url: '',
    portfolio_url: '',
    cgpa: '',
    is_available: true,
    availability_notes: '',
  });
  // UI-only fields (not present in backend model/API; never persisted or submitted to API)
  const [extraFields, setExtraFields] = useState({
    sec_id: '',
    pgpa: '',
  });
  const [saved, setSaved] = useState(false);

  const syncFromData = (d: any) => {
    setForm({
      full_name: d.full_name || '',
      bio: d.bio || '',
      phone: d.phone || '',
      linkedin_url: d.linkedin_url || '',
      github_url: d.github_url || '',
      portfolio_url: d.portfolio_url || '',
      cgpa: d.cgpa ?? '',
      is_available: d.is_available ?? true,
      availability_notes: d.availability_notes || '',
    });
  };

  useEffect(() => {
    if (data) syncFromData(data);
  }, [data]);

  const mutation = useMutation({
    mutationFn: () =>
      api.put('/students/me/profile', {
        ...form,
        cgpa: form.cgpa === '' ? null : Number(form.cgpa),
      }),
    onSuccess: () => {
      setIsEditing(false);
      setSaved(true);
      qc.invalidateQueries({ queryKey: ['student-profile'] });
      qc.invalidateQueries({ queryKey: ['student-dashboard'] });
      setTimeout(() => setSaved(false), 3000);
    },
  });

  const handleCancel = () => {
    if (data) syncFromData(data);
    setIsEditing(false);
  };

  if (isLoading) return <LoadingState label="Loading profile..." />;

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        title="My Profile"
        description={`${data.register_number} • Year ${data.academic_year}, Sec ${data.section}`}
        actions={
          !isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="sti-btn-primary text-xs"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit Profile
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleCancel} className="sti-btn-secondary text-xs">
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
              <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate()}
                className="sti-btn-primary text-xs"
              >
                <Save className="h-3.5 w-3.5" /> {mutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )
        }
      />

      {saved && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> Profile saved successfully
        </div>
      )}

      {!isEditing ? (
        <div className="sti-card p-4 sm:p-6 lg:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-border">
            <div className="h-16 w-16 rounded-full bg-elevated border border-border overflow-hidden flex items-center justify-center shrink-0">
              {authUser?.avatar_url ? (
                <img
                  src={authUser.avatar_url}
                  alt={data.full_name || 'Profile avatar'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-8 w-8 text-violet-600" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-zinc-900 truncate">{data.full_name || '—'}</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                {data.register_number} • Year {data.academic_year}, Sec {data.section}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-5 gap-x-8">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">Full Name</div>
              <div className="text-sm font-medium text-zinc-900 mt-1">{data.full_name || '—'}</div>
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">Phone</div>
              <div className="text-sm text-zinc-800 mt-1">{data.phone || 'Not added'}</div>
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">Register Number</div>
              <div className="text-sm text-zinc-800 mt-1">{data.register_number}</div>
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">SEC ID</div>
              <div className="text-sm text-zinc-800 mt-1">{extraFields.sec_id || '—'}</div>
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">CGPA</div>
              <div className="text-sm font-medium text-zinc-900 mt-1">{data.cgpa ?? '—'}</div>
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">PGPA</div>
              <div className="text-sm font-medium text-zinc-900 mt-1">{extraFields.pgpa || '—'}</div>
            </div>
          </div>

          <div className="pt-4 border-t border-border">
            <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">About</div>
            <p className="text-sm text-zinc-700 leading-relaxed mt-1.5">
              {data.bio || 'No biography added yet.'}
            </p>
          </div>

          <div className="pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ['LinkedIn', data.linkedin_url],
              ['GitHub', data.github_url],
              ['Portfolio', data.portfolio_url],
            ].map(([label, url]: any) => (
              <div key={label}>
                <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">{label}</div>
                {url ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-violet-600 hover:underline mt-1 break-all"
                  >
                    {url.replace(/^https?:\/\//, '')} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : (
                  <div className="text-sm text-zinc-400 mt-1">Not added</div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="sti-card p-4 sm:p-6 lg:p-8 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-border">
            <div className="h-16 w-16 rounded-full bg-elevated border border-border overflow-hidden flex items-center justify-center shrink-0">
              {authUser?.avatar_url ? (
                <img
                  src={authUser.avatar_url}
                  alt={data.full_name || 'Profile avatar'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-8 w-8 text-violet-600" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-zinc-900 truncate">{form.full_name || data.full_name || '—'}</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                {data.register_number} • Year {data.academic_year}, Sec {data.section}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Full Name</label>
              <input className="sti-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Phone</label>
              <input className="sti-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 ..." />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Register Number (Read-only)</label>
              <input className="sti-input opacity-70 bg-elevated/50 cursor-default" value={data.register_number} disabled />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">SEC ID</label>
              <input className="sti-input" value={extraFields.sec_id} onChange={(e) => setExtraFields({ ...extraFields, sec_id: e.target.value })} placeholder="SEC ID" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">CGPA</label>
              <input type="number" step="0.01" min="0" max="10" className="sti-input" value={form.cgpa} onChange={(e) => setForm({ ...form, cgpa: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">PGPA</label>
              <input type="number" step="0.01" min="0" max="10" className="sti-input" value={extraFields.pgpa} onChange={(e) => setExtraFields({ ...extraFields, pgpa: e.target.value })} placeholder="0.00" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">About</label>
            <textarea rows={3} className="sti-input" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Highlight your technical interests, achievements, and focus areas..." />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">LinkedIn URL</label>
              <input className="sti-input" value={form.linkedin_url} onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">GitHub URL</label>
              <input className="sti-input" value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Portfolio URL</label>
              <input className="sti-input" value={form.portfolio_url} onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })} />
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
