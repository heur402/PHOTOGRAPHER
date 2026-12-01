import { useState } from 'react';
import { X, FolderPlus, Loader2 } from 'lucide-react';
import { createAlbum } from '../services/albumService';

const CreateAlbumModal = ({ isOpen, onClose, onCreate }) => {
  const [albumName, setAlbumName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!albumName.trim()) return;
    setLoading(true);
    setError('');
    try {
      const album = await createAlbum({ name: albumName, description });
      onCreate(album);
      setAlbumName('');
      setDescription('');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-gray-900 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden transform scale-100 transition-transform"
        onClick={e => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-6 flex justify-between items-start border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center text-brand">
              <FolderPlus size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Create New Album</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Group your photos into a new collection</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors p-1">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            {/* Album Name Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Album Name <span className="text-brand">*</span></label>
              <input
                type="text"
                value={albumName}
                onChange={(e) => setAlbumName(e.target.value)}
                placeholder="e.g., Summer Vacation, Family, Work..."
                className="w-full px-4 py-3 rounded-lg bg-gray-100 dark:bg-gray-800 border border-transparent dark:border-gray-700 outline-none focus:ring-2 focus:ring-brand transition-all text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-500"
                autoFocus
                required
              />
            </div>

            {/* Description Textarea */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description <span className="text-gray-400 font-normal">(Optional)</span></label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a short description for this album..."
                rows="3"
                className="w-full px-4 py-3 rounded-lg bg-gray-100 dark:bg-gray-800 border border-transparent dark:border-gray-700 outline-none focus:ring-2 focus:ring-brand transition-all text-gray-900 dark:text-gray-100 placeholder-gray-500 resize-none"
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-500 px-6">{error}</p>}
          {/* Footer */}
          <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!albumName.trim() || loading}
              className="px-6 py-2.5 rounded-lg font-medium bg-black text-white hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              Create Album
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

export default CreateAlbumModal;