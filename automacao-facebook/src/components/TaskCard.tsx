import type { LucideIcon } from 'lucide-react'
import type { TaskConfig, TaskDefinition } from '../../shared/tasks.ts'

export interface TaskStyle {
  icon: LucideIcon
  iconClass: string
  boxClass: string
}

interface Props {
  task: TaskDefinition
  style: TaskStyle
  value: TaskConfig
  active: boolean
  disabled: boolean
  onChange: (value: TaskConfig) => void
}

export function TaskCard({ task, style, value, active, disabled, onChange }: Props) {
  const Icon = style.icon
  const label = task.kind === 'duration' ? 'Duração:' : 'Quantidade:'
  const setNumber = (key: 'min' | 'max', raw: string) => {
    const n = Math.max(0, Math.floor(Number(raw) || 0))
    onChange({ ...value, [key]: n })
  }

  return (
    <div
      className={[
        'relative rounded-xl border p-4 transition-colors',
        value.enabled
          ? 'border-amber-500/80 bg-gradient-to-br from-[#3a2a1a] to-[#22190f]'
          : 'border-stone-700/70 bg-[#1f1c1b]',
        active ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-[#1a1716]' : '',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${style.boxClass}`}>
          <Icon className={`size-5 ${style.iconClass}`} strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold leading-tight text-stone-100">{task.title}</h3>
          <p className="mt-0.5 text-xs text-stone-400">{task.description}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={value.enabled}
          aria-label={`Ativar ${task.title}`}
          disabled={disabled}
          onClick={() => onChange({ ...value, enabled: !value.enabled })}
          className={`relative mt-1 h-6 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
            value.enabled ? 'bg-amber-500' : 'bg-stone-600'
          }`}
        >
          <span
            className={`absolute top-1 size-4 rounded-full bg-white shadow transition-all ${
              value.enabled ? 'left-7' : 'left-1'
            }`}
          />
        </button>
      </div>

      {task.kind !== 'none' && (
        <div className="mt-4 flex items-center gap-2 text-xs text-stone-400">
          <span>{label}</span>
          <NumberInput value={value.min} disabled={disabled} onChange={(v) => setNumber('min', v)} label={`${task.title} mínimo`} />
          <span className="px-1">a</span>
          <NumberInput value={value.max} disabled={disabled} onChange={(v) => setNumber('max', v)} label={`${task.title} máximo`} />
          {task.kind === 'duration' && <span className="pl-1">seg</span>}
        </div>
      )}
    </div>
  )
}

function NumberInput({ value, onChange, disabled, label }: { value: number; onChange: (v: string) => void; disabled: boolean; label: string }) {
  return (
    <input
      type="number"
      min={0}
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 w-14 rounded-md border border-stone-700 bg-[#141211] px-2 text-sm text-stone-100 outline-none focus:border-amber-500 disabled:opacity-60"
    />
  )
}
