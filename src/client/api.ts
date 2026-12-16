import type { Result } from './types.ts';

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '';

export type Post = {
  id: number;
  parentId: number | null;
  name: string;
  body: string;
  result: Result | null;
  likes: number;
  liked: boolean;
  mine: boolean;
  createdAt: number;
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, { ...init, headers: { 'content-type': 'application/json' } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  thread: (gameId: string, key: string, viewer: string) =>
    call<{ posts: Post[] }>(`/api/threads/${gameId}/${key}?viewer=${encodeURIComponent(viewer)}`),
  post: (gameId: string, key: string, body: { guestId: string; name: string; body: string; result?: Result | null; parentId?: number | null }) =>
    call<{ id: number }>(`/api/threads/${gameId}/${key}/posts`, { method: 'POST', body: JSON.stringify(body) }),
  like: (id: number, guestId: string) => call<{ liked: boolean }>(`/api/posts/${id}/like`, { method: 'POST', body: JSON.stringify({ guestId }) }),
  report: (id: number, guestId: string) => call(`/api/posts/${id}/report`, { method: 'POST', body: JSON.stringify({ guestId }) }),
  submit: (body: { guestId: string; name: string; url: string; note: string }) =>
    call<{ ok: true; duplicate: boolean }>('/api/submissions', { method: 'POST', body: JSON.stringify(body) }),
  counts: (keys: string[]) => call<Record<string, number>>(`/api/counts?keys=${encodeURIComponent(keys.join(','))}`),
};
