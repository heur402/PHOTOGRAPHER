import { useState, useEffect } from 'react';
import { X, FolderOpen, Plus, Check, Loader2 } from 'lucide-react';
import { fetchAlbums, addMediaToAlbum } from '../services/albumService';

const AlbumPickerModal = ({ selectedMediaIds, onClose, onDone }) => {
  const [albums, setAlbums]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [pickedId, setPickedId] = useState(null);

  useEffect(() => {
    fetchAlbums()
      .then(setAlbums)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleAdd = async () => {
    if (!pickedId) return;
    setSaving(true);
    try {
      await addMediaToAlbum(pickedId, selectedMediaIds);
      onDone();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="p-5 flex justify-between items-center border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Add to Album</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{selectedMediaIds.length} item{selectedMediaIds.length > 1 ? 's' : ''} selected</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-1"><X size={18} /></button>
        </div>

        {/* Album list */}
        <div className="max-h-72 overflow-y-auto p-3 space-y-1">
          {loading && (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {!loading && albums.length === 0 && (
            <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">No albums yet. Create one first.</div>
          )}
          {albums.map(album => (
            <button
              key={album._id}
              onClick={() => setPickedId(album._id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-left ${
                pickedId === album._id ? 'bg-red-50 dark:bg-red-950/30 border border-brand' : 'hover:bg-gray-50 dark:hover:bg-gray-800 border border-transparent'
              }`}
            >
              <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 overflow-hidden shrink-0 flex items-center justify-center">
                {album.coverImage
                  ? <img src={album.coverImage} alt={album.name} className="w-full h-full object-cover" />
                  : <FolderOpen size={18} className="text-gray-400" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{album.name}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">{album.count} item{album.count !== 1 ? 's' : ''}</p>
              </div>
              {pickedId === album._id && <Check size={16} className="text-brand shrink-0" />}
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
            Cancel
          </button>
          <button
            onClick={handleAdd}
            disabled={!pickedId || saving}
            className="px-5 py-2 rounded-lg text-sm font-medium bg-brand text-white hover:bg-red-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            Add to Album
          </button>
        </div>
      </div>
    </div>
  );
};

export default AlbumPickerModal;
