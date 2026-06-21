export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5194';

function getToken() {
  return localStorage.getItem('token');
}

async function fetchApi(path: string, options: RequestInit = {}) {
  const url = `${API_BASE}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  getTexts: (params?: { page?: number; limit?: number }) => {
    const qs = params?.page ? `?page=${params.page}&limit=${params.limit || 20}` : '?all=true';
    return fetchApi(`/api/texts${qs}`).then(r => r.texts || r);
  },
  getText: (id: number) => fetchApi(`/api/texts/${id}`),
  getTextAnalysis: (id: number) => fetchApi(`/api/texts/${id}/analysis`),
  createText: (data: { title: string; source?: string; content: string }) =>
    fetchApi('/api/texts', { method: 'POST', body: JSON.stringify(data) }),
  deleteText: (id: number) =>
    fetchApi(`/api/texts/${id}`, { method: 'DELETE' }),
  updateText: (id: number, data: { title?: string; source?: string }) =>
    fetchApi(`/api/texts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  getPersons: () => fetchApi('/api/persons'),
  getPerson: (id: string) => fetchApi(`/api/persons/${id}`),

  getRelations: (params?: { textId?: number; type?: string }) => {
    const qs = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : '';
    return fetchApi(`/api/relations${qs}`);
  },

  getEvents: (params?: { textId?: number; category?: string }) => {
    const qs = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : '';
    return fetchApi(`/api/events${qs}`);
  },

  analyzeRules: (text: string) =>
    fetchApi('/api/analyze/rules', { method: 'POST', body: JSON.stringify({ text }) }),
  analyzeLLM: (text: string, textId?: number, model?: string) =>
    fetchApi('/api/analyze', { method: 'POST', body: JSON.stringify({ text, textId, model }) }),
  analyzeLLMStream: (text: string, textId?: number, model?: string, mode?: string) => {
    const url = `${API_BASE}/api/analyze/stream`;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text, textId, model, mode }),
    });
  },

  login: (username: string, password: string) =>
    fetchApi('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  register: (username: string, email: string, password: string) =>
    fetchApi('/api/auth/register', { method: 'POST', body: JSON.stringify({ username, email, password }) }),

  translate: (text: string, apiKey?: string, endpoint?: string, model?: string) =>
    fetchApi('/api/translate', {
      method: 'POST',
      body: JSON.stringify({ text, apiKey, endpoint, model }),
    }),

  annotate: (text: string) =>
    fetchApi('/api/translate/annotate', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  getAnnotations: (textId: number) => fetchApi(`/api/annotations?textId=${textId}`),
  createAnnotation: (data: { content: string; textRange?: object; textId: number; userId: number }) =>
    fetchApi('/api/annotations', { method: 'POST', body: JSON.stringify(data) }),

  getCachedTranslation: (textId: number) => fetchApi(`/api/texts/${textId}/translation`).catch(() => null),
  saveTranslation: (textId: number, content: string) =>
    fetchApi(`/api/texts/${textId}/translation`, { method: 'PUT', body: JSON.stringify({ content }) }),

  analyzeAll: () => fetchApi('/api/analyze/batch', { method: 'POST' }),

  translateAll: () => fetchApi('/api/translate/batch', { method: 'POST' }),

  getGuide: (text: string, title?: string) =>
    fetchApi('/api/analyze/guide', { method: 'POST', body: JSON.stringify({ text, title }) }),

  search: (q: string, scope = 'all') =>
    fetchApi(`/api/search?q=${encodeURIComponent(q)}&scope=${scope}`),

  // 论坛
  getForumCategories: () => fetchApi('/api/forum/categories'),
  getForumPosts: (categoryId?: number, page = 1) =>
    fetchApi(`/api/forum/posts?${categoryId ? `category=${categoryId}&` : ''}page=${page}`),
  getForumPost: (id: number) => fetchApi(`/api/forum/posts/${id}`),
  createForumPost: (data: { title: string; content: string; author: string; categoryId: number }) =>
    fetchApi('/api/forum/posts', { method: 'POST', body: JSON.stringify(data) }),
  createForumReply: (postId: number, content: string, author: string) =>
    fetchApi(`/api/forum/posts/${postId}/replies`, { method: 'POST', body: JSON.stringify({ content, author }) }),
  likeForumPost: (id: number) => fetchApi(`/api/forum/posts/${id}/like`, { method: 'POST' }),
  unlikeForumPost: (id: number) => fetchApi(`/api/forum/posts/${id}/like`, { method: 'DELETE' }),
  deleteForumPost: (id: number) => fetchApi(`/api/forum/posts/${id}`, { method: 'DELETE' }),
  deleteForumReply: (id: number) => fetchApi(`/api/forum/replies/${id}`, { method: 'DELETE' }),

  // 每日一句
  getDailyQuote: () => fetchApi('/api/daily'),
};
