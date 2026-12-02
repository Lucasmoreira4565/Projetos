import { TASKS, type AppConfig, type TaskId } from '../shared/tasks.ts'
import { ACTIONS } from './actions/index.ts'
import { randInt, shuffle, type ActionContext } from './actions/utils.ts'
import { getPage, openBrowser } from './browser.ts'
import { logger } from './logger.ts'

let controller: AbortController | null = null
let currentTask: TaskId | null = null

export function isRunning(): boolean {
  return controller !== null
}

export function getCurrentTask(): TaskId | null {
  return currentTask
}

export function stopRun(): void {
  if (!controller) return
  logger.warn('Parando execução...')
  controller.abort()
}

export function startRun(config: AppConfig): void {
  if (controller) throw new Error('Já existe uma execução em andamento')
  const enabled = TASKS.filter((t) => config.tasks[t.id].enabled)
  if (enabled.length === 0) throw new Error('Nenhuma tarefa ativada')

  controller = new AbortController()
  const signal = controller.signal
  const queue = config.shuffle ? shuffle(enabled) : enabled

  void (async () => {
    try {
      await openBrowser()
      const page = await getPage()
      logger.info(`Iniciando ${queue.length} tarefa(s): ${queue.map((t) => t.title).join(', ')}`)
      for (const task of queue) {
        if (signal.aborted) break
        const { min, max } = config.tasks[task.id]
        const amount = task.kind === 'none' ? 0 : randInt(min, max)
        currentTask = task.id
        logger.info(`▶ ${task.title}${task.kind === 'duration' ? ` (${amount}s)` : task.kind === 'quantity' ? ` (${amount}x)` : ''}`)
        const ctx: ActionContext = { page, signal, config, log: logger }
        try {
          await ACTIONS[task.id](ctx, amount)
        } catch (err) {
          if (signal.aborted) break
          logger.error(`Erro em "${task.title}": ${(err as Error).message}`)
        }
      }
      logger.success(signal.aborted ? 'Execução interrompida.' : 'Todas as tarefas foram concluídas.')
    } catch (err) {
      logger.error(`Falha na execução: ${(err as Error).message}`)
    } finally {
      controller = null
      currentTask = null
    }
  })()
}
