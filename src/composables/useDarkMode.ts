import { ref, watch, onMounted } from 'vue';

const isDark = ref(false);
let initialized = false;

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark);
}

function initTheme() {
  if (initialized) return;
  initialized = true;
  const stored = localStorage.getItem('darkMode');
  if (stored !== null) {
    isDark.value = stored === 'true';
  }
  applyTheme(isDark.value);
}

export function useDarkMode() {
  onMounted(() => {
    initTheme();
  });

  watch(isDark, (val) => {
    applyTheme(val);
    localStorage.setItem('darkMode', String(val));
  });

  const toggle = () => {
    isDark.value = !isDark.value;
  };

  return { isDark, toggle };
}

// Apply theme immediately on import to prevent FOUC
if (typeof window !== 'undefined') {
  const stored = localStorage.getItem('darkMode');
  if (stored === 'true') {
    document.documentElement.classList.add('dark');
  }
}
