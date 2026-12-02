import {
  ArrowDown,
  Building2,
  Eye,
  Globe,
  Heart,
  Laugh,
  MessageCircleMore,
  Play,
  Share2,
  ShoppingBag,
  Square,
  User,
  UserPlus,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { TASKS, type AppConfig, type LogEntry, type RunStatus, type TaskConfig, type TaskId } from '../shared/tasks.ts'
import { api } from './api.ts'
import { LogPanel } from './components/LogPanel.tsx'
import { TaskCard, type TaskStyle } from './components/TaskCard.tsx'

const STYLES: Record<TaskId, TaskStyle> = {
  scroll: { icon: ArrowDown, boxClass: 'bg-slate-700/60', iconClass: 'text-sky-400' },
  like: { icon: Heart, boxClass: 'bg-red-900/50', iconClass: 'text-red-400' },
  react: { icon: Laugh, boxClass: 'bg-yellow-900/50', iconClass: 'text-yellow-300' },
  stories: { icon: Eye, boxClass: 'bg-pink-100', iconClass: 'text-pink-500' },
  profiles: { icon: User, boxClass: 'bg-indigo-950', iconClass: 'text-indigo-300' },
  acceptFriends: { icon: UserPlus, boxClass: 'bg-green-950', iconClass: 'text-green-400' },
  followPages: { icon: Building2, boxClass: 'bg-purple-950', iconClass: 'text-purple-300' },
  marketplace: { icon: ShoppingBag, boxClass: 'bg-teal-100', iconClass: 'text-teal-600' },
  comment: { icon: MessageCircleMore, boxClass: 'bg-sky-100', iconClass: 'text-sky-600' },
  addFriends: { icon: UserPlus, boxClass: 'bg-blue-950', iconClass: 'text-blue-300' },
  share: { icon: Share2, boxClass: 'bg-green-100', iconClass: 'text-green-600' },
}

const MAX_LOGS = 500

export default function App() {
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [status, setStatus] = useState<RunStatus>({ browserOpen: false, running: false, currentTask: null })
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    api.getConfig().then(setConfig).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    const refresh = () => api.getStatus().then(setStatus).catch(() => {})
    refresh()
    const id = setInterval(refresh, 1500)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const es = new EventSource('/api/logs')
    es.onmessage = (e) => {
      const entry = JSON.parse(e.data) as LogEntry
      setLogs((prev) => (prev.some((l) => l.id === entry.id) ? prev : [...prev, entry].slice(-MAX_LOGS)))
    }
    return () => es.close()
  }, [])

  const update = useCallback((next: AppConfig) => {
    setConfig(next)
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      api.saveConfig(next).catch((e) => setError(e.message))
    }, 400)
  }, [])

  const run = async (fn: () => Promise<RunStatus>) => {
    setBusy(true)
    setError(null)
    try {
      if (saveTimer.current && config) {
        clearTimeout(saveTimer.current)
        await api.saveConfig(config)
      }
      setStatus(await fn())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (!config) {
    return <div className="p-8 text-stone-400">{error ? `Erro ao carregar: ${error}` : 'Carregando...'}</div>
  }

  const setTask = (id: TaskId, value: TaskConfig) => update({ ...config, tasks: { ...config.tasks, [id]: value } })
  const enabledCount = TASKS.filter((t) => config.tasks[t.id].enabled).length
  const currentTitle = TASKS.find((t) => t.id === status.currentTask)?.title

  return (
    <div className="mx-auto max-w-[1080px] px-5 py-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-100">Automação Facebook</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-stone-400">
            <span
              className={`size-2 rounded-full ${status.running ? 'animate-pulse bg-amber-400' : status.browserOpen ? 'bg-emerald-400' : 'bg-stone-500'}`}
            />
            {status.running
              ? `Executando${currentTitle ? `: ${currentTitle}` : '...'}`
              : status.browserOpen
                ? 'Navegador aberto'
                : 'Navegador fechado'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {status.browserOpen ? (
            <button type="button" disabled={busy} onClick={() => run(api.closeBrowser)} className={btn('secondary')}>
              <X className="size-4" /> Fechar navegador
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={() => run(api.openBrowser)} className={btn('secondary')}>
              <Globe className="size-4" /> Abrir navegador / Login
            </button>
          )}
          {status.running ? (
            <button type="button" disabled={busy} onClick={() => run(api.stop)} className={btn('danger')}>
              <Square className="size-4" /> Parar
            </button>
          ) : (
            <button type="button" disabled={busy || enabledCount === 0} onClick={() => run(api.start)} className={btn('primary')}>
              <Play className="size-4" /> Iniciar ({enabledCount})
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="mb-4 rounded-lg border border-red-800 bg-red-950/50 px-4 py-2 text-sm text-red-300">{error}</div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TASKS.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            style={STYLES[task.id]}
            value={config.tasks[task.id]}
            active={status.currentTask === task.id}
            disabled={status.running}
            onChange={(v) => setTask(task.id, v)}
          />
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-stone-700/70 bg-[#1f1c1b] p-4">
          <h2 className="text-sm font-semibold text-stone-200">Configurações gerais</h2>
          <div className="mt-4 flex items-center gap-2 text-xs text-stone-400">
            <span>Intervalo entre ações:</span>
            <input
              type="number"
              min={0}
              aria-label="Intervalo mínimo"
              value={config.delayMin}
              disabled={status.running}
              onChange={(e) => update({ ...config, delayMin: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
              className={inputClass}
            />
            <span className="px-1">a</span>
            <input
              type="number"
              min={0}
              aria-label="Intervalo máximo"
              value={config.delayMax}
              disabled={status.running}
              onChange={(e) => update({ ...config, delayMax: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
              className={inputClass}
            />
            <span className="pl-1">seg</span>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-stone-300">
            <input
              type="checkbox"
              checked={config.shuffle}
              disabled={status.running}
              onChange={(e) => update({ ...config, shuffle: e.target.checked })}
              className="size-4 accent-amber-500"
            />
            Executar tarefas em ordem aleatória
          </label>

          <h3 className="mt-5 text-sm font-semibold text-stone-200">Comentários</h3>
          <p className="mt-0.5 text-xs text-stone-400">Um por linha. Usados aleatoriamente na tarefa "Comentar".</p>
          <textarea
            value={config.comments.join('\n')}
            disabled={status.running}
            onChange={(e) => update({ ...config, comments: e.target.value.split('\n') })}
            rows={6}
            className="mt-2 w-full resize-y rounded-md border border-stone-700 bg-[#141211] p-2 text-sm text-stone-100 outline-none focus:border-amber-500 disabled:opacity-60"
          />
        </section>

        <LogPanel logs={logs} onClear={() => setLogs([])} />
      </div>
    </div>
  )
}

const inputClass =
  'h-8 w-14 rounded-md border border-stone-700 bg-[#141211] px-2 text-sm text-stone-100 outline-none focus:border-amber-500 disabled:opacity-60'

function btn(variant: 'primary' | 'secondary' | 'danger') {
  const base =
    'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50'
  if (variant === 'primary') return `${base} bg-amber-500 text-stone-950 hover:bg-amber-400`
  if (variant === 'danger') return `${base} bg-red-600 text-white hover:bg-red-500`
  return `${base} border border-stone-700 bg-[#1f1c1b] text-stone-200 hover:bg-stone-800`
}
