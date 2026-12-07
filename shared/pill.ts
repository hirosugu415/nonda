// フレックス服用（ヤーズフレックス等）向けのピル計算。web と worker の両方で使う。
// ・1シート28錠（すべて実薬）を毎日連続で服用
// ・連続服用25日目以降、出血が3日続いたら4日間休薬できる
// ・連続服用120日目に達したら4日間休薬
// ・休薬後はシートの続きから再開
// ・「服用お休み」中は通知せず、カウントも止まる

export const SHEET_SIZE = 28
export const BREAK_DAYS = 4
export const BREAK_ALLOWED_FROM = 25
export const MAX_RUN_DAYS = 120

export interface PillConfig {
  /** 現在の連続服用の1日目（休薬明け・お休み明けの再開日） */
  runStart: string
  /** runStart の日に飲む錠剤より前に、そのシートで飲み終えた錠数（0〜27。負でもよい） */
  offset: number
  /** runStart 時点の未開封シート数（いま使っているシートは含まない） */
  stock: number
  /** 休薬の開始日（breakStart〜runStart の前日までが休薬） */
  breakStart?: string
  /** 服用お休みの開始日（この日以降はお休み） */
  pausedFrom?: string
  /** 休薬を取り消すための、休薬前の状態 */
  beforeBreak?: { runStart: string; offset: number; stock: number }
}

export type PillState =
  | { kind: 'paused'; since: string }
  | { kind: 'rest'; day: number; total: number; resumeOn: string }
  | { kind: 'unknown' }
  | {
      kind: 'active'
      runDay: number // 連続服用の何日目か
      sheetPos: number // シートの何錠目か（1〜28）
      remaining: number // 未開封シート数
      canBreak: boolean // 休薬してよい日数に達しているか
      mustBreak: boolean // 120日に達した
    }

const DAY = 86_400_000
const toMs = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))
export const diffDays = (from: string, to: string) => Math.round((toMs(to) - toMs(from)) / DAY)
export const addDays = (d: string, n: number) => new Date(toMs(d) + n * DAY).toISOString().slice(0, 10)
const mod = (a: number, n: number) => ((a % n) + n) % n

export function pillState(cfg: PillConfig | null | undefined, date: string): PillState | null {
  if (!cfg) return null
  if (cfg.pausedFrom && date >= cfg.pausedFrom) return { kind: 'paused', since: cfg.pausedFrom }
  if (cfg.breakStart && date >= cfg.breakStart && date < cfg.runStart) {
    return {
      kind: 'rest',
      day: diffDays(cfg.breakStart, date) + 1,
      total: diffDays(cfg.breakStart, cfg.runStart),
      resumeOn: cfg.runStart,
    }
  }
  if (date < cfg.runStart) return { kind: 'unknown' }
  const runDay = diffDays(cfg.runStart, date) + 1
  const total = cfg.offset + runDay - 1
  return {
    kind: 'active',
    runDay,
    sheetPos: mod(total, SHEET_SIZE) + 1,
    remaining: cfg.stock - Math.floor(total / SHEET_SIZE),
    canBreak: runDay >= BREAK_ALLOWED_FROM,
    mustBreak: runDay >= MAX_RUN_DAYS,
  }
}

/** 通知を止める日か（休薬中・お休み中） */
export function isNoDoseDay(cfg: PillConfig | null | undefined, date: string) {
  const s = pillState(cfg, date)
  return s?.kind === 'rest' || s?.kind === 'paused'
}

/** from の日より前に飲んだ分を反映して offset / stock を詰め直す */
function rebase(cfg: PillConfig, from: string): Pick<PillConfig, 'offset' | 'stock'> {
  if (from <= cfg.runStart) return { offset: cfg.offset, stock: cfg.stock }
  const total = cfg.offset + diffDays(cfg.runStart, from)
  return { offset: mod(total, SHEET_SIZE), stock: cfg.stock - Math.floor(total / SHEET_SIZE) }
}

/** 初期設定：今日がシートの sheetPos 錠目、連続 runDay 日目、未開封 stock シート */
export function makeConfig(today: string, sheetPos: number, runDay: number, stock: number): PillConfig {
  return { runStart: addDays(today, -(runDay - 1)), offset: sheetPos - runDay, stock }
}

/** from の日から4日間休薬（取り消し用に休薬前の状態を保存） */
export function startBreak(cfg: PillConfig, from: string): PillConfig {
  const before = { runStart: cfg.runStart, offset: cfg.offset, stock: cfg.stock }
  return { ...rebase(cfg, from), breakStart: from, runStart: addDays(from, BREAK_DAYS), beforeBreak: before }
}

/** 休薬を取り消して休薬前の状態に戻す */
export function cancelBreak(cfg: PillConfig): PillConfig {
  return cfg.beforeBreak ? { ...cfg.beforeBreak } : cfg
}

/** from の日から服用お休み */
export function pause(cfg: PillConfig, from: string): PillConfig {
  return { ...rebase(cfg, from), runStart: from, pausedFrom: from }
}

/** お休みを終えて today から再開（シートの続きから。連続日数は1日目から） */
export function resume(cfg: PillConfig, today: string): PillConfig {
  return { offset: cfg.offset, stock: cfg.stock, runStart: today }
}
