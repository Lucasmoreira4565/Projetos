export type TaskId =
  | 'scroll'
  | 'like'
  | 'react'
  | 'stories'
  | 'profiles'
  | 'acceptFriends'
  | 'followPages'
  | 'marketplace'
  | 'comment'
  | 'addFriends'
  | 'share'

export type TaskKind = 'duration' | 'quantity' | 'none'

export interface TaskDefinition {
  id: TaskId
  title: string
  description: string
  kind: TaskKind
  defaultMin: number
  defaultMax: number
}

export const TASKS: TaskDefinition[] = [
  { id: 'scroll', title: 'Scroll no Feed', description: 'Rolar o feed simulando leitura', kind: 'duration', defaultMin: 60, defaultMax: 120 },
  { id: 'like', title: 'Curtir Posts', description: 'Curtir posts no feed', kind: 'quantity', defaultMin: 3, defaultMax: 4 },
  { id: 'react', title: 'Reagir a Posts', description: 'Usar reações variadas', kind: 'quantity', defaultMin: 2, defaultMax: 5 },
  { id: 'stories', title: 'Assistir Stories', description: 'Visualizar stories de amigos', kind: 'quantity', defaultMin: 3, defaultMax: 8 },
  { id: 'profiles', title: 'Visitar Perfis', description: 'Acessar perfis de amigos', kind: 'quantity', defaultMin: 2, defaultMax: 5 },
  { id: 'acceptFriends', title: 'Aceitar Amizades', description: 'Aceita todas as solicitações pendentes', kind: 'none', defaultMin: 0, defaultMax: 0 },
  { id: 'followPages', title: 'Seguir Páginas', description: 'Seguir páginas sugeridas', kind: 'quantity', defaultMin: 1, defaultMax: 3 },
  { id: 'marketplace', title: 'Marketplace', description: 'Explorar itens à venda', kind: 'duration', defaultMin: 30, defaultMax: 60 },
  { id: 'comment', title: 'Comentar', description: 'Deixar comentários em posts', kind: 'quantity', defaultMin: 1, defaultMax: 3 },
  { id: 'addFriends', title: 'Adicionar Amigos', description: 'Enviar solicitações de amizade', kind: 'quantity', defaultMin: 1, defaultMax: 3 },
  { id: 'share', title: 'Compartilhar', description: 'Compartilhar publicações no feed', kind: 'quantity', defaultMin: 1, defaultMax: 2 },
]

export interface TaskConfig {
  enabled: boolean
  min: number
  max: number
}

export interface AppConfig {
  tasks: Record<TaskId, TaskConfig>
  comments: string[]
  /** Pausa entre ações individuais, em segundos */
  delayMin: number
  delayMax: number
  shuffle: boolean
}

export function defaultConfig(): AppConfig {
  const tasks = {} as Record<TaskId, TaskConfig>
  for (const t of TASKS) {
    tasks[t.id] = { enabled: t.id === 'scroll' || t.id === 'like', min: t.defaultMin, max: t.defaultMax }
  }
  return {
    tasks,
    comments: ['Muito bom!', 'Que legal 👏', 'Adorei!', 'Show demais', 'Parabéns!'],
    delayMin: 2,
    delayMax: 6,
    shuffle: false,
  }
}

export type LogLevel = 'info' | 'success' | 'warn' | 'error'

export interface LogEntry {
  id: number
  time: string
  level: LogLevel
  message: string
}

export interface RunStatus {
  browserOpen: boolean
  running: boolean
  currentTask: TaskId | null
}
