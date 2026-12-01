import { useState } from 'react';
import { Link2, Copy, Check, Trash2, X, Clock } from 'lucide-react';
import { createShareLink, revokeShareLink } from '../services/shareService';

const EXPIRY_OPTIONS = [
  { label: 'Never',   value: null },
  { label: '24 hours', value: 24 },
  { label: '7 days',   value: 168 },
  { label: '30 days',  value: 720 },
];

const ShareModal = ({ type, id, existingToken, onClose, onTokenChange }) => {
  const [token,     setToken]     = useState(existingToken || '');
  const [expiresIn, setExpiresIn] = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [copied,    setCopied]    = useState(false);
  const [error,     setError]     = useState('');

  const shareUrl = token
    ? `${window.location.origin}/shared/${type}/${token}`
    : '';

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await createShareLink(type, id, expiresIn);
      setToken(res.token);
      onTokenChange?.(res.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async () => {
    setLoading(true);
    setError('');
    try {
      await revokeShareLink(type, id);
      setToken('');
      onTokenChange?.(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md border border-gray-100 dark:border-gray-800">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <Link2 size={18} className="text-red-500" />
            <h2 className="font-semibold text-gray-900 dark:text-white">Share {type === 'album' ? 'Album' : 'File'}</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Expiry selector — only shown when no token yet */}
          {!token && (
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Clock size={14} /> Link expiry
              </label>
              <div className="grid grid-cols-4 gap-2">
                {EXPIRY_OPTIONS.map(opt => (
                  <button
                    key={String(opt.value)}
                    onClick={() => setExpiresIn(opt.value)}
                    className={`py-2 rounded-lg text-xs font-medium border transition-colors ${
                      expiresIn === opt.value
                        ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-600'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Link display */}
          {token ? (
            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Share link</p>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={shareUrl}
                  className="flex-1 px-3 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 outline-none truncate"
                />
                <button
                  onClick={handleCopy}
                  className="shrink-0 px-3 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-lg hover:opacity-90 transition-opacity flex items-center gap-1.5 text-sm font-medium"
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-2">Anyone with this link can view and download.</p>
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Generate a link to share this {type === 'album' ? 'album' : 'file'} with anyone — no account needed.
            </p>
          )}

          {error && <p className="text-sm text-red-500">{error}</p>}

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            {token ? (
              <>
                <button
                  onClick={handleRevoke}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-4 py-2.5 border border-red-200 dark:border-red-900 text-red-600 rounded-xl text-sm font-medium hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-50"
                >
                  <Trash2 size={14} /> Revoke Link
                </button>
                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="flex-1 px-4 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {loading ? 'Regenerating…' : 'Regenerate Link'}
                </button>
              </>
            ) : (
              <button
                onClick={handleGenerate}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                <Link2 size={15} />
                {loading ? 'Generating…' : 'Generate Share Link'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
