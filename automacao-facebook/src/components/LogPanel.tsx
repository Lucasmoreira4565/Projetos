import { useEffect, useRef } from 'react'
import type { LogEntry } from '../../shared/tasks.ts'

const LEVEL_CLASS: Record<LogEntry['level'], string> = {
  info: 'text-stone-300',
  success: 'text-emerald-400',
  warn: 'text-amber-400',
  error: 'text-red-400',
}

export function LogPanel({ logs, onClear }: { logs: LogEntry[]; onClear: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight })
  }, [logs])

  return (
    <section className="flex flex-col rounded-xl border border-stone-700/70 bg-[#1f1c1b]">
      <div className="flex items-center justify-between border-b border-stone-700/70 px-4 py-3">
        <h2 className="text-sm font-semibold text-stone-200">Registro de atividades</h2>
        <button type="button" onClick={onClear} className="text-xs text-stone-400 hover:text-stone-200">
          Limpar
        </button>
      </div>
      <div ref={ref} className="h-64 overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed">
        {logs.length === 0 ? (
          <p className="text-stone-500">Nenhuma atividade ainda.</p>
        ) : (
          logs.map((l) => (
            <div key={l.id} className={LEVEL_CLASS[l.level]}>
              <span className="text-stone-500">{new Date(l.time).toLocaleTimeString('pt-BR')}</span> {l.message}
            </div>
          ))
        )}
      </div>
    </section>
  )
}
