import { App, reactive } from 'vue';

// ---- Toasts -----------------------------------------------------------------
export type ToastKind = 'info' | 'success' | 'error';

export interface ToastItem {
  readonly id: number;
  readonly kind: ToastKind;
  readonly text: string;
}

export const toasts = reactive<ToastItem[]>([]);
const MAX_TOASTS = 3;
let toastSeq = 0;

export function dismissToast(id: number): void {
  const index = toasts.findIndex((toast) => toast.id === id);
  if (index >= 0) {
    toasts.splice(index, 1);
  }
}

function showToast(kind: ToastKind, text: string): void {
  if (!text || toasts.some((toast) => toast.text === text)) {
    return;
  }
  const id = ++toastSeq;
  toasts.push({ id, kind, text });
  if (toasts.length > MAX_TOASTS) {
    toasts.shift();
  }
  window.setTimeout(() => dismissToast(id), kind === 'error' ? 4500 : 2600);
}

export const toast = {
  info: (text: string) => showToast('info', text),
  success: (text: string) => showToast('success', text),
  error: (text: string) => showToast('error', text),
};

// ---- Dialogs (replace window.confirm / prompt) --------------------------------
export interface DialogOptions {
  readonly title: string;
  readonly message?: string;
  readonly confirmText?: string;
  readonly cancelText?: string;
  readonly danger?: boolean;
}

export interface PromptOptions extends DialogOptions {
  readonly value?: string;
  readonly placeholder?: string;
  readonly maxLength?: number;
  readonly password?: boolean;
  // Returns an error to show in the dialog, or an empty value to accept and close.
  readonly submit?: (value: string) => Promise<string | void> | string | void;
}

export interface OpenDialog extends PromptOptions {
  readonly kind: 'confirm' | 'prompt';
  readonly resolve: (value: any) => void;
}

export const dialogState = reactive<{ current: OpenDialog | null }>({ current: null });

function openDialog(kind: 'confirm' | 'prompt', options: PromptOptions): Promise<any> {
  // Only one at a time: an unanswered dialog counts as cancelled.
  dialogState.current?.resolve(kind === 'confirm' ? false : null);
  return new Promise((resolve) => {
    dialogState.current = {
      ...options,
      kind,
      resolve: (value: any) => {
        dialogState.current = null;
        resolve(value);
      },
    };
  });
}

export const dialog = {
  confirm: (options: DialogOptions): Promise<boolean> => openDialog('confirm', options),
  prompt: (options: PromptOptions): Promise<string | null> => openDialog('prompt', options),
  close: () => {
    const current = dialogState.current;
    current?.resolve(current.kind === 'confirm' ? false : null);
  },
};

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // No clipboard permission, or not a secure context: fall back to a selection.
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;opacity:0;font-size:16px';
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    area.remove();
    return copied;
  }
}

export default {
  install(app: App) {
    app.config.globalProperties.$toast = toast;
    app.config.globalProperties.$dialog = dialog;
  },
};

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $toast: typeof toast;
    $dialog: typeof dialog;
  }
}
