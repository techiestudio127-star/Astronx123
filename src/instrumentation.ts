/**
 * Next.js instrumentation hook - runs once when the server process boots
 * (dev + production). Starts the KrishiMitra auto-sync scheduler:
 *   - market prices from AGMARKNET every hour (stale-gated)
 *   - government schemes discovery every 24 hours (stale-gated)
 * so new mandi prices and newly announced schemes appear automatically
 * without anyone pressing a button.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { syncMarketPrices } = await import("@/lib/price-sync");
  const { syncSchemes } = await import("@/lib/scheme-sync");

  const PRICE_INTERVAL_MS = 60 * 60 * 1000; // every hour - keeps mandi prices fresh
  const SCHEME_INTERVAL_MS = 24 * 60 * 60 * 1000; // daily

  let running = false;

  async function runAll(): Promise<void> {
    if (running) return;
    running = true;
    try {
      const prices = await syncMarketPrices(false);
      console.log("[krishimitra-sync] prices:", prices.status, "-", prices.message);
    } catch (err) {
      console.error("[krishimitra-sync] price sync error:", (err as Error).message);
    }
    try {
      const schemes = await syncSchemes(false);
      console.log("[krishimitra-sync] schemes:", schemes.message);
    } catch (err) {
      console.error("[krishimitra-sync] scheme sync error:", (err as Error).message);
    } finally {
      running = false;
    }
  }

  // first run shortly after boot (give the server time to bind).
  // runAll() executes BOTH syncs each tick; each is internally stale-gated
  // (prices: 1 h fresh window, schemes: 24 h fresh window), so the hourly
  // timer effectively refreshes prices every hour and schemes once a day.
  setTimeout(() => {
    void runAll();
    const priceTimer = setInterval(() => void runAll(), PRICE_INTERVAL_MS);
    const schemeTimer = setInterval(() => void runAll(), SCHEME_INTERVAL_MS);
    // never hold the process open just for the timers
    priceTimer.unref?.();
    schemeTimer.unref?.();
  }, 12_000);
}
