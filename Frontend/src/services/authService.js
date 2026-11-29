const API_URL = 'http://localhost:5000/api/auth';

const saveUser = (data) => localStorage.setItem('photographer_user', JSON.stringify(data));
const getUser  = ()       => JSON.parse(localStorage.getItem('photographer_user'));
const removeUser = ()     => localStorage.removeItem('photographer_user');

const register = async ({ name, email, password }) => {
  const res = await fetch(`${API_URL}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Registration failed');
  saveUser(data);
  return data;
};

const login = async ({ email, password }) => {
  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Login failed');
  saveUser(data);
  return data;
};

const logout = () => removeUser();

export { register, login, logout, getUser };
