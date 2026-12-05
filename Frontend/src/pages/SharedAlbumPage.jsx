import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchSharedAlbum, getAlbumVideoStreamUrl } from '../services/shareService';
import { Download, Image, Video, X, ChevronLeft, ChevronRight } from 'lucide-react';

const fmt = (b) =>
  b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB`
  : b < 1024 ** 3  ? `${(b / 1024 ** 2).toFixed(1)} MB`
  : `${(b / 1024 ** 3).toFixed(2)} GB`;

const downloadItem = (item, albumToken) => {
  const a = document.createElement('a');
  a.href     = item.type === 'video' ? getAlbumVideoStreamUrl(albumToken, item._id) : item.data;
  a.download = item.originalName;
  a.click();
};

const downloadAll = (items, albumToken) => {
  items.forEach((item, i) => {
    setTimeout(() => downloadItem(item, albumToken), i * 300);
  });
};

export default function SharedAlbumPage() {
  const { token } = useParams();
  const [album,   setAlbum]   = useState(null);
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(true);
  const [viewer,  setViewer]  = useState(null); // { index }

  useEffect(() => {
    fetchSharedAlbum(token)
      .then(setAlbum)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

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

  const items = album.mediaItems;
  const current = viewer !== null ? items[viewer] : null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4 md:px-8 py-5">
        <div className="max-w-6xl mx-auto flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-medium bg-red-100 dark:bg-red-950 text-red-600 px-2 py-0.5 rounded-full">Shared Album</span>
              {album.expiresAt && (
                <span className="text-xs text-gray-400">
                  Expires {new Date(album.expiresAt).toLocaleDateString()}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{album.name}</h1>
            {album.description && <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{album.description}</p>}
            <p className="text-xs text-gray-400 mt-1">{items.length} item{items.length !== 1 ? 's' : ''}</p>
          </div>
          {items.length > 0 && (
            <button
              onClick={() => downloadAll(items, token)}
              className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Download size={16} /> Download All
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">
        {items.length === 0 ? (
          <div className="text-center py-20 text-gray-400">This album is empty.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
            {items.map((item, idx) => (
              <div
                key={item._id}
                className="group relative aspect-square bg-gray-200 dark:bg-gray-800 rounded-xl overflow-hidden cursor-pointer"
                onClick={() => setViewer(idx)}
              >
                {item.type === 'image' ? (
                  <img src={item.data} alt={item.originalName} className="w-full h-full object-cover" />
                ) : item.thumbnail ? (
                  <img src={item.thumbnail} alt={item.originalName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-900">
                    <Video size={32} className="text-gray-400" />
                  </div>
                )}
                {item.type === 'video' && (item.thumbnail
                  ? <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 bg-black/50 rounded-full flex items-center justify-center">
                        <ChevronRight size={0} className="hidden" />
                        <svg viewBox="0 0 24 24" className="w-5 h-5 text-white fill-white ml-0.5"><polygon points="5,3 19,12 5,21" /></svg>
                      </div>
                    </div>
                  : null
                )}
                {item.type === 'video' && item.thumbnail && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-10 h-10 bg-black/50 rounded-full flex items-center justify-center">
                      <Download size={0} className="hidden" />
                      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white ml-0.5"><polygon points="5,3 19,12 5,21" /></svg>
                    </div>
                  </div>
                )}
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-end justify-end p-2 opacity-0 group-hover:opacity-100">
                  <button
                    onClick={e => { e.stopPropagation(); downloadItem(item, token); }}
                    className="w-8 h-8 bg-white/90 rounded-lg flex items-center justify-center hover:bg-white transition-colors"
                  >
                    <Download size={14} className="text-gray-800" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox viewer */}
      {current && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col">
          {/* Top bar */}
          <div className="flex items-center justify-between px-4 py-3 shrink-0">
            <p className="text-white/70 text-sm truncate max-w-xs">{current.originalName}</p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => downloadItem(current, token)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm transition-colors"
              >
                <Download size={14} /> Download
              </button>
              <button onClick={() => setViewer(null)} className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-lg flex items-center justify-center transition-colors">
                <X size={18} className="text-white" />
              </button>
            </div>
          </div>

          {/* Media */}
          <div className="flex-1 flex items-center justify-center relative px-12 min-h-0">
            {current.type === 'image' ? (
              <img src={current.data} alt={current.originalName} className="max-w-full max-h-full object-contain rounded-lg" />
            ) : (
              <video
                key={current._id}
                src={getAlbumVideoStreamUrl(token, current._id)}
                controls
                className="max-w-full max-h-full rounded-lg"
              />
            )}

            {/* Prev / Next */}
            {viewer > 0 && (
              <button
                onClick={() => setViewer(v => v - 1)}
                className="absolute left-2 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
              >
                <ChevronLeft size={22} className="text-white" />
              </button>
            )}
            {viewer < items.length - 1 && (
              <button
                onClick={() => setViewer(v => v + 1)}
                className="absolute right-2 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
              >
                <ChevronRight size={22} className="text-white" />
              </button>
            )}
          </div>

          {/* Bottom strip */}
          <div className="shrink-0 px-4 py-3 flex items-center justify-center gap-1 overflow-x-auto hide-scrollbar">
            {items.map((item, idx) => (
              <button
                key={item._id}
                onClick={() => setViewer(idx)}
                className={`shrink-0 w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${idx === viewer ? 'border-white' : 'border-transparent opacity-50 hover:opacity-80'}`}
              >
                {item.type === 'image'
                  ? <img src={item.data} alt="" className="w-full h-full object-cover" />
                  : item.thumbnail
                    ? <img src={item.thumbnail} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full bg-gray-700 flex items-center justify-center"><Video size={14} className="text-gray-400" /></div>
                }
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
