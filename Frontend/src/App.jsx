import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import SharedAlbumPage from './pages/SharedAlbumPage';
import SharedMediaPage from './pages/SharedMediaPage';
import { getUser } from './services/authService';

const ProtectedRoute = ({ children }) => {
  const user = getUser();
  return user?.token ? children : <Navigate to="/login" replace />;
};

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/shared/album/:token" element={<SharedAlbumPage />} />
        <Route path="/shared/media/:token"  element={<SharedMediaPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/setting"
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
