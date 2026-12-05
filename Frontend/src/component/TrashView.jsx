import { useState, useEffect, useCallback } from 'react';
import { Trash2, RotateCcw, Play } from 'lucide-react';
import { fetchTrash, restoreMedia, deleteMedia, clearTrash } from '../services/mediaService';

const TrashView = ({ onMediaClick, refreshKey }) => {
  const [items, setItems]   = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    fetchTrash()
      .then(setItems)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const handleRestore = async (id) => {
    await restoreMedia(id);
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this item? This cannot be undone.')) return;
    await deleteMedia(id);
    load();
  };

  const handleClearTrash = async () => {
    if (!window.confirm('Permanently delete all items in trash? This cannot be undone.')) return;
    await clearTrash();
    load();
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-end mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-gray-900 dark:text-white flex items-center gap-3">
            Trash
            <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-sm py-0.5 px-2.5 rounded-full font-medium">{items.length}</span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Items in trash can be restored or permanently removed</p>
        </div>
        {items.length > 0 && (
          <button
            onClick={handleClearTrash}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 text-red-600 font-medium text-sm hover:bg-red-100 transition-colors border border-red-100"
          >
            <Trash2 size={16} /> Clear Trash
          </button>
        )}
      </div>

      {items.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
            <Trash2 size={28} className="text-gray-400" />
          </div>
          <p className="text-gray-700 dark:text-gray-300 font-medium">Trash is empty</p>
          <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Deleted items will appear here</p>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {items.map(item => (
          <div key={item._id} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
            <div className="relative aspect-square cursor-pointer" onClick={() => onMediaClick?.(item)}>
              {item.type === 'video' ? (
                item.thumbnail ? (
                  <img src={item.thumbnail} alt={item.originalName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-900">
                    <Play size={32} className="text-white opacity-60" />
                  </div>
                )
              ) : (
                <img src={item.data} alt={item.originalName} className="w-full h-full object-cover" />
              )}
              {item.type === 'video' && item.thumbnail && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-10 h-10 bg-black/50 rounded-full flex items-center justify-center">
                    <Play size={18} className="text-white fill-white ml-0.5" />
                  </div>
                </div>
              )}
              {item.type === 'video' && (
                <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-0.5 rounded text-xs flex items-center gap-1">
                  <Play size={10} className="fill-white" /> Video
                </div>
              )}
            </div>
            <div className="px-3 py-2.5 flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">{item.originalName}</p>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleRestore(item._id)}
                  title="Restore"
                  className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-green-50 text-gray-400 hover:text-green-600 transition-colors"
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  onClick={() => handleDelete(item._id)}
                  title="Delete permanently"
                  className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrashView;
