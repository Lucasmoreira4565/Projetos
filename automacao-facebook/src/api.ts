import type { AppConfig, RunStatus } from '../shared/tasks.ts'

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? `Erro ${res.status}`)
  return data as T
}

export const api = {
  getConfig: () => request<AppConfig>('GET', '/api/config'),
  saveConfig: (cfg: AppConfig) => request<AppConfig>('PUT', '/api/config', cfg),
  getStatus: () => request<RunStatus>('GET', '/api/status'),
  openBrowser: () => request<RunStatus>('POST', '/api/browser/open'),
  closeBrowser: () => request<RunStatus>('POST', '/api/browser/close'),
  start: () => request<RunStatus>('POST', '/api/run/start'),
  stop: () => request<RunStatus>('POST', '/api/run/stop'),
}
