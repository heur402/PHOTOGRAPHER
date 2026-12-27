import { useState, useEffect } from 'react';
import { Plus, Trash2, FolderOpen } from 'lucide-react';
import { fetchAlbums, deleteAlbum } from '../services/albumService';

const AlbumsView = ({ onCreateAlbumClick, onAlbumClick, refreshKey, searchQuery = '' }) => {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetchAlbums()
      .then(setAlbums)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [refreshKey]);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this album? Media inside will not be deleted.')) return;
    await deleteAlbum(id);
    load();
  };

  const filtered = albums.filter(a => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const name = (a.name || '').toLowerCase();
    const desc = (a.description || '').toLowerCase();
    if (name.includes(q) || desc.includes(q)) return true;
    return q.split(/\s+/).filter(Boolean).every(t => name.includes(t) || desc.includes(t));
  });

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-semibold text-gray-900 dark:text-white flex items-center gap-3">
          Albums
          <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-sm py-0.5 px-2.5 rounded-full font-medium">{filtered.length}</span>
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Group your photos into beautiful stories</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">

        {/* New Album card */}
        <button
          onClick={onCreateAlbumClick}
          className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl flex flex-col items-center justify-center h-64 cursor-pointer hover:border-brand hover:bg-red-50 dark:hover:bg-red-950/20 transition-all group w-full outline-none"
        >
          <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center text-brand mb-3 group-hover:bg-brand group-hover:text-white transition-colors">
            <Plus size={24} />
          </div>
          <span className="font-medium text-gray-700 dark:text-gray-300">New Album</span>
        </button>

        {/* Album cards */}
        {filtered.map(album => (
          <div
            key={album._id}
            onClick={() => onAlbumClick(album)}
            className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden hover:shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer group relative"
          >
            {/* Cover */}
            <div className="w-full h-44 bg-gray-100 dark:bg-gray-800 flex items-center justify-center overflow-hidden">
              {album.coverImage ? (
                <img src={album.coverImage} alt={album.name} className="w-full h-full object-cover" />
              ) : (
                <FolderOpen size={40} className="text-gray-300" />
              )}
            </div>

            <div className="p-4 flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1 truncate max-w-[140px]">{album.name}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{album.count} {album.count === 1 ? 'item' : 'items'}</p>
              </div>
              {/* Delete button */}
              <button
                onClick={(e) => handleDelete(e, album._id)}
                className="opacity-0 group-hover:opacity-100 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}

        {/* Empty state when no albums */}
        {filtered.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-16 text-center">
            <FolderOpen size={40} className="text-gray-300 mb-3" />
            {searchQuery ? (
              <>
                <p className="text-gray-600 dark:text-gray-400 font-medium">No results for "{searchQuery}"</p>
                <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Try a different album name or description</p>
              </>
            ) : (
              <>
                <p className="text-gray-600 dark:text-gray-400 font-medium">No albums yet</p>
                <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Create your first album to organize your media</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AlbumsView;
