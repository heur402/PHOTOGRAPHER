import { useState, useEffect } from 'react';
import { User, Bell, Shield, Palette, HardDrive, Check, Loader2, Eye, EyeOff, Camera } from 'lucide-react';
import { fetchProfile, updateProfile, changePassword, uploadAvatar, fetchStorageStats } from '../services/userService';
import { logout } from '../services/authService';
import { useNavigate } from 'react-router-dom';

// ── small reusable feedback banner ──────────────────────────────────────────
const Feedback = ({ msg, isError }) => {
  if (!msg) return null;
  return (
    <div className={`px-4 py-2.5 rounded-lg text-sm ${isError ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-green-50 text-green-700 border border-green-200'}`}>
      {msg}
    </div>
  );
};

// ── toggle switch ────────────────────────────────────────────────────────────
const Toggle = ({ checked, onChange }) => (
  <button
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${checked ? 'bg-brand' : 'bg-gray-200'}`}
  >
    <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
  </button>
);

// ── input field ──────────────────────────────────────────────────────────────
const Field = ({ label, type = 'text', value, onChange, disabled, rightEl }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{label}</label>
    <div className="relative">
      <input
        type={type}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all disabled:opacity-50"
      />
      {rightEl && <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightEl}</div>}
    </div>
  </div>
);

// ════════════════════════════════════════════════════════════════════════════
const SettingsView = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');

  // ── appearance state ───────────────────────────────────────────────────────
  const [theme, setTheme] = useState(() => localStorage.getItem('app_theme') || 'light');
  const [accent, setAccent] = useState(() => localStorage.getItem('app_accent') || '#EF4444');

  const applyTheme = (t) => {
    const resolved = t === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : t;
    if (resolved === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    setTheme(t);
    localStorage.setItem('app_theme', t);
  };

  const applyAccent = (color) => {
    document.documentElement.style.setProperty('--color-brand', color);
    setAccent(color);
    localStorage.setItem('app_accent', color);
  };

  // apply saved theme/accent on mount
  useEffect(() => {
    applyTheme(theme);
    applyAccent(accent);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── profile state ──────────────────────────────────────────────────────────
  const [profile, setProfile] = useState({ name: '', email: '', avatar: '' });
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ msg: '', isError: false });
  const [avatarUploading, setAvatarUploading] = useState(false);

  // ── storage state ──────────────────────────────────────────────────────────
  const [storage, setStorage] = useState(null);
  const [storageLoading, setStorageLoading] = useState(false);

  // ── password state ─────────────────────────────────────────────────────────
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState({ current: false, new: false, confirm: false });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwFeedback, setPwFeedback] = useState({ msg: '', isError: false });

  // ── notifications state (localStorage) ────────────────────────────────────
  const [notifs, setNotifs] = useState(() => {
    try { return JSON.parse(localStorage.getItem('notif_prefs')) || { features: true, storage: false, albums: true }; }
    catch { return { features: true, storage: false, albums: true }; }
  });

  const tabs = [
    { id: 'profile',       label: 'Profile',           icon: <User size={18} /> },
    { id: 'notifications', label: 'Notifications',     icon: <Bell size={18} /> },
    { id: 'privacy',       label: 'Privacy & Security',icon: <Shield size={18} /> },
    { id: 'appearance',    label: 'Appearance',         icon: <Palette size={18} /> },
    { id: 'storage',       label: 'Storage',            icon: <HardDrive size={18} /> },
  ];

  // ── load profile on mount ──────────────────────────────────────────────────
  useEffect(() => {
    fetchProfile()
      .then(data => setProfile({ name: data.name, email: data.email, avatar: data.avatar || '' }))
      .catch(err => setProfileFeedback({ msg: err.message, isError: true }))
      .finally(() => setProfileLoading(false));
  }, []);

  useEffect(() => {
    if (activeTab !== 'storage') return;
    setStorageLoading(true);
    fetchStorageStats()
      .then(setStorage)
      .catch(console.error)
      .finally(() => setStorageLoading(false));
  }, [activeTab]);

  // ── derive initials from live profile ─────────────────────────────────────
  const initials = profile.name
    ? profile.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  // ── save profile ───────────────────────────────────────────────────────────
  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileFeedback({ msg: '', isError: false });
    try {
      const updated = await updateProfile({ name: profile.name, email: profile.email });
      const stored = JSON.parse(localStorage.getItem('photographer_user') || '{}');
      localStorage.setItem('photographer_user', JSON.stringify({ ...stored, name: updated.name, email: updated.email }));
      setProfileFeedback({ msg: 'Profile updated successfully!', isError: false });
    } catch (err) {
      setProfileFeedback({ msg: err.message, isError: true });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result;
      setAvatarUploading(true);
      try {
        await uploadAvatar(base64);
        setProfile(p => ({ ...p, avatar: base64 }));
        const stored = JSON.parse(localStorage.getItem('photographer_user') || '{}');
        localStorage.setItem('photographer_user', JSON.stringify({ ...stored, avatar: base64 }));
      } catch (err) {
        setProfileFeedback({ msg: err.message, isError: true });
      } finally {
        setAvatarUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // ── change password ────────────────────────────────────────────────────────
  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPwFeedback({ msg: '', isError: false });
    if (pwForm.newPassword !== pwForm.confirmPassword)
      return setPwFeedback({ msg: 'New passwords do not match', isError: true });
    setPwSaving(true);
    try {
      const res = await changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      setPwFeedback({ msg: res.message, isError: false });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwFeedback({ msg: err.message, isError: true });
    } finally {
      setPwSaving(false);
    }
  };

  // ── save notification prefs to localStorage ────────────────────────────────
  const toggleNotif = (key) => {
    const updated = { ...notifs, [key]: !notifs[key] };
    setNotifs(updated);
    localStorage.setItem('notif_prefs', JSON.stringify(updated));
  };

  // ── handle logout ──────────────────────────────────────────────────────────
  const handleDeleteAccount = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-semibold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Manage your account preferences and app settings.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8">

        {/* Tab Nav */}
        <div className="w-full md:w-64 shrink-0">
          <div className="flex md:flex-col gap-1 overflow-x-auto md:overflow-visible pb-2 md:pb-0">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.id ? 'bg-red-50 dark:bg-red-950 text-brand' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {tab.icon}{tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content Panel */}
        <div className="flex-1 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 md:p-8 shadow-sm">

          {/* ── PROFILE TAB ─────────────────────────────────────────────────── */}
          {activeTab === 'profile' && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Profile Information</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Update your account details and public profile.</p>
              </div>

              {/* Avatar */}
              <div className="flex items-center gap-6">
                <div className="relative shrink-0">
                  <div className="w-20 h-20 bg-[#FDE68A] text-[#92400E] rounded-full flex items-center justify-center font-bold text-2xl overflow-hidden">
                    {profile.avatar
                      ? <img src={profile.avatar} alt="avatar" className="w-full h-full object-cover" />
                      : (profileLoading ? '…' : initials)
                    }
                  </div>
                  <label className="absolute -bottom-1 -right-1 w-7 h-7 bg-black rounded-full flex items-center justify-center cursor-pointer hover:bg-gray-800 transition-colors">
                    {avatarUploading
                      ? <Loader2 size={13} className="text-white animate-spin" />
                      : <Camera size={13} className="text-white" />
                    }
                    <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                  </label>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{profile.name || '—'}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{profile.email || '—'}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Click the camera icon to change your photo</p>
                </div>
              </div>

              {/* Profile Form */}
              <form onSubmit={handleProfileSave} className="space-y-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field
                    label="Full Name"
                    value={profile.name}
                    onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
                    disabled={profileLoading}
                  />
                  <Field
                    label="Email Address"
                    type="email"
                    value={profile.email}
                    onChange={e => setProfile(p => ({ ...p, email: e.target.value }))}
                    disabled={profileLoading}
                  />
                </div>
                <Feedback {...profileFeedback} />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={profileSaving || profileLoading}
                    className="px-6 py-2.5 bg-black text-white rounded-lg font-medium hover:bg-gray-800 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {profileSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                    Save Changes
                  </button>
                </div>
              </form>

              {/* Password Change */}
              <div className="pt-6 border-t border-gray-100 dark:border-gray-800">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Change Password</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Leave blank if you don't want to change it.</p>
                <form onSubmit={handlePasswordSave} className="space-y-4">
                  <Field
                    label="Current Password"
                    type={showPw.current ? 'text' : 'password'}
                    value={pwForm.currentPassword}
                    onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))}
                    rightEl={
                      <button type="button" onClick={() => setShowPw(p => ({ ...p, current: !p.current }))} className="text-gray-400 hover:text-gray-600">
                        {showPw.current ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    }
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field
                      label="New Password"
                      type={showPw.new ? 'text' : 'password'}
                      value={pwForm.newPassword}
                      onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))}
                      rightEl={
                        <button type="button" onClick={() => setShowPw(p => ({ ...p, new: !p.new }))} className="text-gray-400 hover:text-gray-600">
                          {showPw.new ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      }
                    />
                    <Field
                      label="Confirm New Password"
                      type={showPw.confirm ? 'text' : 'password'}
                      value={pwForm.confirmPassword}
                      onChange={e => setPwForm(p => ({ ...p, confirmPassword: e.target.value }))}
                      rightEl={
                        <button type="button" onClick={() => setShowPw(p => ({ ...p, confirm: !p.confirm }))} className="text-gray-400 hover:text-gray-600">
                          {showPw.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      }
                    />
                  </div>
                  <Feedback {...pwFeedback} />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={pwSaving || !pwForm.currentPassword || !pwForm.newPassword}
                      className="px-6 py-2.5 bg-black text-white rounded-lg font-medium hover:bg-gray-800 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {pwSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                      Update Password
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ── NOTIFICATIONS TAB ───────────────────────────────────────────── */}
          {activeTab === 'notifications' && (
            <div className="space-y-2 animate-fade-in">
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Notifications</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Choose what you want to be notified about.</p>
              </div>
              {[
                { key: 'features', title: 'New Features',   desc: 'Be the first to know when we release new features.' },
                { key: 'storage',  title: 'Storage Alerts', desc: 'Get notified when your storage is almost full.' },
                { key: 'albums',   title: 'Shared Albums',  desc: 'Receive updates when someone adds photos to a shared album.' },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between py-4 border-b border-gray-100 dark:border-gray-800 last:border-0">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white">{item.title}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{item.desc}</p>
                  </div>
                  <Toggle checked={notifs[item.key]} onChange={() => toggleNotif(item.key)} />
                </div>
              ))}
              <p className="text-xs text-gray-400 pt-2">Preferences are saved automatically.</p>
            </div>
          )}

          {/* ── PRIVACY TAB ─────────────────────────────────────────────────── */}
          {activeTab === 'privacy' && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Privacy & Security</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Manage your account security settings.</p>
              </div>
              <div className="space-y-3 pt-2">
                <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">Two-Factor Authentication</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Add an extra layer of security to your account.</p>
                  </div>
                  <span className="text-xs bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 px-2.5 py-1 rounded-full font-medium">Coming Soon</span>
                </div>
                <div className="p-4 rounded-xl border border-red-100 bg-red-50">
                  <p className="text-sm font-semibold text-red-700 mb-1">Danger Zone</p>
                  <p className="text-xs text-gray-500 mb-3">This will permanently log you out and clear your session.</p>
                  <button
                    onClick={handleDeleteAccount}
                    className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Log Out & Clear Session
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── APPEARANCE TAB ──────────────────────────────────────────────── */}
          {activeTab === 'appearance' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Appearance</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Customize how the app looks and feels.</p>
              </div>

              {/* Theme */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Theme</h3>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'light',  label: 'Light',  preview: 'bg-white border-gray-200',    dot: 'bg-gray-200' },
                    { id: 'dark',   label: 'Dark',   preview: 'bg-gray-900 border-gray-700', dot: 'bg-gray-600' },
                    { id: 'system', label: 'System', preview: 'bg-gradient-to-br from-white to-gray-900 border-gray-300', dot: 'bg-gray-400' },
                  ].map(t => (
                    <button
                      key={t.id}
                      onClick={() => applyTheme(t.id)}
                      className={`relative p-3 rounded-xl border-2 transition-all ${
                        theme === t.id ? 'border-brand' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                    >
                      <div className={`w-full h-14 rounded-lg border mb-2 ${t.preview} flex flex-col gap-1 p-2 overflow-hidden`}>
                        <div className={`h-1.5 w-3/4 rounded-full ${t.dot}`} />
                        <div className={`h-1.5 w-1/2 rounded-full ${t.dot} opacity-60`} />
                        <div className={`h-1.5 w-2/3 rounded-full ${t.dot} opacity-40`} />
                      </div>
                      <p className={`text-xs font-medium text-center ${
                        theme === t.id ? 'text-brand' : 'text-gray-600 dark:text-gray-400'
                      }`}>{t.label}</p>
                      {theme === t.id && (
                        <div className="absolute top-2 right-2 w-4 h-4 bg-brand rounded-full flex items-center justify-center">
                          <Check size={10} className="text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Accent color */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Accent Color</h3>
                <div className="flex flex-wrap gap-3">
                  {[
                    { color: '#EF4444', label: 'Red' },
                    { color: '#3B82F6', label: 'Blue' },
                    { color: '#8B5CF6', label: 'Purple' },
                    { color: '#10B981', label: 'Green' },
                    { color: '#F59E0B', label: 'Amber' },
                    { color: '#EC4899', label: 'Pink' },
                    { color: '#06B6D4', label: 'Cyan' },
                    { color: '#6366F1', label: 'Indigo' },
                  ].map(a => (
                    <button
                      key={a.color}
                      onClick={() => applyAccent(a.color)}
                      title={a.label}
                      className={`w-9 h-9 rounded-full transition-all ${
                        accent === a.color ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: a.color }}
                    >
                      {accent === a.color && <Check size={14} className="text-white mx-auto" />}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-gray-400 mt-3">Accent color applies to buttons, highlights, and active states.</p>
              </div>

              {/* Grid density */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Grid Density</h3>
                <div className="flex gap-3">
                  {[
                    { id: 'comfortable', label: 'Comfortable', cols: 3 },
                    { id: 'compact',     label: 'Compact',     cols: 5 },
                  ].map(d => {
                    const saved = localStorage.getItem('grid_density') || 'comfortable';
                    return (
                      <button
                        key={d.id}
                        onClick={() => { localStorage.setItem('grid_density', d.id); window.dispatchEvent(new Event('grid-density-change')); }}
                        className={`flex-1 p-3 rounded-xl border-2 transition-all ${
                          saved === d.id ? 'border-brand bg-red-50 dark:bg-red-950/30' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                        }`}
                      >
                        <div className="grid gap-0.5 mb-2" style={{ gridTemplateColumns: `repeat(${d.cols}, 1fr)` }}>
                          {Array.from({ length: d.cols }).map((_, i) => (
                            <div key={i} className="aspect-square bg-gray-300 dark:bg-gray-600 rounded-sm" />
                          ))}
                        </div>
                        <p className={`text-xs font-medium text-center ${
                          saved === d.id ? 'text-brand' : 'text-gray-600 dark:text-gray-400'
                        }`}>{d.label}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── STORAGE TAB ─────────────────────────────────────────────────── */}
          {activeTab === 'storage' && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Storage Usage</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">View how your storage is being used.</p>
              </div>
              {storageLoading || !storage ? (
                <div className="flex items-center justify-center h-32">
                  <div className="w-7 h-7 border-4 border-brand border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (() => {
                const fmt = (b) => b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : b < 1024 ** 3 ? `${(b / 1024 ** 2).toFixed(1)} MB` : `${(b / 1024 ** 3).toFixed(2)} GB`;
                const pct = Math.min((storage.totalBytes / storage.limitBytes) * 100, 100).toFixed(1);
                return (
                  <>
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700">
                      <div className="flex justify-between items-end mb-4">
                        <div>
                          <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-1">Total Used</p>
                          <p className="text-3xl font-bold text-gray-900 dark:text-white">
                            {fmt(storage.totalBytes)}
                            <span className="text-lg text-gray-400 font-normal"> / {fmt(storage.limitBytes)}</span>
                          </p>
                        </div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{storage.count} files</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mb-2">
                        <div className="bg-brand h-3 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 text-right">{pct}% of {fmt(storage.limitBytes)} used</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800">
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Photos</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">{fmt(storage.photoBytes)}</p>
                      </div>
                      <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800">
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Videos</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">{fmt(storage.videoBytes)}</p>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default SettingsView;
