import { ref, readonly } from 'vue';

const visible = ref(false);
const message = ref('');

let hideTimeout: ReturnType<typeof setTimeout> | null = null;

export function useLoadingOverlay() {
  const show = (msg = '') => {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
      hideTimeout = null;
    }
    message.value = msg;
    visible.value = true;
  };

  const hide = (delay = 0) => {
    if (delay > 0) {
      hideTimeout = setTimeout(() => {
        visible.value = false;
        message.value = '';
        hideTimeout = null;
      }, delay);
    } else {
      if (hideTimeout) {
        clearTimeout(hideTimeout);
        hideTimeout = null;
      }
      visible.value = false;
      message.value = '';
    }
  };

  return {
    visible: readonly(visible),
    message: readonly(message),
    show,
    hide,
  };
}
