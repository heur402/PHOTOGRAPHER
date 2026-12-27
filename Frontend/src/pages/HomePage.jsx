import { useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../component/Sidebar';
import TopBar from '../component/TopBar';
import PhotosView from '../component/PhotosView';
import AlbumsView from '../component/AlbumsView';
import AlbumDetailView from '../component/AlbumDetailView';
import FavoritesView from '../component/FavoritesView';
import TrashView from '../component/TrashView';
import UploadModal from '../component/UploadModal';
import CreateAlbumModal from '../component/CreateAlbumModal';
import SettingsView from '../component/SettingsView';
import MediaViewer from '../component/MediaViewer';
import SelectionActionBar from '../component/SelectionActionBar';
import AlbumPickerModal from '../component/AlbumPickerModal';
import { toggleFavorite, moveToTrash } from '../services/mediaService';

const HomePage = () => {
  const [activeTab, setActiveTab]                           = useState('photos');
  const [isUploadModalOpen, setIsUploadModalOpen]           = useState(false);
  const [isCreateAlbumModalOpen, setIsCreateAlbumModalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen]                   = useState(false);
  const [selectedAlbum, setSelectedAlbum]                   = useState(null);
  const [mediaRefreshKey, setMediaRefreshKey]               = useState(0);
  const [albumRefreshKey, setAlbumRefreshKey]               = useState(0);
  const [searchQuery, setSearchQuery]                       = useState('');

  // Global selection — lifted here so SelectionActionBar renders at root (never clipped by overflow)
  const [selectedIds, setSelectedIds]     = useState([]);
  const [showAlbumPicker, setShowAlbumPicker] = useState(false);

  // MediaViewer state
  const [viewerOpen, setViewerOpen]   = useState(false);
  const [viewerMedia, setViewerMedia] = useState(null);
  const [viewerList, setViewerList]   = useState([]);
  const [viewerIndex, setViewerIndex] = useState(0);

  const location = useLocation();

  const handleMediaClick = useCallback((item, list = []) => {
    const idx = list.findIndex(m => m._id === item._id);
    setViewerMedia(item);
    setViewerList(list);
    setViewerIndex(idx >= 0 ? idx : 0);
    setViewerOpen(true);
  }, []);

  const handleViewerNext = () => {
    if (viewerIndex < viewerList.length - 1) {
      setViewerMedia(viewerList[viewerIndex + 1]);
      setViewerIndex(i => i + 1);
    }
  };

  const handleViewerPrev = () => {
    if (viewerIndex > 0) {
      setViewerMedia(viewerList[viewerIndex - 1]);
      setViewerIndex(i => i - 1);
    }
  };

  const clearSelection = () => setSelectedIds([]);

  const handleGlobalFavorite = async () => {
    await Promise.all(selectedIds.map(id => toggleFavorite(id)));
    clearSelection();
    setMediaRefreshKey(k => k + 1);
  };

  const handleGlobalTrash = async () => {
    await Promise.all(selectedIds.map(id => moveToTrash(id)));
    clearSelection();
    setMediaRefreshKey(k => k + 1);
  };

  const handleUploadSuccess = () => setMediaRefreshKey(k => k + 1);
  const handleAlbumCreated  = () => setAlbumRefreshKey(k => k + 1);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSelectedAlbum(null);
    clearSelection();
    setSearchQuery('');
  };

  const renderContent = () => {
    if (location.pathname === '/setting') return <SettingsView />;

    if (activeTab === 'albums' && selectedAlbum) {
      return (
        <AlbumDetailView
          album={selectedAlbum}
          onBack={() => setSelectedAlbum(null)}
          onMediaClick={handleMediaClick}
        />
      );
    }

    switch (activeTab) {
      case 'photos':
        return (
          <PhotosView
            refreshKey={mediaRefreshKey}
            onMediaClick={handleMediaClick}
            selectedIds={selectedIds}
            setSelectedIds={setSelectedIds}
            searchQuery={searchQuery}
          />
        );
      case 'albums':
        return (
          <AlbumsView
            refreshKey={albumRefreshKey}
            onCreateAlbumClick={() => setIsCreateAlbumModalOpen(true)}
            onAlbumClick={setSelectedAlbum}
            searchQuery={searchQuery}
          />
        );
      case 'favorites':
        return (
          <FavoritesView
            refreshKey={mediaRefreshKey}
            onMediaClick={handleMediaClick}
            selectedIds={selectedIds}
            setSelectedIds={setSelectedIds}
            searchQuery={searchQuery}
          />
        );
      case 'trash':
        return <TrashView refreshKey={mediaRefreshKey} onMediaClick={handleMediaClick} />;
      case 'setting':
        return <SettingsView />;
      default:
        return (
          <PhotosView
            refreshKey={mediaRefreshKey}
            onMediaClick={handleMediaClick}
            selectedIds={selectedIds}
            setSelectedIds={setSelectedIds}
          />
        );
    }
  };

  return (
    <div className="h-screen w-full overflow-hidden bg-[#FAFAFA] dark:bg-gray-950 font-sans text-gray-900 dark:text-gray-100">

      <TopBar
        onUploadClick={() => setIsUploadModalOpen(true)}
        onMenuClick={() => setIsSidebarOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <Sidebar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        onUploadClick={() => setIsUploadModalOpen(true)}
        onCreateAlbumClick={() => setIsCreateAlbumModalOpen(true)}
      />

      <main className="ml-0 md:ml-[80px] lg:ml-[260px] h-[calc(100vh-72px)] mt-[72px] overflow-y-auto transition-all duration-300 dark:bg-gray-950">
        <div className="px-4 md:px-8 py-8">
          {renderContent()}
        </div>
      </main>

      {/* ── Modals ── */}
      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUploadSuccess={handleUploadSuccess}
      />

      <CreateAlbumModal
        isOpen={isCreateAlbumModalOpen}
        onClose={() => setIsCreateAlbumModalOpen(false)}
        onCreate={handleAlbumCreated}
      />

      <MediaViewer
        isOpen={viewerOpen}
        onClose={() => setViewerOpen(false)}
        media={viewerMedia}
        onNext={viewerIndex < viewerList.length - 1 ? handleViewerNext : null}
        onPrev={viewerIndex > 0 ? handleViewerPrev : null}
        onMediaUpdated={() => setMediaRefreshKey(k => k + 1)}
      />

      {/* SelectionActionBar at root — fixed positioning never clipped by overflow-y-auto */}
      <SelectionActionBar
        selectedCount={selectedIds.length}
        onClear={clearSelection}
        onFavorite={handleGlobalFavorite}
        onAddToAlbum={() => setShowAlbumPicker(true)}
        onMoveToTrash={handleGlobalTrash}
      />

      {showAlbumPicker && (
        <AlbumPickerModal
          selectedMediaIds={selectedIds}
          onClose={() => setShowAlbumPicker(false)}
          onDone={() => { setShowAlbumPicker(false); clearSelection(); }}
        />
      )}

    </div>
  );
};

export default HomePage;
