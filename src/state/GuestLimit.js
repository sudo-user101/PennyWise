let Async;
try {
  Async = require('@react-native-async-storage/async-storage').default;
} catch (e) {
  Async = {
    getItem: async () => null,
    setItem: async () => {},
    removeItem: async () => {},
  };
}

const KEY = '@pennywise/guest_chat_count.v1';
export const MAX_GUEST_MESSAGES = 3;
let memCount = 0;

function normalize(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(MAX_GUEST_MESSAGES, Math.floor(n));
}

export async function getGuestCount() {
  try {
    const raw = await Async.getItem(KEY);
    if (raw == null) return memCount;
    const normalized = normalize(raw);
    memCount = normalized;
    return normalized;
  } catch {
    memCount = 0;
    return 0;
  }
}

export async function incrementGuestCount() {
  const current = await getGuestCount();
  const next = normalize(current + 1);
  memCount = next;
  try {
    await Async.setItem(KEY, String(next));
  } catch {
    // ignore persistence errors; rely on in-memory fallback
  }
  return next;
}

export async function resetGuestCount() {
  memCount = 0;
  try {
    await Async.removeItem(KEY);
  } catch {
    // ignore
  }
}
