const RETAILER_FALLBACK = "Retailer";

function makeTitleCase(value) {
  return value
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function prettyRetailer(retailer, url) {
  const cleaned = typeof retailer === "string" ? retailer.trim() : "";
  if (cleaned) {
    return cleaned;
  }

  const link = typeof url === "string" ? url.trim() : "";
  if (!link) {
    return RETAILER_FALLBACK;
  }

  try {
    const host = new URL(link).hostname.toLowerCase().replace(/^www\./, "");
    if (!host) {
      return RETAILER_FALLBACK;
    }

    if (host.includes("takealot")) return "Takealot";
    if (host.includes("amazon"))
      return host.endsWith(".co.za") ? "Amazon.co.za" : "Amazon";
    if (host.includes("evetech")) return "Evetech";
    if (host.includes("ebay")) return "eBay";

    const primary = host.split(".")[0]?.replace(/[-_]/g, " ") || "";
    if (primary) {
      return makeTitleCase(primary);
    }
    return host;
  } catch (_error) {
    return RETAILER_FALLBACK;
  }
}
