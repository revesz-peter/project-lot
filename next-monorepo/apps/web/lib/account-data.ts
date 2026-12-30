export type Identity = {
  id: string
  email: string
  name: string
  verified: boolean
}
export type Item = { key: string; value: unknown; revision: number }
export type AccountData = { user: Identity | null; items: Item[] }

export function validKey(key: string) {
  return /^(board|pair|seen-threads|intent|profile|alerts|rent-alerts|criteria|priority|hidden|lea-width|appointments|seller-v1|(?:buy-prep|sale-prep|seller-v1|rent-request|visit|visit-extra|note|layout|reach):[-a-zA-Z0-9_]{1,100})$/.test(
    key
  )
}
