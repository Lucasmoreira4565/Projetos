import type { TaskId } from '../../shared/tasks.ts'
import {
  actionDelay,
  ensureFeed,
  FEED_URL,
  goto,
  humanScroll,
  pause,
  pick,
  processEach,
  randInt,
  report,
  scrollStep,
  shuffle,
  sleep,
  type ActionContext,
} from './utils.ts'

type Action = (ctx: ActionContext, amount: number) => Promise<void>

// Os rótulos cobrem a interface do Facebook em português e inglês.
const LIKE = /^(Curtir|Like)$/
const COMMENT = /^(Comentar|Comment|Leave a comment|Escreva um comentário)$/
const SHARE = /^(Compartilhar|Share)$|publique no seu perfil|post it on your profile/i
const SHARE_NOW = /Compartilhar agora|Share now/i
const REACTIONS = ['Amei', 'Força', 'Haha', 'Uau', 'Triste', 'Grr', 'Love', 'Care', 'Wow', 'Sad', 'Angry']
const CONFIRM_FRIEND = /^(Confirmar|Confirm)$/
const ADD_FRIEND = /^(Adicionar amigo|Adicionar aos amigos|Add friend|Add Friend)$/
const FOLLOW = /^(Seguir|Follow)$/

const scroll: Action = async (ctx, seconds) => {
  await ensureFeed(ctx)
  await humanScroll(ctx, seconds)
  ctx.log.success(`Feed rolado por ${seconds}s`)
}

const like: Action = async (ctx, count) => {
  await ensureFeed(ctx)
  const done = await processEach(ctx, () => ctx.page.getByRole('button', { name: LIKE, exact: true }), count, async (el) => {
    await el.click()
    return true
  })
  report(ctx, 'Posts curtidos', done, count)
}

const react: Action = async (ctx, count) => {
  await ensureFeed(ctx)
  const { page } = ctx
  const done = await processEach(ctx, () => page.getByRole('button', { name: LIKE, exact: true }), count, async (el) => {
    await el.hover()
    await pause(ctx, 1.5, 2.5)
    for (const name of shuffle(REACTIONS)) {
      const btn = page.getByRole('button', { name, exact: true }).filter({ visible: true }).first()
      if (await btn.isVisible().catch(() => false)) {
        await btn.click()
        ctx.log.info(`Reação: ${name}`)
        return true
      }
    }
    await page.mouse.move(10, 10)
    return false
  })
  report(ctx, 'Reações enviadas', done, count)
}

const stories: Action = async (ctx, count) => {
  await ensureFeed(ctx)
  const { page } = ctx
  const story = page.locator('a[href*="/stories/"]').first()
  if (!(await story.isVisible().catch(() => false))) {
    ctx.log.warn('Nenhum story encontrado no feed')
    return
  }
  await story.click()
  await pause(ctx, 2, 3)
  let watched = 0
  for (; watched < count; watched++) {
    await pause(ctx, 3, 8)
    if (!page.url().includes('/stories/')) break
    const next = page.getByRole('button', { name: /Próximo|Next/i }).first()
    if (await next.isVisible().catch(() => false)) await next.click()
    else await page.keyboard.press('ArrowRight')
  }
  await page.keyboard.press('Escape').catch(() => {})
  await goto(ctx, FEED_URL)
  report(ctx, 'Stories assistidos', watched, count)
}

const profiles: Action = async (ctx, count) => {
  const { page } = ctx
  await goto(ctx, 'https://www.facebook.com/friends/list')
  for (let i = 0; i < 3; i++) await scrollStep(ctx)
  const hrefs = await page.locator('a[href*="facebook.com/"]').evaluateAll((links) =>
    links
      .map((a) => (a as HTMLAnchorElement).href)
      .filter((href) => {
        const u = new URL(href)
        if (u.pathname === '/profile.php') return u.searchParams.has('id')
        const parts = u.pathname.split('/').filter(Boolean)
        const reserved = ['friends', 'watch', 'marketplace', 'groups', 'gaming', 'stories', 'reel', 'events', 'pages', 'notifications', 'messages', 'settings', 'help', 'privacy', 'policies', 'photo', 'photos', 'bookmarks', 'me', 'saved', 'memories', 'feeds', 'search', 'reels']
        return parts.length === 1 && !reserved.includes(parts[0]) && !parts[0].includes('.php')
      }),
  )
  const unique = shuffle([...new Set(hrefs)]).slice(0, count)
  if (unique.length === 0) {
    ctx.log.warn('Nenhum perfil de amigo encontrado')
    return
  }
  let visited = 0
  for (const href of unique) {
    await goto(ctx, href)
    await humanScroll(ctx, randInt(6, 15))
    visited++
    ctx.log.info(`Perfil visitado: ${href}`)
    if (visited < unique.length) await actionDelay(ctx)
  }
  report(ctx, 'Perfis visitados', visited, count)
}

const acceptFriends: Action = async (ctx) => {
  await goto(ctx, 'https://www.facebook.com/friends/requests')
  const done = await processEach(
    ctx,
    () => ctx.page.getByRole('button', { name: CONFIRM_FRIEND }),
    Number.POSITIVE_INFINITY,
    async (el) => {
      await el.click()
      return true
    },
    3,
  )
  if (done === 0) ctx.log.info('Nenhuma solicitação de amizade pendente')
  else ctx.log.success(`Solicitações aceitas: ${done}`)
}

const followPages: Action = async (ctx, count) => {
  await goto(ctx, 'https://www.facebook.com/pages/?category=top')
  const done = await processEach(ctx, () => ctx.page.getByRole('button', { name: FOLLOW }), count, async (el) => {
    await el.click()
    return true
  })
  report(ctx, 'Páginas seguidas', done, count)
}

const marketplace: Action = async (ctx, seconds) => {
  const { page } = ctx
  await goto(ctx, 'https://www.facebook.com/marketplace/')
  const end = Date.now() + seconds * 1000
  let opened = 0
  while (Date.now() < end) {
    await humanScroll(ctx, Math.min(randInt(5, 12), Math.max(1, (end - Date.now()) / 1000)))
    if (Date.now() >= end || Math.random() > 0.5) continue
    const items = page.locator('a[href*="/marketplace/item/"]')
    const total = await items.count()
    if (total === 0) continue
    const item = items.nth(randInt(0, Math.min(total, 12) - 1))
    if (!(await item.isVisible().catch(() => false))) continue
    await item.click().catch(() => {})
    opened++
    await sleep(Math.min(randInt(4000, 9000), Math.max(0, end - Date.now())), ctx.signal)
    await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {})
    await pause(ctx, 1, 2)
  }
  ctx.log.success(`Marketplace explorado por ${seconds}s (${opened} item(ns) abertos)`)
}

const comment: Action = async (ctx, count) => {
  if (ctx.config.comments.length === 0) {
    ctx.log.warn('Nenhum comentário cadastrado; pulando tarefa')
    return
  }
  await ensureFeed(ctx)
  const { page } = ctx
  const done = await processEach(ctx, () => page.getByRole('button', { name: COMMENT }), count, async (el) => {
    await el.click()
    await pause(ctx, 1.5, 3)
    const box = page.locator('[contenteditable="true"][role="textbox"]:focus')
    if (!(await box.count())) {
      await page.keyboard.press('Escape').catch(() => {})
      return false
    }
    const text = pick(ctx.config.comments)
    await page.keyboard.type(text, { delay: randInt(60, 140) })
    await pause(ctx, 0.5, 1.5)
    await page.keyboard.press('Enter')
    ctx.log.info(`Comentário: "${text}"`)
    await pause(ctx, 1.5, 2.5)
    // Comentar pode abrir o post em um diálogo; fecha para voltar ao feed.
    if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape').catch(() => {})
    return true
  })
  report(ctx, 'Comentários enviados', done, count)
}

const addFriends: Action = async (ctx, count) => {
  await goto(ctx, 'https://www.facebook.com/friends/suggestions')
  const done = await processEach(ctx, () => ctx.page.getByRole('button', { name: ADD_FRIEND }), count, async (el) => {
    await el.click()
    return true
  })
  report(ctx, 'Solicitações enviadas', done, count)
}

const share: Action = async (ctx, count) => {
  await ensureFeed(ctx)
  const { page } = ctx
  const done = await processEach(ctx, () => page.getByRole('button', { name: SHARE }), count, async (el) => {
    await el.click()
    await pause(ctx, 1.5, 3)
    const shareNow = page.getByRole('button', { name: SHARE_NOW }).or(page.getByRole('menuitem', { name: SHARE_NOW })).first()
    if (!(await shareNow.isVisible().catch(() => false))) {
      await page.keyboard.press('Escape').catch(() => {})
      return false
    }
    await shareNow.click()
    await pause(ctx, 2, 3)
    return true
  })
  report(ctx, 'Publicações compartilhadas', done, count)
}

export const ACTIONS: Record<TaskId, Action> = {
  scroll,
  like,
  react,
  stories,
  profiles,
  acceptFriends,
  followPages,
  marketplace,
  comment,
  addFriends,
  share,
}
