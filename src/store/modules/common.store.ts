import { Module } from 'vuex';
import { RootState } from '@/store';
import {
  getThemeFromLocalStorage, saveThemeToLocalStorage,
} from '@/utils/storage';

export interface CommonState {
  theme: string;
}

// Until the user picks one, follow the device.
function deviceTheme(): string {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark-theme' : 'light-theme';
}

export const commonStore: Module<CommonState, RootState> = {
  namespaced: true,
  state: () => ({
    theme: getThemeFromLocalStorage() || deviceTheme(),
  }),
  mutations: {
    setTheme(state, theme: string) {
      state.theme = theme;
      saveThemeToLocalStorage(theme);
    },
  },
  getters: {
    getTheme(state) {
      return state.theme;
    },
    isDarkTheme(state) {
      return state.theme === 'dark-theme';
    },
  },
  actions: {
    async toggleTheme({ commit, state }) {
      commit('setTheme', state.theme === 'dark-theme' ? 'light-theme' : 'dark-theme');
    },
  },
};
