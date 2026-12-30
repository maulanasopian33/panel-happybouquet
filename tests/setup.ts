import { Storage } from 'happy-dom'

// Node 26 dapat menyediakan properti localStorage tanpa penyimpanan aktif.
if (!globalThis.localStorage) {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: new Storage() })
}
