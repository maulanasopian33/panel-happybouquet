import { onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';

// Helper untuk men-generate UUID v4 sederhana
function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Dapatkan atau buat session ID (simpan di session storage agar hilang saat tab ditutup)
const getSessionId = () => {
  let sessionId = sessionStorage.getItem('analytics_session_id');
  if (!sessionId) {
    sessionId = uuidv4();
    sessionStorage.setItem('analytics_session_id', sessionId);
  }
  return sessionId;
};

export function useVisitorTracker() {
  const router = useRouter();
  const sessionId = getSessionId();
  const API_URL = import.meta.env.VITE_API_URL || '/api';
  const COLLECT_ENDPOINT = `${API_URL}/v1/analytics/collect`;

  // Track page view via sendBeacon
  const trackEvent = (eventType: 'pageview' | 'scroll' | 'exit', extraData = {}) => {
    // navigator.sendBeacon membutuhkan format Blob atau FormData untuk mengirim JSON murni
    const payload = JSON.stringify({
      session_id: sessionId,
      url: window.location.href,
      referrer: document.referrer,
      event_type: eventType,
      ...extraData
    });

    const blob = new Blob([payload], { type: 'application/json' });
    navigator.sendBeacon(COLLECT_ENDPOINT, blob);
  };

  // Setup Router Middleware untuk tracking Pageviews
  if (router) {
    router.afterEach((to) => {
      // Tunggu DOM update selesai
      setTimeout(() => {
        trackEvent('pageview');
      }, 500);
    });
  }

  // Setup Exit Intent / Disconnect tracker
  const handleUnload = () => {
    trackEvent('exit');
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      trackEvent('exit');
    } else {
      // Saat kembali buka tab, anggap sebagai pageview baru/kembali aktif
      trackEvent('pageview');
    }
  };

  // Scroll depth tracking (sederhana: max 1 kali per halaman jika sampai 50%)
  let scrollTracked = false;
  const handleScroll = () => {
    if (scrollTracked) return;
    const docHeight = document.documentElement.scrollHeight;
    const winHeight = window.innerHeight;
    const scrollPos = window.scrollY;

    const scrollPercent = (scrollPos / (docHeight - winHeight)) * 100;
    
    if (scrollPercent >= 50) {
      trackEvent('scroll', { scroll_depth: 50 });
      scrollTracked = true;
    }
  };

  onMounted(() => {
    window.addEventListener('beforeunload', handleUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('scroll', handleScroll, { passive: true });
    
    // Initial page load
    trackEvent('pageview');
  });

  onUnmounted(() => {
    window.removeEventListener('beforeunload', handleUnload);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('scroll', handleScroll);
  });

  return { trackEvent };
}
