const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

async function parseError(res) {
  const text = await res.text()
  try {
    const json = JSON.parse(text)
    return json.error || json.message || text
  } catch {
    return text || `Request failed (${res.status})`
  }
}

async function post(path, body) {
  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
  } catch {
    throw new Error('Unable to reach server. Make sure the backend is running.')
  }
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

async function get(path) {
  let res
  try {
    res = await fetch(`${BASE}${path}`)
  } catch {
    throw new Error('Unable to reach server. Make sure the backend is running.')
  }
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export const api = {
  health: () => get('/health'),
  decorationConcepts: (theme) => get(`/decoration-concepts?theme=${encodeURIComponent(theme)}`),
  decorationImage: (payload) => post('/decoration-image', payload),
  decorationPlan: (payload) => post('/decoration-plan', payload),
  events: () => get('/events'),
  assets: () => get('/assets'),
  classify: (length, width) => post('/classify', { length, width }),
  zones: (length, width) => post('/zones', { length, width }),
  seating: (length, width) => post('/seating', { length, width }),
  decoration: (theme, length, width, guests, blocks = []) =>
    post('/decoration', { theme, length, width, guests, blocks }),
  budget: (total_budget, split) => post('/budget', { total_budget, split }),
  report: (payload) => post('/report', payload),
  saveEvent: (payload) => post('/save-event', payload),
  autoLayout: (length, width, guests, seating, assets, obstacles = []) =>
    post('/auto-layout', { length, width, guests, seating, assets, obstacles }),
  ecosystemSync: (payload) => post('/ecosystem-sync', payload),
  decorationStyles: (length, width, theme, guests, offset = 0, limit = 5) =>
    post('/decoration-styles', { length, width, theme, guests, offset, limit }),
  uploadPlan: async (file, scale = 10, signal) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('scale', String(scale))
    const res = await fetch(`${BASE}/upload-plan`, {
      method: 'POST',
      body: formData,
      signal,
    })
    if (!res.ok) throw new Error(`Server error (${res.status})`)
    return res.json()
  },
  signup: (email, name, password) => post('/signup', { email, name, password }),
  login: (email, password) => post('/login', { email, password }),
  savedEvents: (userId) => get(`/saved-events?user_id=${userId}`),
  deleteSaved: async (id) => {
    const res = await fetch(`${BASE}/saved-events/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  },
}
