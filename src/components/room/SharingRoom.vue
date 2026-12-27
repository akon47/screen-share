<template>
  <div class="room" :class="[layout, { immersive, 'panel-open': panelVisible, 'keyboard-open': keyboardOpen, overlay: barsOverlay, quiet: barsHidden, over: isOver }]"
       @mousemove="onMouseMove">
    <!-- Top bar -->
    <header class="top-bar">
      <brand-mark class="mark"/>
      <div class="title">
        <strong>{{ session.title || $t('common.appTitle') }}</strong>
        <small v-if="users.length > 0">{{ $t('channel.peopleCount', { count: users.length }) }}</small>
      </div>
      <button v-if="stats" type="button" class="chip" :aria-expanded="menu === 'stats'" @click="toggleMenu('stats', $event)">
        <i class="dot" :class="stats.level"/>{{ $t(`quality.${stats.level}`) }}
      </button>
      <button type="button" class="leave" @click="leave">{{ $t('common.leave') }}</button>
    </header>

    <!-- Shared picture -->
    <main class="stage" :style="{ '--ratio': String(ratio) }">
      <stage-view ref="stage" :pen="pen" :drawing="drawingActive"
                  @tap="onStageTap" @fullscreen="toggleFullscreen" @blocked="playBlocked = true" @playing="playBlocked = false"
                  @ratio="ratio = $event" @stroke="onStroke"/>

      <div class="floating" aria-hidden="true">
        <span v-for="item in reactions" :key="item.id" :style="{ left: `${item.left}%` }">{{ item.emoji }}</span>
      </div>

      <!-- Host, nothing shared yet -->
      <div v-if="hostNotSharing" class="cover">
        <template v-if="canShare">
          <span class="cover-icon"><app-icon name="monitor"/></span>
          <h2>{{ $t('channel.startTitle') }}</h2>
          <button type="button" class="btn primary large" :disabled="isStartingShare" @click="startSharing">{{ $t('channel.startShare') }}</button>
          <p>{{ $t('channel.startShareHint') }}</p>
        </template>
        <template v-else>
          <span class="cover-icon"><app-icon name="alert"/></span>
          <h2>{{ $t('channel.hostUnsupportedTitle') }}</h2>
          <p>{{ $t('channel.hostUnsupported') }}</p>
        </template>
      </div>

      <!-- Connecting, waiting, failed ... -->
      <div v-else-if="status" class="cover" role="status">
        <loading-spinner v-if="status.busy"/>
        <span v-else class="cover-icon"><app-icon :name="status.icon"/></span>
        <h2>{{ status.title }}</h2>
        <p v-if="status.detail">{{ status.detail }}</p>
        <button v-if="status.action" type="button" class="btn primary" @click="status.action.run">{{ status.action.text }}</button>
      </div>

      <!-- Playback needs a tap -->
      <button v-else-if="playBlocked" type="button" class="cover tap-to-play" @click="$refs.stage.play()">
        <span class="cover-icon"><app-icon name="play"/></span>
        <h2>{{ $t('channel.tapToPlay') }}</h2>
      </button>

      <button v-else-if="soundHintVisible" type="button" class="sound-hint" @click="toggleMute">
        <app-icon name="muted"/>{{ $t('channel.soundHint') }}
      </button>

      <draw-toolbar v-if="drawingActive" v-model:pen="pen" class="draw-tools" @clear="clearDrawing" @close="drawingActive = false"/>
    </main>

    <!-- Controls -->
    <nav class="control-bar" :aria-label="$t('channel.controls')">
      <button v-for="item in barItems" :key="item.key" type="button" class="control" :class="{ on: item.on, danger: item.danger }"
              :aria-pressed="item.on === undefined ? undefined : item.on" :aria-label="item.badge ? `${item.label} (${item.badge})` : undefined"
              @click="runItem(item, $event)">
        <span class="control-icon"><app-icon :name="item.icon"/><b v-if="item.badge">{{ item.badge > 99 ? '99+' : item.badge }}</b></span>
        <span class="control-label">{{ item.label }}</span>
      </button>
    </nav>

    <!-- Chat and people -->
    <aside v-show="panelVisible" class="panel">
      <div class="tabs" role="tablist">
        <button type="button" role="tab" :aria-selected="tab === 'chat'" @click="tab = 'chat'">
          {{ $t('channel.chat') }}<b v-if="unread > 0">{{ unread > 99 ? '99+' : unread }}</b>
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'people'" @click="tab = 'people'">{{ $t('channel.people') }} {{ users.length || '' }}</button>
        <button v-if="layout !== 'stacked'" type="button" class="icon-btn" :aria-label="$t('common.close')" @click="setPanel(false)"><app-icon name="close"/></button>
      </div>
      <chat-panel v-if="isJoined" class="chat-part" :class="{ current: tab === 'chat' }" :token="session.token" :channel-id="channelId" :my-id="myId"
                  :new-message="newMessage" :updated-user="updatedUser" :reload-key="joinCount"/>
      <people-panel v-if="isJoined" class="people-part" :class="{ current: tab === 'people' }" :users="users" :my-id="myId" :is-host="isHost"
                    @rename="rename" @kick="kick"/>
    </aside>

    <!-- Small menus -->
    <div v-if="menu" class="menu-layer" @pointerdown.self="menu = ''" @keydown.esc="menu = ''">
      <div ref="menu" class="menu" :class="[menu, { sheet: menuAsSheet }]" :style="menuStyle" :role="menu === 'stats' ? undefined : 'menu'">
        <template v-if="menu === 'reactions'">
          <button v-for="emoji in reactionEmojis" :key="emoji" type="button" class="emoji" role="menuitem" @click="sendReaction(emoji)">{{ emoji }}</button>
        </template>
        <template v-else-if="menu === 'quality'">
          <h3>{{ $t('channel.quality') }}</h3>
          <button v-for="preset in qualityPresets" :key="preset" type="button" class="row" role="menuitemradio" :aria-checked="selectedQuality === preset"
                  @click="applyQuality(preset)">
            <span>{{ $t(`preset.${preset}`) }}</span><app-icon v-if="selectedQuality === preset" name="check"/>
          </button>
        </template>
        <template v-else-if="menu === 'more'">
          <button v-for="item in overflowItems" :key="item.key" type="button" class="row lead" :class="{ danger: item.danger }" role="menuitem"
                  @click="runItem(item, $event)">
            <app-icon :name="item.icon"/><span>{{ item.label }}</span><b v-if="item.badge">{{ item.badge }}</b>
          </button>
        </template>
        <dl v-else-if="menu === 'stats' && stats">
          <h3>{{ $t('channel.connection') }}</h3>
          <div><dt>{{ $t('stats.path') }}</dt><dd>{{ stats.relay === null ? '–' : $t(stats.relay ? 'stats.relay' : 'stats.direct') }}</dd></div>
          <div><dt>{{ $t('stats.picture') }}</dt><dd>{{ pictureText }}</dd></div>
          <div><dt>{{ $t('stats.bitrate') }}</dt><dd>{{ stats.kbps >= 1000 ? `${(stats.kbps / 1000).toFixed(1)} Mbps` : `${stats.kbps} kbps` }}</dd></div>
          <div><dt>{{ $t('stats.delay') }}</dt><dd>{{ stats.rttMs === null ? '–' : `${stats.rttMs} ms` }}</dd></div>
          <div><dt>{{ $t('stats.loss') }}</dt><dd>{{ stats.lossPct.toFixed(1) }}%</dd></div>
        </dl>
      </div>
    </div>

    <transition name="modal">
      <invite-dialog v-if="inviteOpen" :link="shareLink" :title="session.title || ''" @close="inviteOpen = false"/>
    </transition>
  </div>
</template>

<script lang="ts">
import { defineComponent, markRaw, PropType } from 'vue';
import { getChannelUsers, getTurnCredentials, updateNickname } from '@/api/sharing';
import { ChannelUserDto, SimpleMessageDto } from '@/api/models/sharing.dtos';
import AppIcon from '@/components/common/AppIcon.vue';
import BrandMark from '@/components/common/BrandMark.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import ChatPanel from '@/components/room/ChatPanel.vue';
import DrawToolbar from '@/components/room/DrawToolbar.vue';
import InviteDialog from '@/components/room/InviteDialog.vue';
import PeoplePanel from '@/components/room/PeoplePanel.vue';
import StageView, { Pen } from '@/components/room/StageView.vue';
import { Stroke } from '@/utils/annotations';
import { apiErrorText, isApiError } from '@/utils/apiError';
import { ConnectionStats, ConnectionStatsSampler } from '@/utils/connectionStats';
import { canCaptureScreen } from '@/utils/device';
import { autoNickname, displayName } from '@/utils/nickname';
import { clearRoomSession, RoomSession } from '@/utils/roomSession';
import SignalingWebSocketClient from '@/utils/websocket';

// Where the local user stands.
//   connecting   signaling or the peer connection is being set up
//   connected    media path is up
//   reconnecting the media path dropped and may come back
//   failed       no path could be found
//   hostaway     the host's connection dropped; waiting for the host to return
//   ended        the host left, or the host never came back
//   kicked       removed by the host
//   replaced     the same seat was taken over by another tab
type Phase = 'connecting' | 'connected' | 'reconnecting' | 'failed' | 'hostaway' | 'ended' | 'kicked' | 'replaced';

interface BarItem {
  readonly key: string;
  readonly icon: string;
  readonly label: string;
  readonly run: (event: MouseEvent) => void;
  readonly on?: boolean;
  readonly danger?: boolean;
  readonly badge?: number;
}

interface PeerEntry {
  readonly peer: RTCPeerConnection;
  readonly video?: RTCRtpSender;
  readonly audio?: RTCRtpSender;
  // Carries "is a screen shared, does it have sound" from the host.
  readonly state?: RTCDataChannel;
  restarts: number;
  level: number;
}

const NICKNAME_KEY = 'screen-share-nickname';
const PANEL_KEY = 'screen-share-panel';
// How long to wait for the first connection before calling the path blocked.
const CONNECT_TIMEOUT_MS = 20000;
// How long a dropped connection may take to recover by itself.
const DISCONNECT_GRACE_MS = 8000;
const MAX_ICE_RESTARTS = 3;
// How long guests wait for a host whose connection dropped.
const HOST_AWAY_MS = 90000;
// A page being reloaded is back within this time; "left" and "joined" are not announced then.
const REJOIN_GRACE_MS = 4000;
const STATS_INTERVAL_MS = 2000;
const ADAPT_INTERVAL_MS = 4000;
const REACTION_LIFETIME_MS = 2600;
const CONTROLS_HIDE_MS = 3500;
// Sent by the server when another connection takes over this seat.
const CLOSE_REPLACED = 4500;
// Sent by the server when the token is not valid any more: trying again is pointless.
const CLOSE_INVALID_TOKEN = 4401;
const BAR_ITEM_WIDTH = 72;
// Below this width an open panel leaves too little of the picture.
const PANEL_ROOM_PX = 960;

// Adaptive bitrate: each viewer moves along this ladder by the loss they report.
const BITRATE_LEVELS = [
  { maxBitrate: 300_000, scaleDown: 4 },
  { maxBitrate: 600_000, scaleDown: 2 },
  { maxBitrate: 1_200_000, scaleDown: 1.5 },
  { maxBitrate: 2_500_000, scaleDown: 1 },
  { maxBitrate: 5_000_000, scaleDown: 1 },
];

const QUALITY_PRESETS: Record<string, MediaTrackConstraints> = {
  auto: {},
  high: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
  medium: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
  low: { width: { ideal: 854 }, height: { ideal: 480 }, frameRate: { ideal: 15 } },
};

const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '👏', '🎉'];

// The user id is the subject of the token; no need to verify it here.
function userIdOf(token: string): string {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(part)).sub ?? '';
  } catch {
    return '';
  }
}

export default defineComponent({
  name: 'SharingRoom',
  components: { AppIcon, BrandMark, ChatPanel, DrawToolbar, InviteDialog, LoadingSpinner, PeoplePanel, StageView },
  emits: ['expired'],
  props: {
    channelId: { type: String, required: true },
    session: { type: Object as PropType<RoomSession>, required: true },
  },
  data() {
    return {
      // ---- Room
      phase: 'connecting' as Phase,
      isJoined: false,
      joinCount: 0,
      users: [] as ChannelUserDto[],
      newMessage: null as null | SimpleMessageDto,
      updatedUser: null as null | ChannelUserDto,
      signaling: null as null | SignalingWebSocketClient,
      signalingAttempts: 0,
      signalingDown: false,
      closed: false,
      timers: markRaw({} as Record<string, number>),
      iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] as RTCIceServer[],
      peers: markRaw(new Map<string, PeerEntry>()),
      sampler: null as null | ConnectionStatsSampler,
      stats: null as null | ConnectionStats,
      picture: { width: 0, height: 0 },
      // ---- Host
      canShare: canCaptureScreen(),
      stream: null as null | MediaStream,
      isStartingShare: false,
      audioEnabled: true,
      selectedQuality: 'auto',
      qualityPresets: Object.keys(QUALITY_PRESETS),
      drawingActive: false,
      pen: { tool: 'pen', color: '#ff3b30', width: 4 } as Pen,
      // ---- Guest
      hostSharing: false,
      hostHasAudio: null as null | boolean,
      // Whether the host reports its state itself; older hosts have to be guessed at.
      hostReports: false,
      remote: markRaw(new MediaStream()),
      muted: true,
      soundTouched: false,
      playBlocked: false,
      // ---- Interface
      layout: 'side' as 'side' | 'stacked' | 'compact',
      immersive: false,
      keyboardOpen: false,
      panelOpen: false,
      tab: 'chat' as 'chat' | 'people',
      unread: 0,
      controlsVisible: true,
      windowWidth: 0,
      barWidth: 0,
      ratio: 16 / 9,
      menu: '' as '' | 'reactions' | 'quality' | 'more' | 'stats',
      menuAt: { x: 0, y: 0 },
      inviteOpen: false,
      reactionEmojis: REACTION_EMOJIS,
      reactions: [] as { id: number; emoji: string; left: number }[],
      reactionSeq: 0,
      wakeLock: null as any,
      barObserver: null as null | ResizeObserver,
    };
  },
  computed: {
    isHost(): boolean {
      return this.session.role === 'host';
    },
    myId(): string {
      return userIdOf(this.session.token);
    },
    shareLink(): string {
      return `${process.env.VUE_APP_BASE_URI}/screen-sharing/${this.channelId}`;
    },
    isSharing(): boolean {
      return this.stream !== null;
    },
    hostNotSharing(): boolean {
      return this.isHost && !this.isSharing && this.phase === 'connecting';
    },
    // Nothing is left to do here but to go elsewhere, so nothing else is shown.
    isOver(): boolean {
      return ['ended', 'kicked', 'replaced'].includes(this.phase);
    },
    // Is there a picture to look at?
    showing(): boolean {
      return this.isHost ? this.isSharing : (this.phase === 'connected' || this.phase === 'reconnecting') && this.hostSharing;
    },
    status(): null | { title: string; detail?: string; busy?: boolean; icon: string; action?: { text: string; run: () => void } } {
      const t = (key: string) => String(this.$t(key));
      const home = { text: t('common.home'), run: () => { this.$router.push('/'); } };
      const retry = { text: t('common.retry'), run: () => window.location.reload() };
      switch (this.phase) {
        case 'replaced':
          return { icon: 'alert', title: t('channel.replacedTitle'), detail: t('channel.replacedDetail'), action: { text: t('channel.continueHere'), run: retry.run } };
        case 'kicked':
          return { icon: 'alert', title: t('channel.kicked'), action: home };
        case 'ended':
          return { icon: 'monitor', title: t('channel.endedTitle'), detail: t('channel.endedDetail'), action: home };
        case 'failed':
          return { icon: 'alert', title: t('channel.failedTitle'), detail: t('channel.failedDetail'), action: retry };
      }
      if (this.isHost) {
        return null;
      }
      switch (this.phase) {
        case 'hostaway':
          return { busy: true, icon: '', title: t('channel.hostAwayTitle'), detail: t('channel.hostAwayDetail') };
        case 'connecting':
          return { busy: true, icon: '', title: t('channel.connecting') };
        case 'reconnecting':
          return { busy: true, icon: '', title: t('channel.reconnecting') };
        default:
          return this.hostSharing ? null : { busy: true, icon: '', title: t('channel.waitingHost'), detail: t('channel.waitingHostDetail') };
      }
    },
    soundHintVisible(): boolean {
      return !this.isHost && this.showing && this.muted && !this.soundTouched && this.hostHasAudio !== false;
    },
    // ---- Layout
    panelVisible(): boolean {
      return !this.immersive && (this.layout === 'stacked' || this.panelOpen);
    },
    chatInView(): boolean {
      return this.panelVisible && this.tab === 'chat';
    },
    // On a phone held sideways and in full screen the bars float over the picture.
    barsOverlay(): boolean {
      return !this.isOver && (this.layout === 'compact' || this.immersive);
    },
    barsHidden(): boolean {
      return this.barsOverlay && this.showing && !this.controlsVisible && !this.menu;
    },
    allItems(): BarItem[] {
      const t = (key: string) => String(this.$t(key));
      const items: (BarItem | false)[] = [
        this.isHost && this.isSharing && { key: 'stop', icon: 'stop', label: t('bar.stop'), danger: true, run: () => this.stopSharing() },
        this.isHost && this.isSharing && { key: 'change', icon: 'swap', label: t('bar.change'), run: () => { this.startSharing(); } },
        this.isHost && this.isSharing && { key: 'draw', icon: 'pen', label: t('channel.draw'), on: this.drawingActive, run: () => { this.drawingActive = !this.drawingActive; } },
        this.showing && {
          key: 'sound',
          icon: (this.isHost ? this.audioEnabled : !this.muted) ? 'volume' : 'muted',
          label: t((this.isHost ? this.audioEnabled : !this.muted) ? 'bar.soundOn' : 'bar.soundOff'),
          run: () => this.toggleMute(),
        },
        this.showing && { key: 'react', icon: 'smile', label: t('bar.react'), run: (event: MouseEvent) => this.toggleMenu('reactions', event) },
        { key: 'invite', icon: 'invite', label: t('bar.invite'), run: () => { this.inviteOpen = true; } },
        this.showing && {
          key: 'fullscreen',
          icon: this.immersive ? 'shrink' : 'expand',
          label: t(this.immersive ? 'bar.exitFullscreen' : 'bar.fullscreen'),
          run: () => { this.toggleFullscreen(); },
        },
        (this.layout !== 'stacked' || this.immersive) && {
          key: 'chat',
          icon: 'chat',
          label: t('channel.chat'),
          on: this.panelVisible,
          badge: this.unread || undefined,
          run: () => this.toggleChat(),
        },
        this.isHost && this.isSharing && { key: 'quality', icon: 'sliders', label: t('channel.quality'), run: (event: MouseEvent) => this.toggleMenu('quality', event) },
      ];
      return items.filter(Boolean) as BarItem[];
    },
    slots(): number {
      return Math.max(3, Math.floor((this.barWidth - (this.barsOverlay ? 24 : 0)) / BAR_ITEM_WIDTH));
    },
    barItems(): BarItem[] {
      if (this.allItems.length <= this.slots) {
        return this.allItems;
      }
      const hiddenBadge = this.overflowItems.reduce((sum, item) => sum + (item.badge ?? 0), 0);
      return this.allItems.slice(0, this.slots - 1).concat({
        key: 'more',
        icon: 'more',
        label: String(this.$t('bar.more')),
        badge: hiddenBadge || undefined,
        run: (event: MouseEvent) => this.toggleMenu('more', event),
      });
    },
    // Whatever does not fit goes behind "more" instead of being cut off.
    overflowItems(): BarItem[] {
      return this.allItems.length <= this.slots ? [] : this.allItems.slice(this.slots - 1);
    },
    menuAsSheet(): boolean {
      return this.layout === 'stacked' && window.innerWidth < 600 && (this.menu === 'more' || this.menu === 'quality');
    },
    menuStyle(): Record<string, string> {
      if (this.menuAsSheet) {
        return {};
      }
      const half = this.menu === 'reactions' ? 156 : 130;
      const x = Math.min(window.innerWidth - half - 8, Math.max(half + 8, this.menuAt.x));
      return this.menu === 'stats'
        ? { left: `${x}px`, top: `${this.menuAt.y}px` }
        : { left: `${x}px`, bottom: `${this.menuAt.y}px` };
    },
    pictureText(): string {
      const size = this.picture.width ? `${this.picture.width}×${this.picture.height}` : '–';
      return this.stats?.fps ? `${size} · ${this.stats.fps} fps` : size;
    },
  },
  watch: {
    showing: {
      immediate: true,
      handler(showing: boolean) {
        this.revealControls();
        this.keepAwake(showing);
        if (!showing && this.immersive) {
          this.toggleFullscreen();
        }
      },
    },
    newMessage(message: SimpleMessageDto | null) {
      if (message && message.authorId !== this.myId && !this.chatInView) {
        this.unread++;
      }
    },
    chatInView: { immediate: true, handler(visible: boolean) { if (visible) this.unread = 0; } },
    drawingActive(active: boolean) {
      if (active) {
        this.revealControls();
      }
    },
  },
  methods: {
    stage(): any {
      return this.$refs.stage;
    },
    timer(name: string, run: () => void, ms: number) {
      window.clearTimeout(this.timers[name]);
      this.timers[name] = window.setTimeout(run, ms);
    },
    stopTimer(name: string) {
      window.clearTimeout(this.timers[name]);
      delete this.timers[name];
    },
    nameOf(id: string): string {
      return displayName(id, this.users.find((user) => user.id === id)?.nickname, this.$i18n.locale);
    },

    // ---- Interface ----------------------------------------------------------
    measure() {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (width < PANEL_ROOM_PX && this.windowWidth >= PANEL_ROOM_PX) {
        // The picture comes first when the window gets small.
        this.panelOpen = false;
      }
      this.windowWidth = width;
      if (height <= 500 && width > height) {
        this.layout = 'compact';
      } else if (width < 700 || (width < 1000 && height > width)) {
        this.layout = 'stacked';
      } else {
        this.layout = 'side';
      }
    },
    trackKeyboard() {
      const viewport = window.visualViewport;
      // Only a touch keyboard takes that much, and only while something is being typed.
      const typing = /^(input|textarea)$/i.test(document.activeElement?.tagName ?? '');
      this.keyboardOpen = !!viewport && typing && viewport.scale < 1.01 && window.innerHeight - viewport.height > 140;
    },
    revealControls() {
      this.controlsVisible = true;
      this.timer('controls', () => {
        if (this.drawingActive) {
          return;
        }
        this.controlsVisible = false;
      }, CONTROLS_HIDE_MS);
    },
    onMouseMove() {
      if (this.barsOverlay && window.matchMedia('(hover: hover)').matches) {
        this.revealControls();
      }
    },
    onStageTap(pointerType: string) {
      if (!this.barsOverlay || pointerType === 'mouse') {
        return;
      }
      if (this.controlsVisible) {
        this.stopTimer('controls');
        this.controlsVisible = false;
      } else {
        this.revealControls();
      }
    },
    runItem(item: BarItem, event: MouseEvent) {
      if (item.key !== 'more') {
        const fromMenu = this.menu === 'more';
        if (fromMenu && item.key !== 'quality' && item.key !== 'react') {
          this.menu = '';
        }
      }
      item.run(event);
      if (this.barsOverlay) {
        this.revealControls();
      }
    },
    toggleMenu(menu: 'reactions' | 'quality' | 'more' | 'stats', event: MouseEvent) {
      if (this.menu === menu) {
        this.menu = '';
        return;
      }
      const button = event.currentTarget as HTMLElement;
      const from = button.closest('.menu') ? null : button.getBoundingClientRect();
      if (from) {
        this.menuAt = {
          x: from.left + from.width / 2,
          y: menu === 'stats' ? from.bottom + 8 : window.innerHeight - from.top + 8,
        };
      }
      this.menu = menu;
      this.$nextTick(() => (this.$refs.menu as HTMLElement | undefined)?.querySelector('button')?.focus({ preventScroll: true }));
    },
    setPanel(open: boolean) {
      this.panelOpen = open;
      try {
        localStorage.setItem(PANEL_KEY, open ? 'open' : 'closed');
      } catch {
        // only a preference
      }
    },
    toggleChat() {
      if (this.immersive) {
        this.toggleFullscreen();
        this.setPanel(true);
      } else {
        this.setPanel(!this.panelOpen);
      }
      if (this.panelOpen) {
        this.tab = 'chat';
      }
    },
    // The whole page goes full screen, not just the <video>: annotations, reactions
    // and controls stay. iPhones have no such mode, there the layout alone does it.
    async toggleFullscreen() {
      const doc = document as any;
      const root = document.documentElement as any;
      const next = !this.immersive;
      this.immersive = next;
      this.menu = '';
      this.revealControls();
      try {
        if (next) {
          await (root.requestFullscreen?.({ navigationUI: 'hide' }) ?? root.webkitRequestFullscreen?.());
        } else if (doc.fullscreenElement || doc.webkitFullscreenElement) {
          await (doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
        }
      } catch {
        // Refused: the layout already fills the window.
      }
    },
    onFullscreenChange() {
      const doc = document as any;
      // Left with Esc or a system gesture.
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement && this.immersive) {
        this.immersive = false;
      }
    },
    async keepAwake(on: boolean) {
      try {
        if (on && !this.wakeLock && !document.hidden) {
          this.wakeLock = markRaw(await (navigator as any).wakeLock?.request('screen') ?? {});
        } else if (!on && this.wakeLock) {
          const lock = this.wakeLock;
          this.wakeLock = null;
          await lock.release?.();
        }
      } catch {
        this.wakeLock = null;
      }
    },
    onVisibility() {
      if (document.hidden) {
        // The browser drops the lock by itself when the page is hidden.
        this.wakeLock = null;
      } else {
        this.keepAwake(this.showing);
        if (this.signalingDown) {
          this.connectSignaling();
        }
      }
    },
    leave() {
      this.$router.push('/');
    },
    // Asked by the page before it is left, by whatever way: the button, the back key, a link.
    async mayLeave(): Promise<boolean> {
      const over = ['ended', 'kicked', 'replaced', 'failed'].includes(this.phase);
      if (this.isHost && !over) {
        const confirmed = await this.$dialog.confirm({
          title: String(this.$t('channel.hostLeaveTitle')),
          message: String(this.$t('channel.hostLeaveMessage')),
          confirmText: String(this.$t('channel.hostLeaveConfirm')),
          danger: true,
        });
        if (!confirmed) {
          return false;
        }
      }
      this.signaling?.partChannel();
      this.closed = true;
      if (this.phase !== 'replaced') {
        clearRoomSession(this.channelId);
      }
      return true;
    },
    onBeforeUnload(event: BeforeUnloadEvent) {
      if (this.isHost && this.isSharing && !this.closed) {
        event.preventDefault();
        event.returnValue = '';
      }
    },

    // ---- Reactions and annotations ------------------------------------------
    sendReaction(emoji: string) {
      this.signaling?.sendReaction(emoji);
      this.spawnReaction(emoji);
    },
    spawnReaction(emoji: string) {
      const id = ++this.reactionSeq;
      this.reactions.push({ id, emoji, left: 8 + Math.floor(Math.random() * 78) });
      window.setTimeout(() => {
        this.reactions = this.reactions.filter((item) => item.id !== id);
      }, REACTION_LIFETIME_MS);
    },
    onStroke(stroke: Stroke, points: number[]) {
      this.signaling?.sendDraw({ strokeId: stroke.id, mode: stroke.mode, color: stroke.color, width: stroke.width, points });
    },
    replayDrawingTo(userId: string) {
      this.stage()?.replay((stroke: Stroke, points: number[]) => this.signaling?.sendDraw({
        strokeId: stroke.id, mode: stroke.mode, color: stroke.color, width: stroke.width, points, targetUserId: userId,
      }));
    },
    clearDrawing() {
      this.stage()?.clearDrawing();
      if (this.isHost) {
        this.signaling?.sendClearDraw();
      }
    },

    // ---- People -------------------------------------------------------------
    async loadUsers(): Promise<ChannelUserDto[]> {
      try {
        this.users = (await getChannelUsers(this.session.token, this.channelId)).data;
      } catch (error) {
        // The room was cleaned up while this device was asleep. Any other failure is not
        // worth a message: the list is fetched again on every change.
        if (!this.closed && (isApiError(error, 'isUnauthorized') || isApiError(error, 'isNotFound'))) {
          this.$emit('expired');
        }
      }
      return this.users;
    },
    async rename() {
      await this.$dialog.prompt({
        title: String(this.$t('nickname.title')),
        message: String(this.$t('nickname.hint')),
        placeholder: autoNickname(this.myId, this.$i18n.locale),
        value: this.users.find((user) => user.id === this.myId)?.nickname ?? '',
        maxLength: 30,
        confirmText: String(this.$t('common.save')),
        submit: async (value) => {
          const nickname = value.trim();
          try {
            await updateNickname(this.session.token, this.channelId, nickname);
          } catch (error) {
            return isApiError(error, 'isConflict') ? String(this.$t('nickname.duplicate')) : apiErrorText(error);
          }
          try {
            if (nickname) {
              localStorage.setItem(NICKNAME_KEY, nickname);
            } else {
              localStorage.removeItem(NICKNAME_KEY);
            }
          } catch {
            // applies to this room only then
          }
          await this.loadUsers();
          return undefined;
        },
      });
    },
    async restoreNickname() {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem(NICKNAME_KEY);
      } catch {
        saved = null;
      }
      if (saved) {
        try {
          await updateNickname(this.session.token, this.channelId, saved);
        } catch {
          // Taken in this room: keep the automatic name.
        }
      }
    },
    async kick(user: ChannelUserDto) {
      const confirmed = await this.$dialog.confirm({
        title: String(this.$t('nickname.kickTitle', { name: this.nameOf(user.id) })),
        confirmText: String(this.$t('nickname.kick')),
        danger: true,
      });
      if (confirmed) {
        this.signaling?.kickUser(user.id);
      }
    },

    // ---- Signaling ----------------------------------------------------------
    async loadIceServers(): Promise<boolean> {
      try {
        const credentials = await getTurnCredentials(this.session.token);
        // Browsers refuse port 53.
        const servers = (credentials?.iceServers ?? [])
          .map((server) => ({ ...server, urls: ([] as string[]).concat(server.urls).filter((url) => !/:53(\?|$)/.test(url)) }))
          .filter((server) => server.urls.length > 0);
        this.iceServers = this.iceServers.slice(0, 1).concat(servers);
      } catch (error) {
        if (isApiError(error, 'isUnauthorized') || isApiError(error, 'isNotFound')) {
          return false;
        }
        // Otherwise go on without a relay.
      }
      return true;
    },
    connectSignaling() {
      if (this.closed) {
        return;
      }
      this.stopTimer('signaling');
      this.signaling?.close();
      this.signalingDown = false;
      const client = markRaw(new SignalingWebSocketClient(this.session.token));
      this.signaling = client;
      client.onclose = (event) => {
        if (client === this.signaling) {
          this.onSignalingClosed(event);
        }
      };
      client.onchanneljoined = () => this.onJoined();
      client.onuserjoined = (user) => this.onUserJoined(user);
      client.onuserparted = (user, onPurpose) => this.onUserParted(user, onPurpose);
      client.onrelaysessiondescription = (userId, description) => this.onDescription(userId, description);
      client.onrelayicecandidate = (userId, candidate) => {
        this.peers.get(userId)?.peer.addIceCandidate(candidate).catch(() => undefined);
      };
      client.onuserupdated = (user) => {
        this.updatedUser = user;
        this.loadUsers();
      };
      client.onnewmessage = (message) => { this.newMessage = message; };
      client.onreaction = (emoji) => this.spawnReaction(emoji);
      client.ondraw = (payload) => this.stage()?.applyStroke(payload);
      client.oncleardraw = () => this.stage()?.clearDrawing();
      client.onkicked = () => {
        this.finish('kicked');
        clearRoomSession(this.channelId);
      };
    },
    // Phones drop the socket whenever they switch networks or lock the screen.
    onSignalingClosed(event: CloseEvent) {
      if (this.closed) {
        return;
      }
      if (event.code === CLOSE_REPLACED) {
        this.finish('replaced');
        return;
      }
      if (event.code === CLOSE_INVALID_TOKEN) {
        this.$emit('expired');
        return;
      }
      this.signalingDown = true;
      const delay = Math.min(15000, 500 * 2 ** this.signalingAttempts++);
      if (this.signalingAttempts === 3) {
        this.$toast.error(String(this.$t('channel.signalingFailed')));
      }
      this.timer('signaling', () => this.connectSignaling(), delay);
    },
    async onJoined() {
      this.signalingAttempts = 0;
      this.isJoined = true;
      this.joinCount++;
      // Everybody else saw us leave and come back, so every path is built anew.
      this.closePeers();
      if (!this.isHost) {
        this.phase = 'connecting';
        this.timer('connect', () => this.fail(), CONNECT_TIMEOUT_MS);
        this.stage()?.clearDrawing();
      }
      await this.restoreNickname();
      const users = await this.loadUsers();
      if (this.isHost) {
        // Guests who were already here (the host reloaded or reconnected).
        users.filter((user) => user.id !== this.myId && !this.peers.has(user.id)).forEach((user) => this.offerTo(user.id));
      } else if (users.length > 0 && !users.some((user) => user.roleType === 'HOST')) {
        this.waitForHost();
      }
    },
    onUserJoined(user: ChannelUserDto) {
      if (this.isHost) {
        this.offerTo(user.id);
      } else if (user.roleType === 'HOST') {
        this.stopTimer('hostaway');
        this.closePeers();
        this.phase = 'connecting';
        this.timer('connect', () => this.fail(), CONNECT_TIMEOUT_MS);
      }
      if (this.timers[`left:${user.id}`]) {
        // Only reloaded the page or switched networks: nothing worth announcing.
        this.stopTimer(`left:${user.id}`);
        this.timer(`joined:${user.id}`, this.loadUsers, 700);
        return;
      }
      // A saved nickname follows a moment later; wait for it so the right name is announced.
      this.timer(`joined:${user.id}`, async () => {
        await this.loadUsers();
        if (!this.closed && this.users.some((known) => known.id === user.id)) {
          this.$toast.info(String(this.$t('channel.userJoined', { name: this.nameOf(user.id) })));
        }
      }, 700);
    },
    onUserParted(user: ChannelUserDto, onPurpose: boolean) {
      const name = this.nameOf(user.id);
      this.stopTimer(`joined:${user.id}`);
      this.users = this.users.filter((known) => known.id !== user.id);
      this.closePeer(user.id);
      if (!this.isHost && user.roleType === 'HOST') {
        if (onPurpose) {
          this.finish('ended');
          return;
        }
        this.waitForHost();
      } else {
        this.timer(`left:${user.id}`, () => {
          this.stopTimer(`left:${user.id}`);
          this.$toast.info(String(this.$t('channel.userLeft', { name })));
        }, onPurpose ? 0 : REJOIN_GRACE_MS);
      }
      this.loadUsers();
    },
    waitForHost() {
      this.stopTimer('connect');
      this.hostSharing = false;
      this.phase = 'hostaway';
      this.timer('hostaway', () => this.finish('ended'), HOST_AWAY_MS);
    },
    // Nothing more will happen in this room.
    finish(phase: Phase) {
      this.phase = phase;
      this.closed = true;
      this.hostSharing = false;
      ['connect', 'hostaway', 'signaling'].forEach((name) => this.stopTimer(name));
      if (this.isHost) {
        this.releaseCapture();
      }
      this.closePeers();
      this.signaling?.close();
    },
    fail() {
      if (this.phase === 'connecting' || this.phase === 'reconnecting') {
        this.phase = 'failed';
        this.stopTimer('connect');
      }
    },

    // ---- Peer connections ---------------------------------------------------
    createPeer(userId: string): RTCPeerConnection {
      const peer = new RTCPeerConnection({ iceServers: this.iceServers });
      peer.onicecandidate = (event) => {
        if (event.candidate) {
          this.signaling?.relayIceCandidate(userId, event.candidate);
        }
      };
      peer.onconnectionstatechange = () => this.onPeerState(userId, peer);
      return peer;
    },
    // Host → viewer. Both senders exist from the start, so that sharing can begin,
    // change or stop later with replaceTrack and without renegotiating.
    async offerTo(userId: string) {
      this.closePeer(userId);
      const peer = this.createPeer(userId);
      const video = peer.addTransceiver('video', { direction: 'sendonly' }).sender;
      const audio = peer.addTransceiver('audio', { direction: 'sendonly' }).sender;
      const state = peer.createDataChannel('state');
      const entry: PeerEntry = { peer, video, audio, state, restarts: 0, level: BITRATE_LEVELS.length - 1 };
      state.onopen = () => this.tellState(entry);
      this.peers.set(userId, entry);
      this.attachCapture(entry);
      this.replayDrawingTo(userId);
      await this.sendOffer(userId, entry, false);
    },
    async sendOffer(userId: string, entry: PeerEntry, iceRestart: boolean) {
      try {
        const offer = await entry.peer.createOffer({ iceRestart });
        await entry.peer.setLocalDescription(offer);
        this.signaling?.relaySessionDescription(userId, offer);
      } catch (error) {
        console.error('offer failed', error);
      }
    },
    // Viewer ← host.
    receiveFrom(userId: string): PeerEntry {
      const peer = this.createPeer(userId);
      const entry: PeerEntry = { peer, restarts: 0, level: 0 };
      this.peers.set(userId, entry);
      this.hostReports = false;
      this.hostHasAudio = null;
      this.remote = markRaw(new MediaStream());
      peer.ontrack = (event) => {
        this.remote.addTrack(event.track);
        this.stage()?.setStream(this.remote);
        this.applyMuted();
        if (event.track.kind === 'video') {
          // Only a guess (a still picture may look the same), used until the host reports.
          const guess = (sharing: boolean) => {
            if (!this.hostReports && this.peers.get(userId) === entry) {
              this.hostSharing = sharing;
            }
          };
          guess(!event.track.muted);
          event.track.onunmute = () => guess(true);
          event.track.onmute = () => guess(false);
        }
      };
      peer.ondatachannel = (event) => {
        event.channel.onmessage = (message) => {
          try {
            const state = JSON.parse(String(message.data));
            this.hostReports = true;
            this.hostSharing = state.sharing === true;
            this.hostHasAudio = state.audio === true;
          } catch {
            // not for us
          }
        };
      };
      return entry;
    },
    async onDescription(userId: string, description: RTCSessionDescriptionInit) {
      try {
        if (this.isHost) {
          await this.peers.get(userId)?.peer.setRemoteDescription(description);
          return;
        }
        // The same connection answers again after an ICE restart.
        const entry = this.peers.get(userId) ?? this.receiveFrom(userId);
        await entry.peer.setRemoteDescription(description);
        const answer = await entry.peer.createAnswer();
        await entry.peer.setLocalDescription(answer);
        this.signaling?.relaySessionDescription(userId, answer);
      } catch (error) {
        console.error('session description failed', error);
      }
    },
    onPeerState(userId: string, peer: RTCPeerConnection) {
      const entry = this.peers.get(userId);
      if (entry?.peer !== peer) {
        return;
      }
      const state = peer.connectionState;
      const grace = `peer:${userId}`;
      if (state === 'connected') {
        entry.restarts = 0;
        this.stopTimer(grace);
        if (!this.isHost) {
          this.stopTimer('connect');
          this.phase = 'connected';
        }
        this.monitor();
      } else if (state === 'disconnected') {
        if (!this.isHost && this.phase === 'connected') {
          this.phase = 'reconnecting';
        }
        this.timer(grace, () => this.recover(userId), DISCONNECT_GRACE_MS);
      } else if (state === 'failed') {
        this.recover(userId);
      }
    },
    // The host restarts ICE; the viewer gives the host time to do so.
    recover(userId: string) {
      const entry = this.peers.get(userId);
      if (!entry || entry.peer.connectionState === 'connected') {
        return;
      }
      if (!this.isHost) {
        if (this.phase === 'connected') {
          this.phase = 'reconnecting';
        }
        this.timer('connect', () => this.fail(), CONNECT_TIMEOUT_MS);
        return;
      }
      if (entry.restarts >= MAX_ICE_RESTARTS) {
        this.$toast.error(String(this.$t('channel.viewerFailed', { name: this.nameOf(userId) })));
        return;
      }
      entry.restarts++;
      this.sendOffer(userId, entry, true);
      this.timer(`peer:${userId}`, () => this.recover(userId), DISCONNECT_GRACE_MS);
    },
    closePeer(userId: string) {
      const entry = this.peers.get(userId);
      this.stopTimer(`peer:${userId}`);
      if (entry) {
        this.peers.delete(userId);
        entry.peer.close();
        this.monitor();
      }
    },
    closePeers() {
      Array.from(this.peers.keys()).forEach((userId) => this.closePeer(userId));
    },

    // ---- Connection quality -------------------------------------------------
    // Watches one connection: the host for a guest, the first viewer for the host.
    monitor() {
      const connected = Array.from(this.peers.values()).find((entry) => entry.peer.connectionState === 'connected');
      if (!connected) {
        this.sampler = null;
        this.stats = null;
      } else if (this.sampler?.peer !== connected.peer) {
        this.sampler = markRaw(new ConnectionStatsSampler(connected.peer));
      }
    },
    async sampleStats() {
      const sampler = this.sampler;
      if (!sampler || document.hidden) {
        return;
      }
      try {
        const stats = await sampler.sample();
        if (sampler === this.sampler) {
          this.stats = stats;
          this.picture = this.stage()?.size() ?? this.picture;
        }
      } catch {
        // Statistics are not essential.
      }
    },
    async adaptBitrate() {
      for (const entry of Array.from(this.peers.values())) {
        const sender = entry.video;
        if (!sender?.track || entry.peer.connectionState !== 'connected') {
          continue;
        }
        try {
          let loss = -1;
          (await sender.getStats()).forEach((stat: any) => {
            if (stat.type === 'remote-inbound-rtp' && typeof stat.fractionLost === 'number') {
              loss = stat.fractionLost * 100;
            }
          });
          const level = loss > 5 ? entry.level - 1 : loss >= 0 && loss < 1 ? entry.level + 1 : entry.level;
          entry.level = Math.min(BITRATE_LEVELS.length - 1, Math.max(0, level));
          const parameters = sender.getParameters();
          if (!parameters.encodings?.length) {
            (parameters as any).encodings = [{}];
          }
          const target = BITRATE_LEVELS[entry.level];
          const encoding = parameters.encodings[0];
          if (encoding.maxBitrate !== target.maxBitrate || encoding.scaleResolutionDownBy !== target.scaleDown) {
            encoding.maxBitrate = target.maxBitrate;
            encoding.scaleResolutionDownBy = target.scaleDown;
            await sender.setParameters(parameters);
          }
        } catch {
          // Not supported everywhere; the browser's own control still applies.
        }
      }
    },

    // ---- Sharing (host) -----------------------------------------------------
    async startSharing() {
      if (this.isStartingShare) {
        return;
      }
      this.isStartingShare = true;
      let stream: MediaStream;
      try {
        stream = await this.capture();
      } catch (error: any) {
        if (error?.name === 'NotFoundError') {
          this.$toast.error(String(this.$t('channel.noScreen')));
        } else if (error?.name !== 'NotAllowedError' && error?.name !== 'AbortError') {
          this.$toast.error(String(this.$t('channel.captureFailed')));
        }
        // Closing the picker is a choice, not an error: say nothing.
        return;
      } finally {
        this.isStartingShare = false;
      }
      if (this.closed) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      // The previous share keeps running until the new one is there.
      this.releaseCapture();
      this.clearDrawing();
      this.stream = markRaw(stream);
      this.audioEnabled = true;
      this.selectedQuality = 'auto';
      stream.getVideoTracks()[0].onended = () => this.stopSharing();
      this.stage()?.setStream(stream);
      this.shareChanged();
    },
    async capture(): Promise<MediaStream> {
      try {
        return await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30 } }, audio: true });
      } catch (error: any) {
        if (['NotAllowedError', 'AbortError', 'NotFoundError'].includes(error?.name)) {
          throw error;
        }
        // Some browsers refuse the request because of the sound.
        return await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      }
    },
    stopSharing() {
      if (!this.stream) {
        return;
      }
      this.releaseCapture();
      this.drawingActive = false;
      this.clearDrawing();
      this.stage()?.setStream(null);
      this.shareChanged();
      this.$toast.info(String(this.$t('channel.sharePaused')));
    },
    releaseCapture() {
      this.stream?.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      this.stream = null;
    },
    attachCapture(entry: PeerEntry) {
      const failed = (error: unknown) => console.error('replaceTrack failed', error);
      entry.video?.replaceTrack(this.stream?.getVideoTracks()[0] ?? null).catch(failed);
      entry.audio?.replaceTrack(this.stream?.getAudioTracks()[0] ?? null).catch(failed);
    },
    tellState(entry: PeerEntry) {
      if (entry.state?.readyState === 'open') {
        entry.state.send(JSON.stringify({ sharing: this.isSharing, audio: (this.stream?.getAudioTracks().length ?? 0) > 0 }));
      }
    },
    shareChanged() {
      this.peers.forEach((entry) => {
        this.attachCapture(entry);
        this.tellState(entry);
      });
    },
    async applyQuality(preset: string) {
      this.menu = '';
      const track = this.stream?.getVideoTracks()[0];
      try {
        await track?.applyConstraints(QUALITY_PRESETS[preset]);
        this.selectedQuality = preset;
      } catch {
        this.$toast.error(String(this.$t('channel.qualityUnsupported')));
      }
    },
    toggleMute() {
      if (this.isHost) {
        const tracks = this.stream?.getAudioTracks() ?? [];
        if (tracks.length === 0) {
          this.$toast.info(String(this.$t('channel.noAudioHost')));
          return;
        }
        this.audioEnabled = !this.audioEnabled;
        tracks.forEach((track) => { track.enabled = this.audioEnabled; });
        return;
      }
      this.soundTouched = true;
      this.muted = !this.muted;
      this.applyMuted();
      if (!this.muted && this.hostHasAudio === false) {
        this.$toast.info(String(this.$t('channel.noAudio')));
      }
    },
    applyMuted() {
      this.stage()?.setMuted(this.muted);
    },
  },
  created() {
    this.measure();
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(PANEL_KEY);
    } catch {
      saved = null;
    }
    // Open by default where there is room for it.
    this.panelOpen = this.layout === 'side' && this.windowWidth >= PANEL_ROOM_PX && saved !== 'closed';
  },
  async mounted() {
    window.addEventListener('resize', this.measure);
    window.visualViewport?.addEventListener('resize', this.trackKeyboard);
    window.addEventListener('beforeunload', this.onBeforeUnload);
    window.addEventListener('online', this.connectSignaling);
    document.addEventListener('visibilitychange', this.onVisibility);
    document.addEventListener('fullscreenchange', this.onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', this.onFullscreenChange);
    // The bar is as wide as the picture, or floats inside it (see slots).
    const stage = (this.stage().$el as HTMLElement).parentElement as HTMLElement;
    const measureBar = () => { this.barWidth = stage.clientWidth; };
    measureBar();
    if (typeof ResizeObserver !== 'undefined') {
      this.barObserver = new ResizeObserver(measureBar);
      this.barObserver.observe(stage);
    }

    if (typeof RTCPeerConnection === 'undefined') {
      this.phase = 'failed';
      this.$toast.error(String(this.$t('channel.webrtcUnsupported')));
      return;
    }
    if (!(await this.loadIceServers())) {
      if (!this.closed) {
        this.$emit('expired');
      }
      return;
    }
    this.connectSignaling();
    this.timers.stats = window.setInterval(this.sampleStats, STATS_INTERVAL_MS);
    if (this.isHost) {
      this.timers.adapt = window.setInterval(this.adaptBitrate, ADAPT_INTERVAL_MS);
    }
  },
  beforeUnmount() {
    this.closed = true;
    window.removeEventListener('resize', this.measure);
    window.visualViewport?.removeEventListener('resize', this.trackKeyboard);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    window.removeEventListener('online', this.connectSignaling);
    document.removeEventListener('visibilitychange', this.onVisibility);
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', this.onFullscreenChange);
    this.barObserver?.disconnect();
    this.closePeers();
    this.releaseCapture();
    this.keepAwake(false);
    // clearTimeout and clearInterval share one list of ids.
    Object.values(this.timers).forEach((id) => window.clearTimeout(id));
    this.signaling?.close();
    if (this.immersive) {
      this.toggleFullscreen();
    }
  },
});
</script>

<style scoped src="./SharingRoom.css"></style>
