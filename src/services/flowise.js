const FLOWISE_URL =
  process.env.EXPO_PUBLIC_FLOWISE_URL ||
  "https://flowise.cybernetlabs.co.za/api/v1/prediction/5c50d855-d2c4-4496-90c6-4b3a21590bc7";

const FLOWISE_KEY = process.env.EXPO_PUBLIC_FLOWISE_API_KEY || null;

// Sends a single-turn message. Returns parsed JSON or string.
export async function sendToFlowise(question) {
  const headers = { "Content-Type": "application/json" };
  if (FLOWISE_KEY) headers.Authorization = `Bearer ${FLOWISE_KEY}`;

  const res = await fetch(FLOWISE_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ question }),
  });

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
