import { ref, onUnmounted } from 'vue'
import { useToast } from '@/composables/useToast'

const API_URL = import.meta.env.VITE_API_URL || '/api'

// State dibagi seluruh komponen (singleton module-level)
const unreadCount = ref(0)
let es: EventSource | null = null
let retryTimer: ReturnType<typeof setTimeout> | null = null
let retryDelay = 3000 // ms; naik eksponensial sampai 30 detik

/**
 * Composable SSE untuk notifikasi realtime dari /api/notifications/stream.
 * Autentikasi via cookie httpOnly (hb_token) yang dikirim otomatis browser.
 * Dipasang sekali di DefaultLayout; semua halaman pakai unreadCount yang sama.
 */
export function useNotificationSSE() {
  const { info } = useToast()

  const connect = () => {
    if (es && es.readyState !== EventSource.CLOSED) return

    // shortcut: EventSource standar tidak mendukung custom header;
    // autentikasi mengandalkan cookie httpOnly (withCredentials implicit di EventSource).
    es = new EventSource(`${API_URL}/notifications/stream`, { withCredentials: true })

    es.addEventListener('connected', () => {
      retryDelay = 3000 // reset backoff saat berhasil
    })

    es.addEventListener('notification', (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data)
        unreadCount.value++
        info(data.body || 'Notifikasi baru', 5000)
      } catch (_) {
        // Abaikan payload malformed
      }
    })

    es.onerror = () => {
      // Browser akan reconnect otomatis; kita hanya perlu tutup dan buka ulang
      // jika koneksi sudah benar-benar mati (CLOSED).
      if (es?.readyState === EventSource.CLOSED) {
        es = null
        retryTimer = setTimeout(() => {
          retryDelay = Math.min(retryDelay * 2, 30000)
          connect()
        }, retryDelay)
      }
    }
  }

  const disconnect = () => {
    if (retryTimer) clearTimeout(retryTimer)
    if (es) {
      es.close()
      es = null
    }
  }

  const resetUnread = () => {
    unreadCount.value = 0
  }

  onUnmounted(disconnect)

  return { connect, disconnect, unreadCount, resetUnread }
}

