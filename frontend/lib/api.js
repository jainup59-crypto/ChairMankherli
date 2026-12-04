'use client';

import { getLang } from './i18n';

const TOKEN_KEY = 'js_admin_token';
const ADMIN_KEY = 'js_admin';

export const auth = {
  getToken: () => (typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null),
  getAdmin: () => {
    if (typeof window === 'undefined') return null;
    try {
      return JSON.parse(localStorage.getItem(ADMIN_KEY) || 'null');
    } catch {
      return null;
    }
  },
  save: (token, admin) => {
    localStorage.setItem(TOKEN_KEY, token);
    if (admin) localStorage.setItem(ADMIN_KEY, JSON.stringify(admin));
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ADMIN_KEY);
  },
};

/**
 * fetch wrapper: JSON / FormData dono, JWT header automatically, 401 par login page.
 */
export async function api(path, { method = 'GET', body, auth: withAuth = true, raw = false } = {}) {
  const headers = { 'X-Lang': getLang() };
  const token = withAuth ? auth.getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload = body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: payload, cache: 'no-store' });
  } catch {
    throw new Error('Internet ya server se connection nahi ho paya');
  }

  if (raw && res.ok) return res;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && withAuth && token) {
    auth.clear();
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin/login')) {
      window.location.href = '/admin/login?expired=1';
    }
  }
  if (!res.ok) {
    const err = new Error(data.message || 'Kuch galat ho gaya');
    err.status = res.status;
    throw err;
  }
  return data;
}

/** Mobile se khinchi badi photo ko chhota karta hai (gaon me kam internet ke liye) */
export async function compressImage(file, maxSize = 1600, quality = 0.8) {
  if (!file || !file.type.startsWith('image/')) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1024 * 1024) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality));
    if (!blob) return file;
    return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}
