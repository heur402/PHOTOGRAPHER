import { X, Star, FolderPlus, Trash2 } from 'lucide-react';

const SelectionActionBar = ({ selectedCount, onClear, onFavorite, onAddToAlbum, onMoveToTrash }) => {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] pointer-events-none animate-slide-up">
      <div className="pointer-events-auto bg-white dark:bg-gray-900 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.15)] border border-gray-100 dark:border-gray-700 flex items-center px-2 py-2 gap-1">

        {/* Clear */}
        <button
          onClick={onClear}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition-colors shrink-0"
          title="Clear selection"
        >
          <X size={16} />
        </button>

        {/* Count */}
        <span className="text-sm font-semibold text-brand px-2 whitespace-nowrap">
          {selectedCount} selected
        </span>

        <div className="w-px h-5 bg-gray-200 dark:bg-gray-700 mx-1 shrink-0" />

        {/* Favorite */}
        <button
          onClick={onFavorite}
          className="flex items-center gap-2 px-3 py-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-sm font-medium text-gray-700 dark:text-gray-300 transition-colors whitespace-nowrap"
        >
          <Star size={15} />
          <span className="hidden sm:inline">Favorite</span>
        </button>

        {/* Add to Album */}
        <button
          onClick={onAddToAlbum}
          className="flex items-center gap-2 px-3 py-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-sm font-medium text-gray-700 dark:text-gray-300 transition-colors whitespace-nowrap"
        >
          <FolderPlus size={15} />
          <span className="hidden sm:inline">Add to album</span>
        </button>

        {/* Trash */}
        <button
          onClick={onMoveToTrash}
          className="flex items-center gap-2 px-3 py-2 rounded-full hover:bg-red-50 text-sm font-medium text-red-600 transition-colors whitespace-nowrap"
        >
          <Trash2 size={15} />
          <span className="hidden sm:inline">Move to trash</span>
        </button>

      </div>
    </div>
  );
};

export default SelectionActionBar;
