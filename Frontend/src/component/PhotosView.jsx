import { useState, useEffect, useCallback } from 'react';
import { Play, Image as ImageIcon, Video, Star, Check } from 'lucide-react';
import { fetchMedia } from '../services/mediaService';

const smartMatch = (item, query) => {
  if (!query.trim()) return true;
  const q = query.toLowerCase().trim();
  const name = (item.originalName || '').toLowerCase().replace(/[_\-.]/g, ' ');
  const desc = (item.description || '').toLowerCase();
  // Exact substring match first
  if (name.includes(q) || desc.includes(q)) return true;
  // Token-based: every word in query must appear somewhere
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every(t => name.includes(t) || desc.includes(t));
};

const groupByDate = (items) => {
  const map = {};
  items.forEach(item => {
    const d = new Date(item.createdAt);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    let label;
    if (d.toDateString() === today.toDateString()) label = 'Today';
    else if (d.toDateString() === yesterday.toDateString()) label = 'Yesterday';
    else label = d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
    if (!map[label]) map[label] = [];
    map[label].push(item);
  });
  return Object.entries(map).map(([date, items]) => ({ date, items }));
};

const PhotosView = ({ onMediaClick, refreshKey, selectedIds, setSelectedIds, searchQuery = '' }) => {
  const [media, setMedia]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');

  const load = useCallback(() => {
    setLoading(true);
    fetchMedia()
      .then(setMedia)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const filtered = media.filter(m => {
    if (activeFilter === 'Photos') return m.type === 'image' && smartMatch(m, searchQuery);
    if (activeFilter === 'Videos') return m.type === 'video' && smartMatch(m, searchQuery);
    return smartMatch(m, searchQuery);
  });

  const groups = groupByDate(filtered);

  const toggleSelection = (e, id) => {
    e.stopPropagation();
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const toggleGroupSelection = (items) => {
    const ids = items.map(i => i._id);
    const allSelected = ids.every(id => selectedIds.includes(id));
    setSelectedIds(prev =>
      allSelected ? prev.filter(id => !ids.includes(id)) : [...new Set([...prev, ...ids])]
    );
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-gray-900 dark:text-white flex items-center gap-3">
            Photos & Videos
            <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-sm py-0.5 px-2.5 rounded-full font-medium">{filtered.length}</span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">All your preserved photos and videos, automatically organized by date</p>
        </div>
        <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-full self-start md:self-auto shrink-0">
          {['All', 'Photos', 'Videos'].map(f => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium flex items-center gap-1.5 transition-all ${
                activeFilter === f ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}
            >
              {f === 'Photos' && <ImageIcon size={14} />}
              {f === 'Videos' && <Video size={14} />}
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Empty state */}
      {groups.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
            <ImageIcon size={28} className="text-gray-400" />
          </div>
          {searchQuery ? (
            <>
              <p className="text-gray-700 dark:text-gray-300 font-medium">No results for "{searchQuery}"</p>
              <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Try a different name or description</p>
            </>
          ) : (
            <>
              <p className="text-gray-700 dark:text-gray-300 font-medium">No media yet</p>
              <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Upload your first photo or video to get started</p>
            </>
          )}
        </div>
      )}

      {/* Groups */}
      {groups.map((group, index) => {
        const groupIds = group.items.map(i => i._id);
        const isGroupSelected = groupIds.every(id => selectedIds.includes(id));
        return (
          <div key={index} className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <button
                onClick={() => toggleGroupSelection(group.items)}
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                  isGroupSelected ? 'bg-brand border-brand' : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 bg-white dark:bg-gray-800'
                }`}
              >
                {isGroupSelected && <Check size={10} className="text-white" />}
              </button>
              <h2 className="text-base font-semibold text-gray-700 dark:text-gray-300">
                {group.date} <span className="text-gray-400 dark:text-gray-500 font-normal text-sm ml-1">({group.items.length})</span>
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
              {group.items.map(item => {
                const isSelected = selectedIds.includes(item._id);
                return (
                  <div
                    key={item._id}
                    onClick={() => onMediaClick?.(item, filtered)}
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
                        src={item.data}
                        alt={item.originalName}
                        className={`w-full h-full object-cover transition-transform duration-300 ${isSelected ? 'scale-105' : 'group-hover:scale-105'}`}
                      />
                    )}
                    {isSelected && <div className="absolute inset-0 bg-black/20" />}

                    <button
                      onClick={(e) => toggleSelection(e, item._id)}
                      className={`absolute top-2 left-2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all z-10 ${
                        isSelected ? 'bg-brand border-brand' : 'border-white bg-black/20 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {isSelected && <Check size={14} className="text-white" />}
                    </button>

                {item.type === 'video' && (
                      <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                        <Play size={10} className="fill-white" /> Video
                      </div>
                    )}
                    {/* play overlay on video thumbnail */}
                    {item.type === 'video' && item.thumbnail && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-10 h-10 bg-black/50 rounded-full flex items-center justify-center">
                          <Play size={18} className="text-white fill-white ml-0.5" />
                        </div>
                      </div>
                    )}

                    {item.isFavorite && (
                      <Star className="absolute top-2 right-2 text-yellow-400 fill-yellow-400 drop-shadow-md" size={18} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default PhotosView;
