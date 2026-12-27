import { createApp } from 'vue';
import App from './App.vue';
import router from './routes';
import store from './store';
import i18n from './i18n';
import ui from './utils/ui';
import 'webrtc-adapter';

createApp(App).use(ui).use(router).use(store).use(i18n).mount('#app');
