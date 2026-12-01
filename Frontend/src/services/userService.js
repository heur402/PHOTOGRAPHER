import { getUser, logout } from './authService';

const API_URL = 'http://localhost:5000/api/user';

const authHeaders = () => {
  const user = getUser();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${user?.token}`,
  };
};

// Handle 401 globally — token expired
const handleResponse = async (res) => {
  if (res.status === 401) {
    logout();
    window.location.href = '/login';
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
};

export const fetchProfile = async () => {
  const res = await fetch(`${API_URL}/profile`, { headers: authHeaders() });
  return handleResponse(res);
};

export const updateProfile = async ({ name, email }) => {
  const res = await fetch(`${API_URL}/profile`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ name, email }),
  });
  return handleResponse(res);
};

export const changePassword = async ({ currentPassword, newPassword }) => {
  const res = await fetch(`${API_URL}/password`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return handleResponse(res);
};

export const uploadAvatar = async (base64) => {
  const res = await fetch(`${API_URL}/avatar`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ avatar: base64 }),
  });
  return handleResponse(res);
};

export const fetchStorageStats = async () => {
  const res = await fetch(`${API_URL}/storage`, { headers: authHeaders() });
  return handleResponse(res);
};
