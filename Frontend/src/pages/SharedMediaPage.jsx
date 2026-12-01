import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchSharedMedia, getSharedVideoStreamUrl } from '../services/shareService';
import { Download, X, Video } from 'lucide-react';

const fmt = (b) =>
  b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB`
  : b < 1024 ** 3  ? `${(b / 1024 ** 2).toFixed(1)} MB`
  : `${(b / 1024 ** 3).toFixed(2)} GB`;

export default function SharedMediaPage() {
  const { token } = useParams();
  const [media,   setMedia]   = useState(null);
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSharedMedia(token)
      .then(setMedia)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href     = media.type === 'video' ? getSharedVideoStreamUrl(token) : media.data;
    a.download = media.originalName;
    a.click();
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="w-8 h-8 border-4 border-red-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 gap-3 px-4 text-center">
      <div className="w-16 h-16 bg-red-100 dark:bg-red-950 rounded-full flex items-center justify-center">
        <X size={28} className="text-red-500" />
      </div>
      <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Link Unavailable</h1>
      <p className="text-gray-500 dark:text-gray-400 max-w-sm">{error}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4 md:px-8 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="text-xs font-medium bg-red-100 dark:bg-red-950 text-red-600 px-2 py-0.5 rounded-full">Shared File</span>
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white mt-1 truncate">{media.originalName}</h1>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-xs text-gray-400">{fmt(media.size)}</span>
              {media.expiresAt && (
                <span className="text-xs text-gray-400">Expires {new Date(media.expiresAt).toLocaleDateString()}</span>
              )}
            </div>
          </div>
          <button
            onClick={handleDownload}
            className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Download size={16} /> Download
          </button>
        </div>
      </div>

      {/* Media */}
      <div className="flex-1 flex items-center justify-center p-4 md:p-8">
        <div className="max-w-4xl w-full">
          {media.type === 'image' ? (
            <img
              src={media.data}
              alt={media.originalName}
              className="w-full rounded-2xl shadow-xl object-contain max-h-[75vh]"
            />
          ) : (
            <video
              src={getSharedVideoStreamUrl(token)}
              controls
              className="w-full rounded-2xl shadow-xl max-h-[75vh]"
            />
          )}
        </div>
      </div>
    </div>
  );
}
