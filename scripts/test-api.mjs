/**
 * 接口自测：起一个真实的 Vite dev server（带 /api 中间件 + 内存 KV），
 * 用 fetch 走完「设昵称 → 存档 → 上榜 → 反作弊」的主流程。
 * 用法：npm run test:api
 */
import { createServer } from 'vite'

process.env.MEOW_KV_FILE = 'memory'

const server = await createServer({ logLevel: 'error', server: { port: 5199, strictPort: false } })
await server.listen()
const base = server.resolvedUrls.local[0].replace(/\/$/, '')
const origin = new URL(base).origin

let passed = 0
const failures = []
const check = (name, cond, extra = '') => {
  if (cond) passed++
  else failures.push(`${name} ${extra}`)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const call = async (path, { method = 'GET', body, headers = {} } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { Origin: origin, ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, data: await res.json().catch(() => null) }
}
const save = (code, progress, headers) => call('/api/save', { method: 'POST', body: { code, progress }, headers })
const nick = (code, n) => call('/api/nick', { method: 'POST', body: { code, nick: n } })

/** 构造进度：cleared 个关卡通关，星级 stars，每关用时 time 秒 */
const prog = (cleared, { stars = 3, time = 60, unlocked } = {}) => ({
  stars: Array.from({ length: 100 }, (_, i) => (i < cleared ? stars : 0)),
  times: Array.from({ length: 100 }, (_, i) => (i < cleared ? time : 0)),
  unlocked: unlocked ?? Math.min(cleared, 99),
})

// 合法账号标识：11 位大陆手机号
const codes = ['13800000001', '13800000002', '13800000003', '13800000004', '13800000005', '13800000006', '13800000007', '13800000008']

try {
  // ---------- 共享层 ----------
  const shared = await server.ssrLoadModule('/shared/types.ts')
  const { TOTAL } = await server.ssrLoadModule('/src/game/levels.ts')
  check('TOTAL_LEVELS 与 levels.ts 一致', shared.TOTAL_LEVELS === TOTAL, `${shared.TOTAL_LEVELS} vs ${TOTAL}`)
  check('isValidCode 接受合法手机号', shared.isValidCode(codes[0]))
  check('isValidCode 拒绝非法手机号', !shared.isValidCode('12800000001') && !shared.isValidCode('1380000000') && !shared.isValidCode('138000000012') && !shared.isValidCode('Abcd2345') && !shared.isValidCode('138-0000-0001'))
  check('maskPhone 脱敏', shared.maskPhone('13812345678') === '138****5678')
  check('isValidNick 边界', shared.isValidNick('喵') && shared.isValidNick('🐱'.repeat(12)) && !shared.isValidNick('🐱'.repeat(13)) && !shared.isValidNick(' a') && !shared.isValidNick('a\nb') && !shared.isValidNick(''))
  const dirty = shared.normalizeProgress({ stars: [999, -5, 'x', 2], times: [3, 99999999, 100, 100], unlocked: 1e9 })
  check('normalize 钳制星级', dirty.stars[0] === 3 && dirty.stars[1] === 0 && dirty.stars[2] === 0 && dirty.stars[3] === 2)
  check('normalize 丢弃不合理用时', dirty.times[0] === 0 && dirty.times[1] === 0 && dirty.times[2] === 0 && dirty.times[3] === 100)
  check('normalize 钳制 unlocked', dirty.unlocked === 99 && dirty.stars.length === 100)
  const m = shared.mergeProgress(prog(5, { stars: 1, time: 100 }), prog(3, { stars: 3, time: 50 }))
  check('merge 星级取大/用时取小/不倒退', m.stars[0] === 3 && m.times[0] === 50 && m.stars[4] === 1 && m.times[4] === 100)

  // ---------- 同源校验 ----------
  check('缺少 Origin 被拒', (await call('/api/sync?code=' + codes[0], { headers: { Origin: '' } })).status === 403)
  check('跨站 Origin 被拒', (await call('/api/sync?code=' + codes[0], { headers: { Origin: 'https://evil.example' } })).status === 403)
  check('Referer 同源放行', (await call('/api/sync?code=' + codes[0], { headers: { Origin: '', Referer: base + '/x' } })).status === 200)

  // ---------- 拉取 / 参数校验 ----------
  const s0 = await call('/api/sync?code=' + codes[0])
  check('未知手机号返回 200 + null', s0.status === 200 && s0.data.progress === null && s0.data.nick === null)
  check('非法手机号 400', (await call('/api/sync?code=bad')).status === 400)
  check('save 非法手机号 400', (await save('bad', prog(1))).status === 400)
  check('save 非法 progress 400', (await save(codes[0], null)).status === 400)
  check('save 只允许 POST', (await call('/api/save')).status === 405)
  check('非法昵称 400', (await nick(codes[0], ' 空格')).status === 400)

  // ---------- 主流程：未设昵称不上榜 → 设昵称后回填上榜 ----------
  const r1 = await save(codes[0], prog(3, { stars: 3, time: 60 }))
  check('首次 save 成功', r1.status === 200 && r1.data.progress.stars[0] === 3, JSON.stringify(r1))
  check('无昵称时综合榜为空', (await call('/api/leaderboard?type=overall')).data.items.length === 0)

  const r2 = await save(codes[0], prog(4))
  check('5 秒内再次 save → too_fast', r2.status === 429 && r2.data.error === 'too_fast' && r2.data.retryAfterSec > 0, JSON.stringify(r2))

  const n1 = await nick(codes[0], '小橘')
  check('首次设昵称成功', n1.status === 200 && n1.data.nick === '小橘')
  check('相同昵称幂等', (await nick(codes[0], '小橘')).status === 200)
  // 首次设置不占冷却：补救改一次允许，之后进入 7 天冷却
  check('首次设置后可立刻改名一次', (await nick(codes[0], '大橘')).data.nick === '大橘')
  const n2 = await nick(codes[0], '三橘')
  check('再次改名进入 7 天冷却', n2.status === 429 && n2.data.error === 'nick_too_frequent' && n2.data.retryAfterSec > 6 * 86400, JSON.stringify(n2))

  const sy = await call('/api/sync?code=' + codes[0])
  check('sync 返回进度和昵称', sy.data.nick === '大橘' && sy.data.progress.stars[2] === 3)

  const lb = await call(`/api/leaderboard?type=overall&me=${codes[0]}`)
  check('设昵称后回填综合榜', lb.data.items.length === 1 && lb.data.items[0].nick === '大橘' && lb.data.items[0].cleared === 3 && lb.data.items[0].stars === 9, JSON.stringify(lb.data))
  check('isMe 由后端下发', lb.data.items[0].isMe === true && lb.data.me?.rank === 1)
  check('不带 me 时 isMe=false', (await call('/api/leaderboard?type=overall')).data.items[0].isMe === false)
  check('榜单不含 code', !JSON.stringify(lb.data).includes(codes[0]))

  const lv = await call(`/api/leaderboard?type=level&id=1&me=${codes[0]}`)
  check('关卡榜有记录', lv.data.items.length === 1 && lv.data.items[0].time === 60 && lv.data.items[0].stars === 3, JSON.stringify(lv.data))
  check('未通关的关卡榜为空', (await call('/api/leaderboard?type=level&id=50')).data.items.length === 0)
  check('关卡 id 越界 400', (await call('/api/leaderboard?type=level&id=101')).status === 400)
  check('type 非法 400', (await call('/api/leaderboard?type=foo')).status === 400)

  // ---------- 多个玩家排序 ----------
  // 码 B：更多通关；码 C：同通关数更多星；都要有昵称。各自只 save 一次以避开 L1。
  await save(codes[1], prog(10, { stars: 2, time: 45 }))
  await nick(codes[1], '大佬')
  await save(codes[2], prog(3, { stars: 3, time: 30 }))
  await nick(codes[2], '快手')
  const lb2 = await call(`/api/leaderboard?type=overall&me=${codes[2]}`)
  const names = lb2.data.items.map((x) => x.nick)
  check('综合榜：通关多者在前，同通关数比星数', names[0] === '大佬' && names.slice(1).sort().join() === ['快手', '大橘'].sort().join(), names.join())
  const lv2 = await call(`/api/leaderboard?type=level&id=1&me=${codes[2]}`)
  check('关卡榜按用时升序', lv2.data.items.map((x) => x.nick).join() === '快手,大佬,大橘', lv2.data.items.map((x) => x.nick).join())
  check('limit=1 时 me 单独返回', (await call(`/api/leaderboard?type=overall&limit=1&me=${codes[2]}`)).data.me?.nick === '快手')

  // ---------- 反作弊（等 L1 窗口过去后） ----------
  await sleep(5200)
  // codes[0] 现有 3 关；再提交一份「更差」的进度，应与云端合并而不是倒退
  const worse = await save(codes[0], prog(1, { stars: 1, time: 200 }))
  check('旧进度提交不会倒退', worse.status === 200 && worse.data.progress.stars[2] === 3 && worse.data.progress.times[0] === 60, JSON.stringify(worse.data))
  // codes[1] 现有 10 关，一次性冲到 25 关 → 超过增量上限
  const jump = await save(codes[1], prog(25))
  check('通关数暴涨被拒', jump.status === 400 && jump.data.error === 'unlock_delta_too_large', JSON.stringify(jump))
  // 增量在上限内可以通过，且过快的用时被丢弃、不上榜
  await sleep(0)
  const ok = await save(codes[2], { ...prog(6), times: Array.from({ length: 100 }, (_, i) => (i < 6 ? 3 : 0)) })
  check('增量在范围内通过', ok.status === 200 && ok.data.progress.stars[5] === 3, JSON.stringify(ok))
  check('过快的用时不记录', ok.data.progress.times[5] === 0 && ok.data.progress.times[0] === 30, JSON.stringify(ok.data.progress.times.slice(0, 7)))

  // 多端并发：同一手机号，30 秒内 IP 与 UA 同时变化
  const ccode = codes[3]
  await save(ccode, prog(1), { 'User-Agent': 'ua-one', 'X-Forwarded-For': '1.1.1.1' })
  await sleep(5200)
  const conc = await save(ccode, prog(2), { 'User-Agent': 'ua-two', 'X-Forwarded-For': '2.2.2.2' })
  check('多端并发被拒', conc.status === 409 && conc.data.error === 'concurrent_play', JSON.stringify(conc))

  // 同 IP 写太多不同手机号
  let abuse = null
  for (const c of codes.slice(4)) {
    const r = await save(c, prog(1), { 'X-Forwarded-For': '9.9.9.9' })
    if (r.data?.error === 'ip_abuse') abuse = r
  }
  for (const c of ['13900000001', '13900000002', '13900000003']) {
    const r = await save(c, prog(1), { 'X-Forwarded-For': '9.9.9.9' })
    if (r.data?.error === 'ip_abuse') abuse = r
  }
  check('同 IP 多手机号被限', abuse?.status === 429, JSON.stringify(abuse))
} catch (e) {
  failures.push(`未捕获异常：${e.stack || e}`)
} finally {
  await server.close()
}

console.log(`通过 ${passed} 项`)
if (failures.length) {
  console.error(`失败 ${failures.length} 项：\n` + failures.map((f) => '  ✗ ' + f).join('\n'))
  process.exit(1)
}
console.log('全部通过 ✓')
