// 端末内に保存する設定（どのモードで使っているか、ID など）
export type LocalState =
  | { mode: 'patient'; userId: string; name: string }
  | { mode: 'family'; shareCode: string; patientName: string }

const KEY = 'nonda-state-v1'

export function loadState(): LocalState | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as LocalState) : null
  } catch {
    return null
  }
}

export function saveState(s: LocalState | null) {
  if (s) localStorage.setItem(KEY, JSON.stringify(s))
  else localStorage.removeItem(KEY)
}
