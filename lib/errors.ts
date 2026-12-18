/**
 * Turn raw Convex / network / browser errors into short, useful messages.
 */
export function friendlyError(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  const raw =
    typeof err === "string"
      ? err
      : err instanceof Error
        ? err.message
        : err &&
            typeof err === "object" &&
            "message" in err &&
            typeof (err as { message: unknown }).message === "string"
          ? (err as { message: string }).message
          : "";

  const cleaned = raw
    .replace(/^\[CONVEX[^\]]*\]\s*/gi, "")
    .replace(/^Uncaught Error:\s*/i, "")
    .replace(/^Error:\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();

  const lower = cleaned.toLowerCase();

  if (
    /failed to fetch|networkerror|network request failed|load failed|fetch failed|econnrefused|enotfound/i.test(
      lower
    )
  ) {
    return "Can't reach the server. Check your internet connection and try again.";
  }

  if (/timed?\s*out|timeout|deadline/i.test(lower)) {
    return "That took too long. Please try again.";
  }

  if (/unauthorized|wrong password|incorrect password/i.test(lower)) {
    return "Wrong password or your session expired. Sign in again.";
  }

  if (/not configured|convex is not|next_public_convex/i.test(lower)) {
    return "Ticketing isn't connected yet. Please try again in a moment.";
  }

  if (/could not upload|upload failed|storage/i.test(lower)) {
    return "Couldn't upload your receipt. Try a smaller image or PDF (under 8MB).";
  }

  if (/order not found|ticket not found|not found/i.test(lower)) {
    return cleaned.includes("Order") || cleaned.includes("order")
      ? "We couldn't find that order."
      : cleaned.includes("Ticket") || cleaned.includes("ticket")
        ? "We couldn't find that ticket. Double-check the code."
        : cleaned || "We couldn't find that.";
  }

  if (/ticket not ready|confirm this order/i.test(lower)) {
    return "This ticket isn't ready yet. Confirm the payment first.";
  }

  if (/unknown ticket type/i.test(lower)) {
    return "That ticket type isn't available. Pick another option.";
  }

  if (/valid email|email is required/i.test(lower)) {
    return "Enter a valid email address so we can send your ticket.";
  }

  if (/name is required|guest name/i.test(lower)) {
    return "Enter the guest's full name.";
  }

  if (/phone is required|phone/i.test(lower) && /required|valid|short/i.test(lower)) {
    return "Enter a valid phone or WhatsApp number.";
  }

  if (/transfer reference/i.test(lower)) {
    return "Enter your transfer reference or the name you paid with.";
  }

  if (/server error|internal|unexpected/i.test(lower) && cleaned.length < 20) {
    return fallback;
  }

  // Prefer the cleaned server message when it's already human-readable
  if (cleaned && cleaned.length <= 160 && !/at\s+\w+\s+\(/.test(cleaned)) {
    return cleaned;
  }

  return fallback;
}

export function toastError(
  toast: { error: (message: string) => void },
  err: unknown,
  fallback?: string
) {
  toast.error(friendlyError(err, fallback));
}
