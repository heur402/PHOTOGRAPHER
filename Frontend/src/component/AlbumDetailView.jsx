import { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Play, Trash2, Check, FolderOpen, Share2 } from 'lucide-react';
import { fetchAlbumById, removeFromAlbum } from '../services/albumService';
import { fetchMedia } from '../services/mediaService';
import AddToAlbumModal from './AddToAlbumModal';
import ShareModal from './ShareModal';

const AlbumDetailView = ({ album, onBack, onMediaClick }) => {
  const [detail, setDetail]         = useState(null);
  const [loading, setLoading]       = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showShare,    setShowShare]    = useState(false);
  const [shareToken,   setShareToken]   = useState(null);
  const [allMedia, setAllMedia]     = useState([]);

  const load = () => {
    setLoading(true);
    fetchAlbumById(album._id)
      .then(setDetail)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // load existing share token if any
    setShareToken(album.shareToken || null);
  }, [album._id]);

  const handleRemoveSelected = async () => {
    await Promise.all(selectedIds.map(id => removeFromAlbum(album._id, id)));
    setSelectedIds([]);
    load();
  };

  const toggleSelect = (e, id) => {
    e.stopPropagation();
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const openAddModal = async () => {
    const media = await fetchMedia();
    // Exclude already-in-album items
    const inAlbum = new Set((detail?.mediaItems || []).map(m => m._id));
    setAllMedia(media.filter(m => !inAlbum.has(m._id)));
    setShowAddModal(true);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const items = detail?.mediaItems || [];

  return (
    <div className="animate-fade-in relative min-h-screen pb-24">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={onBack}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-semibold text-gray-900 dark:text-white flex items-center gap-3">
            {detail?.name}
            <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-sm py-0.5 px-2.5 rounded-full font-medium">{items.length}</span>
          </h1>
          {detail?.description && <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{detail.description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowShare(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            <Share2 size={16} /> Share
          </button>
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand text-white rounded-xl text-sm font-medium hover:bg-red-700 transition-colors"
          >
            <Plus size={16} /> Add Media
          </button>
        </div>
      </div>

      {/* Selection bar */}
      {selectedIds.length > 0 && (
        <div className="flex items-center gap-3 mb-4 px-4 py-3 bg-red-50 dark:bg-red-950/30 rounded-xl border border-red-100 dark:border-red-900">
          <span className="text-sm font-medium text-brand">{selectedIds.length} selected</span>
          <button
            onClick={handleRemoveSelected}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors ml-auto"
          >
            <Trash2 size={14} /> Remove from album
          </button>
          <button onClick={() => setSelectedIds([])} className="text-sm text-gray-500 hover:text-gray-700">Cancel</button>
        </div>
      )}

      {/* Empty state */}
      {items.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <FolderOpen size={40} className="text-gray-300 mb-3" />
          <p className="text-gray-600 dark:text-gray-400 font-medium">This album is empty</p>
          <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Click "Add Media" to add photos or videos</p>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
        {items.map(item => {
          const isSelected = selectedIds.includes(item._id);
          return (
            <div
              key={item._id}
              onClick={() => onMediaClick?.(item)}
              className={`group relative aspect-square rounded-xl overflow-hidden cursor-pointer bg-gray-200 dark:bg-gray-800 transition-all ${
                isSelected ? 'ring-4 ring-brand ring-offset-2' : ''
              }`}
            >
              {item.type === 'video' ? (
                item.thumbnail ? (
                  <img
                    src={item.thumbnail}
                    alt={item.originalName}
                    className={`w-full h-full object-cover transition-transform duration-300 ${isSelected ? 'scale-105' : 'group-hover:scale-105'}`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-900">
                    <Play size={32} className="text-white opacity-60" />
                  </div>
                )
              ) : (
                <img
                  src={item.data || item.url}
                  alt={item.originalName}
                  className={`w-full h-full object-cover transition-transform duration-300 ${isSelected ? 'scale-105' : 'group-hover:scale-105'}`}
                />
              )}

              {/* Checkbox */}
              <button
                onClick={(e) => toggleSelect(e, item._id)}
                className={`absolute top-2 left-2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all z-10 ${
                  isSelected ? 'bg-brand border-brand' : 'border-white bg-black/20 opacity-0 group-hover:opacity-100'
                }`}
              >
                {isSelected && <Check size={14} className="text-white" />}
              </button>

              {item.type === 'video' && (
                <div className="absolute bottom-2 left-2 bg-black/60 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                  <Play size={10} className="fill-white" /> Video
                </div>
              )}
              {item.type === 'video' && item.thumbnail && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-10 h-10 bg-black/50 rounded-full flex items-center justify-center">
                    <Play size={18} className="text-white fill-white ml-0.5" />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Share modal */}
      {showShare && (
        <ShareModal
          type="album"
          id={album._id}
          existingToken={shareToken}
          onClose={() => setShowShare(false)}
          onTokenChange={setShareToken}
        />
      )}

      {/* Add to album modal */}
      {showAddModal && (
        <AddToAlbumModal
          albumId={album._id}
          availableMedia={allMedia}
          onClose={() => setShowAddModal(false)}
          onAdded={() => { setShowAddModal(false); load(); }}
        />
      )}
    </div>
  );
};

export default AlbumDetailView;
