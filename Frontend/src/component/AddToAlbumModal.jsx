import { useState } from 'react';
import { X, Check, Play, Loader2 } from 'lucide-react';
import { addMediaToAlbum } from '../services/albumService';

const AddToAlbumModal = ({ albumId, availableMedia, onClose, onAdded }) => {
  const [selectedIds, setSelectedIds] = useState([]);
  const [saving, setSaving] = useState(false);

  const toggle = (id) =>
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);

  const handleAdd = async () => {
    if (!selectedIds.length) return;
    setSaving(true);
    try {
      await addMediaToAlbum(albumId, selectedIds);
      onAdded();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="p-6 flex justify-between items-center border-b border-gray-100 dark:border-gray-800 shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Add Media to Album</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Select photos or videos from your library</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-1"><X size={20} /></button>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {availableMedia.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-gray-500 dark:text-gray-400 font-medium">All your media is already in this album</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {availableMedia.map(item => {
                const isSelected = selectedIds.includes(item._id);
                return (
                  <div
                    key={item._id}
                    onClick={() => toggle(item._id)}
                    className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer bg-gray-200 transition-all ${
                      isSelected ? 'ring-4 ring-brand ring-offset-2' : 'hover:opacity-90'
                    }`}
                  >
                    <img src={item.data || item.url} alt={item.originalName} className="w-full h-full object-cover" />
                    {isSelected && (
                      <>
                        <div className="absolute inset-0 bg-black/20" />
                        <div className="absolute top-2 right-2 w-6 h-6 bg-brand rounded-full flex items-center justify-center">
                          <Check size={14} className="text-white" />
                        </div>
                      </>
                    )}
                    {item.type === 'video' && (
                      <div className="absolute bottom-2 left-2 bg-black/60 text-white px-1.5 py-0.5 rounded text-xs flex items-center gap-1">
                        <Play size={9} className="fill-white" /> Video
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-3 shrink-0">
          <button onClick={onClose} className="px-5 py-2.5 rounded-lg font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
            Cancel
          </button>
          <button
            onClick={handleAdd}
            disabled={!selectedIds.length || saving}
            className="px-6 py-2.5 rounded-lg font-medium bg-brand text-white hover:bg-red-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {saving && <Loader2 size={15} className="animate-spin" />}
            Add {selectedIds.length > 0 ? `${selectedIds.length} Item${selectedIds.length > 1 ? 's' : ''}` : ''}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddToAlbumModal;
