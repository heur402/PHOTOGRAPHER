import { getUser, logout } from './authService';

const BASE = 'http://localhost:5000/api/albums';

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

export const fetchAlbums      = ()           => fetch(BASE,                    { headers: authHeaders() }).then(handle);
export const fetchAlbumById   = (id)         => fetch(`${BASE}/${id}`,         { headers: authHeaders() }).then(handle);
export const createAlbum      = (body)       => fetch(BASE,                    { method: 'POST',   headers: authHeaders(), body: JSON.stringify(body) }).then(handle);
export const updateAlbum      = (id, body)   => fetch(`${BASE}/${id}`,         { method: 'PUT',    headers: authHeaders(), body: JSON.stringify(body) }).then(handle);
export const addMediaToAlbum  = (id, mediaIds) => fetch(`${BASE}/${id}/add`,   { method: 'PUT',    headers: authHeaders(), body: JSON.stringify({ mediaIds }) }).then(handle);
export const removeFromAlbum  = (id, mediaId)  => fetch(`${BASE}/${id}/remove`,{ method: 'PUT',    headers: authHeaders(), body: JSON.stringify({ mediaId }) }).then(handle);
export const deleteAlbum      = (id)         => fetch(`${BASE}/${id}`,         { method: 'DELETE', headers: authHeaders() }).then(handle);
