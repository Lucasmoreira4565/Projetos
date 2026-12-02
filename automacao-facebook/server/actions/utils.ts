import type { Locator, Page } from 'playwright'
import type { AppConfig } from '../../shared/tasks.ts'
import type { logger } from '../logger.ts'

export interface ActionContext {
  page: Page
  signal: AbortSignal
  config: AppConfig
  log: typeof logger
}

export const FEED_URL = 'https://www.facebook.com/'
const DONE_ATTR = 'data-fbauto-done'

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new Error('Interrompido'))
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(new Error('Interrompido'))
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

export function pause(ctx: ActionContext, minSec: number, maxSec: number): Promise<void> {
  return sleep(randInt(minSec * 1000, maxSec * 1000), ctx.signal)
}

/** Pausa configurada pelo usuário entre ações individuais. */
export function actionDelay(ctx: ActionContext): Promise<void> {
  return pause(ctx, ctx.config.delayMin, ctx.config.delayMax)
}

export async function goto(ctx: ActionContext, url: string): Promise<void> {
  await ctx.page.goto(url, { waitUntil: 'domcontentloaded' })
  await pause(ctx, 2, 4)
}

export async function ensureFeed(ctx: ActionContext): Promise<void> {
  const url = new URL(ctx.page.url() || 'about:blank', FEED_URL)
  if (url.hostname.endsWith('facebook.com') && url.pathname === '/') return
  await goto(ctx, FEED_URL)
}

export async function scrollStep(ctx: ActionContext): Promise<void> {
  const { page } = ctx
  const total = randInt(250, 750)
  const steps = randInt(3, 7)
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, total / steps)
    await sleep(randInt(30, 90), ctx.signal)
  }
}

/** Rola a página por `seconds` segundos com pausas aleatórias (simula leitura). */
export async function humanScroll(ctx: ActionContext, seconds: number): Promise<void> {
  const end = Date.now() + seconds * 1000
  while (Date.now() < end) {
    await scrollStep(ctx)
    if (Math.random() < 0.12) await ctx.page.mouse.wheel(0, -randInt(100, 300))
    await sleep(Math.min(randInt(1200, 4500), Math.max(0, end - Date.now())), ctx.signal)
  }
}

let claimSeq = 0

/**
 * Encontra o primeiro elemento visível do locator ainda não processado,
 * marca-o como processado e retorna um locator estável para ele.
 */
export async function claimNext(locator: Locator): Promise<Locator | null> {
  const page = locator.page()
  const pending = locator.and(page.locator(`:not([${DONE_ATTR}])`))
  const count = Math.min(await pending.count(), 30)
  for (let i = 0; i < count; i++) {
    const el = pending.nth(i)
    if (!(await el.isVisible().catch(() => false))) continue
    const id = String(++claimSeq)
    const claimed = await el
      .evaluate((node, [attr, value]) => (node.setAttribute(attr, value), true), [DONE_ATTR, id] as const)
      .catch(() => false)
    if (claimed) return page.locator(`[${DONE_ATTR}="${id}"]`)
  }
  return null
}

/**
 * Processa até `count` elementos que casam com `locator`, rolando a página
 * quando não houver mais elementos visíveis. Retorna quantos foram processados.
 */
export async function processEach(
  ctx: ActionContext,
  locator: () => Locator,
  count: number,
  handle: (el: Locator) => Promise<boolean>,
  maxScrollsWithoutResult = 8,
): Promise<number> {
  let done = 0
  let misses = 0
  while (done < count && misses < maxScrollsWithoutResult) {
    const el = await claimNext(locator())
    if (!el) {
      misses++
      await scrollStep(ctx)
      await pause(ctx, 1, 2)
      continue
    }
    misses = 0
    await el.scrollIntoViewIfNeeded().catch(() => {})
    await pause(ctx, 0.5, 1.5)
    if (await handle(el).catch((err) => {
      if (ctx.signal.aborted) throw err
      ctx.log.warn(`Ação falhou: ${(err as Error).message}`)
      return false
    })) {
      done++
      if (done < count) await actionDelay(ctx)
    }
  }
  return done
}

export function report(ctx: ActionContext, label: string, done: number, target: number): void {
  if (done >= target) ctx.log.success(`${label}: ${done}/${target}`)
  else ctx.log.warn(`${label}: ${done}/${target} (não foram encontrados mais elementos)`)
}
