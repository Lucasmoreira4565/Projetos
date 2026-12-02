import express from 'express'
import { existsSync } from 'node:fs'
import path from 'node:path'
import type { RunStatus } from '../shared/tasks.ts'
import { closeBrowser, isBrowserOpen, openBrowser } from './browser.ts'
import { loadConfig, normalizeConfig, saveConfig } from './config.ts'
import { logger } from './logger.ts'
import { getCurrentTask, isRunning, startRun, stopRun } from './runner.ts'

const PORT = Number(process.env.PORT ?? 3001)
const app = express()
app.use(express.json())

let config = loadConfig()

const status = (): RunStatus => ({
  browserOpen: isBrowserOpen(),
  running: isRunning(),
  currentTask: getCurrentTask(),
})

app.get('/api/config', (_req, res) => {
  res.json(config)
})

app.put('/api/config', (req, res) => {
  config = normalizeConfig(req.body)
  saveConfig(config)
  res.json(config)
})

app.get('/api/status', (_req, res) => {
  res.json(status())
})

app.post('/api/browser/open', async (_req, res) => {
  try {
    await openBrowser()
    res.json(status())
  } catch (err) {
    logger.error(`Não foi possível abrir o navegador: ${(err as Error).message}`)
    res.status(500).json({ error: (err as Error).message })
  }
})

app.post('/api/browser/close', async (_req, res) => {
  stopRun()
  await closeBrowser()
  res.json(status())
})

app.post('/api/run/start', (_req, res) => {
  try {
    startRun(config)
    res.json(status())
  } catch (err) {
    res.status(400).json({ error: (err as Error).message })
  }
})

app.post('/api/run/stop', (_req, res) => {
  stopRun()
  res.json(status())
})

app.get('/api/logs', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' })
  res.flushHeaders()
  for (const entry of logger.history()) res.write(`data: ${JSON.stringify(entry)}\n\n`)
  const onLog = (entry: unknown) => res.write(`data: ${JSON.stringify(entry)}\n\n`)
  logger.on('log', onLog)
  req.on('close', () => logger.off('log', onLog))
})

const distDir = path.resolve(import.meta.dirname, '..', 'dist')
if (existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(distDir, 'index.html')))
}

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`)
})
