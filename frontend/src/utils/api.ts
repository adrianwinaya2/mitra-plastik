const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

export async function apiFetch(path: string, options?: RequestInit): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
}

export async function isOnline(): Promise<boolean> {
  if (!navigator.onLine) return false;
  try {
    const res = await fetch(`${API_BASE}/products/?page_size=1`, { method: 'HEAD' });
    return res.ok;
  } catch {
    return false;
  }
}
