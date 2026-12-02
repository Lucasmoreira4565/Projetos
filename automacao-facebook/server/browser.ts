import path from 'node:path'
import { chromium, type BrowserContext, type Page } from 'playwright'
import { DATA_DIR } from './config.ts'
import { logger } from './logger.ts'

const PROFILE_DIR = path.join(DATA_DIR, 'browser-profile')

let context: BrowserContext | null = null

export function isBrowserOpen(): boolean {
  return context !== null
}

export async function openBrowser(): Promise<Page> {
  if (context) return getPage()
  logger.info('Abrindo navegador...')
  context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: false,
    viewport: null,
    locale: 'pt-BR',
    args: ['--start-maximized'],
  })
  context.on('close', () => {
    context = null
    logger.warn('Navegador fechado.')
  })
  const page = await getPage()
  if (!page.url().includes('facebook.com')) {
    await page.goto('https://www.facebook.com/', { waitUntil: 'domcontentloaded' })
  }
  logger.success('Navegador aberto. Faça login no Facebook se necessário (a sessão fica salva).')
  return page
}

export async function getPage(): Promise<Page> {
  if (!context) throw new Error('Navegador não está aberto')
  const pages = context.pages()
  return pages[0] ?? (await context.newPage())
}

export async function closeBrowser(): Promise<void> {
  if (!context) return
  const ctx = context
  context = null
  await ctx.close()
}
