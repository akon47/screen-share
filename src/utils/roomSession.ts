// The token that proves "I am the host / a guest of this room".
//
// It used to travel in the address bar (?hostToken=...), so a host who copied the
// address instead of the invite link handed the room over, and the token ended up
// in browser history and analytics. It now lives in this tab only: a reload keeps
// the seat, another tab or person has to join on their own.

export interface RoomSession {
  readonly role: 'host' | 'guest';
  readonly token: string;
  readonly title?: string | null;
}

const PREFIX = 'screen-share:room:';
// Private browsing can refuse storage; the tab then still works until a reload.
const memory = new Map<string, RoomSession>();

export function saveRoomSession(channelId: string, session: RoomSession): void {
  memory.set(channelId, session);
  try {
    sessionStorage.setItem(PREFIX + channelId, JSON.stringify(session));
  } catch {
    // kept in memory
  }
}

export function loadRoomSession(channelId: string): RoomSession | null {
  try {
    const raw = sessionStorage.getItem(PREFIX + channelId);
    if (raw) {
      const session = JSON.parse(raw) as RoomSession;
      if (session.token && (session.role === 'host' || session.role === 'guest')) {
        return session;
      }
    }
  } catch {
    // fall through to memory
  }
  return memory.get(channelId) ?? null;
}

export function clearRoomSession(channelId: string): void {
  memory.delete(channelId);
  try {
    sessionStorage.removeItem(PREFIX + channelId);
  } catch {
    // nothing stored
  }
}

// Accepts a room id or anything that contains one, such as a pasted invite link.
export function extractChannelId(text: string): string | null {
  const match = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.exec(text);
  return match ? match[0].toLowerCase() : null;
}
