// Default URLs for search and conversation modes
const FLOWISE_SEARCH_URL = process.env.EXPO_PUBLIC_FLOWISE_SEARCH_URL?.trim();
const FLOWISE_CONVERSATION_URL = process.env.EXPO_PUBLIC_FLOWISE_CONVERSATION_URL?.trim();
export const flowiseEnabled = Boolean(FLOWISE_SEARCH_URL && FLOWISE_CONVERSATION_URL);
const RAW_TIMEOUT = Number.parseInt(
  process.env.EXPO_PUBLIC_FLOWISE_TIMEOUT_MS ?? "",
  10,
);
const DEFAULT_TIMEOUT_MS = Number.isFinite(RAW_TIMEOUT)
  ? Math.max(RAW_TIMEOUT, 10000)
  : 60000;
const HEALTH_TIMEOUT_MS = 5000;
const RETRY_ATTEMPTS = 1;
const RETRY_MIN_DELAY_MS = 600;
const RETRY_MAX_DELAY_MS = 1400;

// Flowise configuration loaded (logging disabled to reduce noise)

function createSafeUrl(url) {
  try {
    return new URL(url);
  } catch (_error) {
    return null;
  }
}

function jitterDelay() {
  return Math.floor(
    RETRY_MIN_DELAY_MS +
      Math.random() * (RETRY_MAX_DELAY_MS - RETRY_MIN_DELAY_MS),
  );
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function probeHealth(resolvedUrl, signal) {
  const parsed = createSafeUrl(resolvedUrl);
  if (!parsed) return true;
  const healthUrl = new URL(
    "/api/v1/ping",
    `${parsed.protocol}//${parsed.host}`,
  );

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
  const linkedSignal = controller.signal;

  let externalAbortHandler;
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      externalAbortHandler = () => controller.abort();
      signal.addEventListener("abort", externalAbortHandler, { once: true });
    }
  }

  const cleanup = () => {
    clearTimeout(timeoutId);
    if (signal && externalAbortHandler) {
      signal.removeEventListener("abort", externalAbortHandler);
    }
  };

  try {
    const res = await fetch(healthUrl.toString(), {
      method: "HEAD",
      signal: linkedSignal,
    });
    return !!res;
  } catch (error) {
    cleanup();
    if (error?.name === "AbortError") {
      throw error;
    }
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log("[flowise] health check failed:", error?.message || error);
    }
    return false;
  } finally {
    cleanup();
  }
}

// Sends a single-turn message. Returns parsed JSON or string.
export async function sendToFlowise(question, options = {}) {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal: externalSignal,
    chatId,
    sessionId,
    overrideConfig,
    chatMode = "search", // "search" or "conversation"
  } = options;
  // Select URL based on chat mode
  const resolvedUrl = chatMode === "conversation" ? FLOWISE_CONVERSATION_URL : FLOWISE_SEARCH_URL;
  if (!flowiseEnabled) {
    throw new Error("Flowise is disabled. Configure both prediction URLs to enable it.");
  }
  const parsedUrl = createSafeUrl(resolvedUrl);
  const logLabel = "[flowise] request";
  const requestStart = Date.now();

  // Request logging disabled to reduce noise

  const headers = { "Content-Type": "application/json" };

  const controller = new AbortController();
  const timers = [];
  let timeoutTriggered = false;
  let cleaned = false;
  let externalAbortHandler;

  const cleanupTimers = () => {
    if (cleaned) return;
    cleaned = true;
    timers.forEach(clearTimeout);
    if (externalSignal && externalAbortHandler) {
      externalSignal.removeEventListener("abort", externalAbortHandler);
    }
  };

  const timeoutId = setTimeout(() => {
    timeoutTriggered = true;
    controller.abort();
  }, timeoutMs);
  timers.push(timeoutId);

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalAbortHandler = () => controller.abort();
      externalSignal.addEventListener("abort", externalAbortHandler, {
        once: true,
      });
    }
  }

  if (__DEV__) {
    const preview = typeof question === "string" ? question.slice(0, 120) : "";
    // eslint-disable-next-line no-console
    console.log("[flowise] POST", resolvedUrl, "question:", preview);
  }

  let reachable = true;
  try {
    reachable = await probeHealth(resolvedUrl, controller.signal);
  } catch (error) {
    cleanupTimers();
    if (timeoutTriggered) {
      throw new Error(
        `Flowise request timed out after ${Math.round(timeoutMs / 1000)} seconds.`,
      );
    }
    if (error?.name === "AbortError") {
      throw new Error("Flowise request was cancelled.");
    }
    reachable = false;
  }

  if (!reachable) {
    cleanupTimers();
    throw new Error(
      "Unable to reach the Flowise service. Please check your connection and try again.",
    );
  }

  let res;
  let lastError = null;
  try {
    for (let attempt = 0; attempt <= RETRY_ATTEMPTS; attempt += 1) {
      const attemptStart = Date.now();
      try {
        // Compose request body with optional session handling for Flowise
        const session = sessionId || chatId || undefined;
        const body = {
          question,
        };
        if (session) {
          body.chatId = session;
          body.overrideConfig = { ...(overrideConfig || {}), sessionId: session };
        } else if (overrideConfig) {
          body.overrideConfig = { ...overrideConfig };
        }

        res = await fetch(resolvedUrl, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        lastError = null;
        break;
      } catch (error) {
        lastError = error;
        const aborted = error?.name === "AbortError";
        if (aborted || attempt === RETRY_ATTEMPTS) {
          throw error;
        }
        await sleep(jitterDelay());
      }
    }
  } catch (error) {
    cleanupTimers();
    if (timeoutTriggered) {
      throw new Error(
        `Flowise request timed out after ${Math.round(timeoutMs / 1000)} seconds.`,
      );
    }
    if (error?.name === "AbortError") {
      throw new Error("Flowise request was cancelled.");
    }
    throw lastError || error;
  } finally {
    cleanupTimers();
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    /* ignore parse error */
  }

  if (!res.ok) {
    const msg = json?.message || res.statusText || `HTTP_${res.status}`;
    throw new Error(`Flowise error: ${msg}`);
  }

  if (typeof json === "string") return json;
  if (json?.text) return json.text;
  if (json?.answer) return json.answer;
  if (json?.result) return json.result;
  return json;
}
