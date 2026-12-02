import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { defaultConfig, TASKS, type AppConfig } from '../shared/tasks.ts'

export const DATA_DIR = path.resolve(import.meta.dirname, '..', 'data')
const CONFIG_FILE = path.join(DATA_DIR, 'config.json')

function toInt(value: unknown, fallback: number): number {
  const n = Math.floor(Number(value))
  return Number.isFinite(n) && n >= 0 ? n : fallback
}

export function normalizeConfig(input: Partial<AppConfig> | undefined): AppConfig {
  const base = defaultConfig()
  const cfg: AppConfig = { ...base }
  for (const t of TASKS) {
    const src = input?.tasks?.[t.id]
    const min = toInt(src?.min, base.tasks[t.id].min)
    const max = toInt(src?.max, base.tasks[t.id].max)
    cfg.tasks[t.id] = {
      enabled: src?.enabled ?? base.tasks[t.id].enabled,
      min: Math.min(min, max),
      max: Math.max(min, max),
    }
  }
  if (Array.isArray(input?.comments)) {
    cfg.comments = input.comments.map((c) => String(c).trim()).filter(Boolean)
  }
  const dMin = toInt(input?.delayMin, base.delayMin)
  const dMax = toInt(input?.delayMax, base.delayMax)
  cfg.delayMin = Math.min(dMin, dMax)
  cfg.delayMax = Math.max(dMin, dMax)
  cfg.shuffle = Boolean(input?.shuffle ?? base.shuffle)
  return cfg
}

export function loadConfig(): AppConfig {
  if (!existsSync(CONFIG_FILE)) return defaultConfig()
  try {
    return normalizeConfig(JSON.parse(readFileSync(CONFIG_FILE, 'utf8')))
  } catch {
    return defaultConfig()
  }
}

export function saveConfig(cfg: AppConfig): void {
  mkdirSync(DATA_DIR, { recursive: true })
  writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2))
}
