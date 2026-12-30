import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDarkMode } from '../src/composables/useDarkMode';

describe('useDarkMode', () => {
  beforeEach(() => {
    localStorage.removeItem('darkMode');
    document.documentElement.classList.remove('dark');
  });

  it('starts in the light theme when no preference has been saved', () => {
    const matchMedia = vi.spyOn(window, 'matchMedia');
    const wrapper = mount(defineComponent({
      setup() {
        useDarkMode();
        return () => h('div');
      },
    }));

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(matchMedia).not.toHaveBeenCalled();

    wrapper.unmount();
    matchMedia.mockRestore();
  });
});
