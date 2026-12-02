import { EventEmitter } from 'node:events'
import type { LogEntry, LogLevel } from '../shared/tasks.ts'

const MAX_LOGS = 500

class Logger extends EventEmitter {
  private entries: LogEntry[] = []
  private nextId = 1

  log(level: LogLevel, message: string): void {
    const entry: LogEntry = { id: this.nextId++, time: new Date().toISOString(), level, message }
    this.entries.push(entry)
    if (this.entries.length > MAX_LOGS) this.entries.shift()
    console.log(`[${level}] ${message}`)
    this.emit('log', entry)
  }

  info = (m: string) => this.log('info', m)
  success = (m: string) => this.log('success', m)
  warn = (m: string) => this.log('warn', m)
  error = (m: string) => this.log('error', m)

  history(): LogEntry[] {
    return [...this.entries]
  }
}

export const logger = new Logger()
