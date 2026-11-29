import { useState } from 'react';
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

const HomePage = () => {
  const [activeTab, setActiveTab]                   = useState('photos');
  const [isUploadModalOpen, setIsUploadModalOpen]   = useState(false);
  const [isCreateAlbumModalOpen, setIsCreateAlbumModalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen]           = useState(false);
  const [selectedAlbum, setSelectedAlbum]           = useState(null); // album detail
  const [mediaRefreshKey, setMediaRefreshKey]       = useState(0);
  const [albumRefreshKey, setAlbumRefreshKey]       = useState(0);

  const location = useLocation();

  const handleUploadSuccess = () => {
    setMediaRefreshKey(k => k + 1);
  };

  const handleAlbumCreated = () => {
    setAlbumRefreshKey(k => k + 1);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSelectedAlbum(null); // reset album detail when switching tabs
  };

  const renderContent = () => {
    if (location.pathname === '/setting') return <SettingsView />;

    // Album detail view
    if (activeTab === 'albums' && selectedAlbum) {
      return (
        <AlbumDetailView
          album={selectedAlbum}
          onBack={() => setSelectedAlbum(null)}
          onMediaClick={() => {}}
        />
      );
    }

    switch (activeTab) {
      case 'photos':
        return <PhotosView refreshKey={mediaRefreshKey} />;
      case 'albums':
        return (
          <AlbumsView
            refreshKey={albumRefreshKey}
            onCreateAlbumClick={() => setIsCreateAlbumModalOpen(true)}
            onAlbumClick={(album) => setSelectedAlbum(album)}
          />
        );
      case 'favorites':
        return <FavoritesView refreshKey={mediaRefreshKey} />;
      case 'trash':
        return <TrashView refreshKey={mediaRefreshKey} />;
      case 'setting':
        return <SettingsView />;
      default:
        return <PhotosView refreshKey={mediaRefreshKey} />;
    }
  };

  return (
    <div className="h-screen w-full overflow-hidden bg-[#FAFAFA] font-sans text-gray-900">

      <TopBar
        onUploadClick={() => setIsUploadModalOpen(true)}
        onMenuClick={() => setIsSidebarOpen(true)}
      />

      <Sidebar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        onUploadClick={() => setIsUploadModalOpen(true)}
        onCreateAlbumClick={() => setIsCreateAlbumModalOpen(true)}
      />

      <main className="ml-0 md:ml-[80px] lg:ml-[260px] h-[calc(100vh-72px)] mt-[72px] overflow-y-auto transition-all duration-300">
        <div className="px-4 md:px-8 py-8">
          {renderContent()}
        </div>
      </main>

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
    </div>
  );
};

export default HomePage;
