import { getUser, logout } from './authService';

const BASE = 'http://localhost:5000/api/share';

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${getUser()?.token}`,
});

const handle = async (res) => {
  if (res.status === 401) { logout(); window.location.href = '/login'; }
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
};

export const createShareLink = (type, id, expiresIn = null) =>
  fetch(BASE, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ type, id, expiresIn }) }).then(handle);

export const revokeShareLink = (type, id) =>
  fetch(BASE, { method: 'DELETE', headers: authHeaders(), body: JSON.stringify({ type, id }) }).then(handle);

export const fetchSharedAlbum = (token) =>
  fetch(`${BASE}/album/${token}`).then(handle);

export const fetchSharedMedia = (token) =>
  fetch(`${BASE}/media/${token}`).then(handle);

export const getSharedVideoStreamUrl = (token) =>
  `${BASE}/media/${token}/stream`;

// For videos inside a shared album — auth via album token + media _id
export const getAlbumVideoStreamUrl = (albumToken, mediaId) =>
  `${BASE}/album/${albumToken}/stream/${mediaId}`;
