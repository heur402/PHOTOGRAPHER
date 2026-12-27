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

// Generate a thumbnail base64 from a video File object (first frame)
const generateVideoThumbnail = (file) =>
  new Promise((resolve) => {
    const url    = URL.createObjectURL(file);
    const video  = document.createElement('video');
    const canvas = document.createElement('canvas');
    video.muted   = true;
    video.preload = 'auto';
    video.src     = url;

    const capture = () => {
      canvas.width  = 320;
      canvas.height = video.videoHeight
        ? Math.round(320 * (video.videoHeight / video.videoWidth))
        : 180;
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };

    video.onseeked    = capture;
    video.onloadedmetadata = () => { video.currentTime = 0.001; };
    video.onerror     = () => { URL.revokeObjectURL(url); resolve(''); };
  });

// Upload multiple files with per-file onProgress(id, percent) callback
export const uploadFiles = async (files, onProgress, description = '') => {
  // Pre-generate thumbnails for all video files
  const thumbnails = {};
  await Promise.all(
    files.map(async ({ file }) => {
      if (file.type.startsWith('video/')) {
        thumbnails[file.name] = await generateVideoThumbnail(file);
      }
    })
  );

  return Promise.all(
    files.map(({ id, file }) =>
      new Promise((resolve, reject) => {
        const form = new FormData();
        form.append('files', file);
        if (description) form.append('description', description);
        // Only attach thumbnails map once (backend reads it per file by name)
        if (Object.keys(thumbnails).length)
          form.append('thumbnails', JSON.stringify(thumbnails));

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
            try { reject(new Error(JSON.parse(xhr.responseText).message)); }
            catch { reject(new Error('Upload failed')); }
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

export const updateDescription = (id, description) =>
  fetch(`${BASE}/${id}/description`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ description }),
  }).then(handle);
