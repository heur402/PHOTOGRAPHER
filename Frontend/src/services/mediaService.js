import { getUser, logout } from './authService';

const BASE = 'http://localhost:5000/api/media';

const token = () => getUser()?.token;

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token()}`,
});

const handle = async (res) => {
  if (res.status === 401) { logout(); window.location.href = '/login'; }
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
};

// Upload multiple files with per-file onProgress(id, percent) callback
export const uploadFiles = (files, onProgress) => {
  return Promise.all(
    files.map(({ id, file }) =>
      new Promise((resolve, reject) => {
        const form = new FormData();
        form.append('files', file);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${BASE}/upload`);
        xhr.setRequestHeader('Authorization', `Bearer ${token()}`);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable)
            onProgress(id, Math.round((e.loaded / e.total) * 100));
        };

        xhr.onload = () => {
          if (xhr.status === 201) {
            resolve(JSON.parse(xhr.responseText));
          } else {
            try {
              reject(new Error(JSON.parse(xhr.responseText).message));
            } catch {
              reject(new Error('Upload failed'));
            }
          }
        };
        xhr.onerror = () => reject(new Error('Network error'));
        xhr.send(form);
      })
    )
  );
};

export const fetchMedia     = () => fetch(`${BASE}`,           { headers: authHeaders() }).then(handle);
export const fetchFavorites = () => fetch(`${BASE}/favorites`, { headers: authHeaders() }).then(handle);
export const fetchTrash     = () => fetch(`${BASE}/trash`,     { headers: authHeaders() }).then(handle);
export const fetchMediaById = (id) => fetch(`${BASE}/${id}`,   { headers: authHeaders() }).then(handle);

// Returns a URL that streams the video with auth — used as <video src=>
export const getVideoStreamUrl = (id) => {
  const user = JSON.parse(localStorage.getItem('photographer_user') || '{}');
  return `${BASE}/${id}/stream?token=${encodeURIComponent(user?.token || '')}`;
};

export const toggleFavorite = (id) =>
  fetch(`${BASE}/${id}/favorite`, { method: 'PUT', headers: authHeaders() }).then(handle);

export const moveToTrash = (id) =>
  fetch(`${BASE}/${id}/trash`, { method: 'PUT', headers: authHeaders() }).then(handle);

export const restoreMedia = (id) =>
  fetch(`${BASE}/${id}/restore`, { method: 'PUT', headers: authHeaders() }).then(handle);

export const deleteMedia = (id) =>
  fetch(`${BASE}/${id}`, { method: 'DELETE', headers: authHeaders() }).then(handle);

export const clearTrash = () =>
  fetch(`${BASE}/trash/clear`, { method: 'DELETE', headers: authHeaders() }).then(handle);
