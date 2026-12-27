import { useState } from 'react';
import { X, Star, Download, Trash2, ChevronLeft, ChevronRight, Image as ImageIcon, Calendar, HardDrive, Info, Share2, Play, Pencil, Check } from 'lucide-react';
import { toggleFavorite, moveToTrash, getVideoStreamUrl, updateDescription } from '../services/mediaService';
import ShareModal from './ShareModal';

const formatSize = (bytes) => {
  if (!bytes) return '—';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const MediaViewer = ({ isOpen, onClose, media, onNext, onPrev, onMediaUpdated }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [showShare,   setShowShare]   = useState(false);
  const [editingDesc, setEditingDesc] = useState(false);
  const [descValue,   setDescValue]   = useState('');

  if (!isOpen || !media) return null;

  const handleFavorite = async () => {
    await toggleFavorite(media._id);
    onMediaUpdated?.();
  };

  const handleTrash = async () => {
    await moveToTrash(media._id);
    onMediaUpdated?.();
    onClose();
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = media.type === 'video' ? getVideoStreamUrl(media._id) : media.data;
    a.download = media.originalName || 'download';
    a.click();
  };

  const handleSaveDesc = async () => {
    await updateDescription(media._id, descValue);
    setEditingDesc(false);
    onMediaUpdated?.();
  };

  // Shared details content used in both sidebar and bottom sheet
  const DetailsContent = () => (
    <div className="p-5 space-y-5 overflow-y-auto flex-1">
      <div>
        <p className="text-xs text-gray-400 mb-1">File name</p>
        <p className="text-sm text-gray-900 break-all">{media.originalName}</p>
      </div>
      <div>
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs text-gray-400">Description</p>
          {!editingDesc && (
            <button onClick={() => { setDescValue(media.description || ''); setEditingDesc(true); }} className="text-gray-400 hover:text-gray-600">
              <Pencil size={13} />
            </button>
          )}
        </div>
        {editingDesc ? (
          <div className="flex gap-1">
            <input
              autoFocus
              value={descValue}
              onChange={e => setDescValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSaveDesc(); if (e.key === 'Escape') setEditingDesc(false); }}
              className="flex-1 text-sm border border-gray-200 rounded-lg px-2 py-1 outline-none focus:ring-2 focus:ring-brand"
              placeholder="Add a description..."
            />
            <button onClick={handleSaveDesc} className="p-1.5 bg-brand text-white rounded-lg hover:opacity-90"><Check size={13} /></button>
            <button onClick={() => setEditingDesc(false)} className="p-1.5 text-gray-400 hover:text-gray-600"><X size={13} /></button>
          </div>
        ) : (
          <p className="text-sm text-gray-900">{media.description || <span className="text-gray-400 italic">No description</span>}</p>
        )}
      </div>
      <div className="flex gap-3">
        <ImageIcon size={17} className="text-orange-400 mt-0.5 shrink-0" />
        <div>
          <p className="text-xs text-gray-400 mb-0.5">Type</p>
          <p className="text-sm text-gray-900 capitalize">{media.mimetype}</p>
        </div>
      </div>
      <div className="flex gap-3">
        <Calendar size={17} className="text-brand mt-0.5 shrink-0" />
        <div>
          <p className="text-xs text-gray-400 mb-0.5">Uploaded</p>
          <p className="text-sm text-gray-900">{formatDate(media.createdAt)}</p>
        </div>
      </div>
      <div className="flex gap-3">
        <HardDrive size={17} className="text-yellow-500 mt-0.5 shrink-0" />
        <div>
          <p className="text-xs text-gray-400 mb-0.5">File size</p>
          <p className="text-sm text-gray-900">{formatSize(media.size)}</p>
        </div>
      </div>
      <div className="pt-4 border-t border-gray-100 space-y-2">
        <button
          onClick={handleFavorite}
          className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Star size={16} className={media.isFavorite ? 'text-yellow-400 fill-yellow-400' : 'text-gray-400'} />
          {media.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
        </button>
        <button
          onClick={handleDownload}
          className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Download size={16} className="text-gray-400" /> Download
        </button>
        <button
          onClick={handleTrash}
          className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-100 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          <Trash2 size={16} /> Move to Trash
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/90 z-[100] flex font-sans animate-fade-in">

      {/* Left — Main media area */}
      <div className="flex-1 flex flex-col relative">

        {/* Top toolbar */}
        <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/60 to-transparent">
          <div className="min-w-0 flex-1 mr-2">
            <h2 className="text-sm font-medium text-white truncate">{media.originalName}</h2>
            <span className="text-xs text-gray-400 capitalize">{media.type}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button onClick={handleFavorite} className="p-2 hover:bg-white/10 rounded-full transition-colors">
              <Star size={20} className={media.isFavorite ? 'text-yellow-400 fill-yellow-400' : 'text-white'} />
            </button>
            <button onClick={() => setShowShare(true)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white">
              <Share2 size={20} />
            </button>
            <button onClick={handleDownload} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white">
              <Download size={20} />
            </button>
            <button onClick={handleTrash} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white">
              <Trash2 size={20} />
            </button>
            {/* Info button — mobile only */}
            <button
              onClick={() => setShowDetails(true)}
              className="md:hidden p-2 hover:bg-white/10 rounded-full transition-colors text-white"
            >
              <Info size={20} />
            </button>
            <div className="w-px h-5 bg-white/20 mx-1" />
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white">
              <X size={22} />
            </button>
          </div>
        </div>

        {/* Media */}
        <div className="flex-1 flex items-center justify-center p-8 pt-20 pb-8">
          {media.type === 'video' ? (
            <video
              key={media._id}
              src={getVideoStreamUrl(media._id)}
              controls
              autoPlay
              className="max-h-full max-w-full rounded-lg shadow-2xl"
              style={{ maxHeight: 'calc(100vh - 160px)' }}
            />
          ) : (
            <img
              src={media.data}
              alt={media.originalName}
              className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
            />
          )}
        </div>

        {/* Prev / Next */}
        {onPrev && (
          <button
            onClick={onPrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/50 text-white rounded-full flex items-center justify-center hover:bg-white/20 transition-colors"
          >
            <ChevronLeft size={22} />
          </button>
        )}
        {onNext && (
          <button
            onClick={onNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/50 text-white rounded-full flex items-center justify-center hover:bg-white/20 transition-colors"
          >
            <ChevronRight size={22} />
          </button>
        )}
      </div>

      {/* Right — Details sidebar (desktop) */}
      <div className="hidden md:flex w-72 bg-white h-full flex-col border-l border-gray-200">
        <div className="p-5 flex justify-between items-center border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">Details</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
        </div>
        <div className="w-full h-40 bg-gray-100 overflow-hidden shrink-0">
          {media.type === 'video' ? (
            media.thumbnail ? (
              <img src={media.thumbnail} alt={media.originalName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-900">
                <Play size={28} className="text-white opacity-60" />
              </div>
            )
          ) : (
            <img src={media.data} alt={media.originalName} className="w-full h-full object-cover" />
          )}
        </div>
        <DetailsContent />
      </div>

      {/* Bottom sheet — mobile details */}
      {showDetails && (
        <div className="md:hidden fixed inset-0 z-[110] flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowDetails(false)} />
          <div className="relative bg-white rounded-t-2xl flex flex-col animate-sheet-up" style={{ maxHeight: '85vh' }}>
            {/* Handle bar */}
            <div className="flex justify-center pt-3 pb-1 shrink-0">
              <div className="w-10 h-1 bg-gray-300 rounded-full" />
            </div>
            {/* Header */}
            <div className="px-4 pb-3 flex justify-between items-center shrink-0">
              <h3 className="font-semibold text-gray-900">Details</h3>
              <button onClick={() => setShowDetails(false)} className="text-gray-400 p-1">
                <X size={18} />
              </button>
            </div>
            {/* Thumbnail */}
            <div className="mx-4 mb-3 rounded-xl overflow-hidden h-40 bg-gray-100 shrink-0">
              {media.type === 'video' ? (
                media.thumbnail ? (
                  <img src={media.thumbnail} alt={media.originalName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-900">
                    <Play size={28} className="text-white opacity-60" />
                  </div>
                )
              ) : (
                <img src={media.data} alt={media.originalName} className="w-full h-full object-cover" />
              )}
            </div>
            {/* Scrollable info */}
            <div className="overflow-y-auto flex-1 px-4 pb-2 space-y-4">
              <div>
                <p className="text-xs text-gray-400 mb-0.5">File name</p>
                <p className="text-sm text-gray-900 break-all">{media.originalName}</p>
              </div>
              <div className="flex gap-3">
                <ImageIcon size={16} className="text-orange-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Type</p>
                  <p className="text-sm text-gray-900">{media.mimetype}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <Calendar size={16} className="text-brand mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Uploaded</p>
                  <p className="text-sm text-gray-900">{formatDate(media.createdAt)}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <HardDrive size={16} className="text-yellow-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">File size</p>
                  <p className="text-sm text-gray-900">{formatSize(media.size)}</p>
                </div>
              </div>
            </div>
            {/* Actions pinned to bottom */}
            <div className="px-4 pt-3 pb-6 border-t border-gray-100 space-y-2 shrink-0">
              <button
                onClick={handleFavorite}
                className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700"
              >
                <Star size={16} className={media.isFavorite ? 'text-yellow-400 fill-yellow-400' : 'text-gray-400'} />
                {media.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
              </button>
              <button
                onClick={handleDownload}
                className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700"
              >
                <Download size={16} className="text-gray-400" /> Download
              </button>
              <div className="h-4" />
              <button
                onClick={handleTrash}
                className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-100 text-sm font-medium text-red-600"
              >
                <Trash2 size={16} /> Move to Trash
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share modal */}
      {showShare && (
        <ShareModal
          type="media"
          id={media._id}
          existingToken={media.shareToken || null}
          onClose={() => setShowShare(false)}
        />
      )}

    </div>
  );
};

export default MediaViewer;
