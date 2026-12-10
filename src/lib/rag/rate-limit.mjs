// Limitation de débit en mémoire (fenêtre glissante par IP + plafond journalier global).
// Aucune adresse IP n'est écrite sur disque ni journalisée.

export function createRateLimiter({
  perIpPerHour = 20,
  dailyCap = 500,
  windowMs = 60 * 60 * 1000,
  now = () => Date.now(),
} = {}) {
  const byIp = new Map();
  let dayKey = "";
  let dayCount = 0;

  const currentDay = (t) => new Date(t).toISOString().slice(0, 10);

  return {
    check(ip) {
      const t = now();
      const day = currentDay(t);
      if (day !== dayKey) {
        dayKey = day;
        dayCount = 0;
      }
      if (dayCount >= dailyCap) {
        return {
          allowed: false,
          reason: "daily_cap",
          retryAfterSec: 3600,
          message:
            "Le quota journalier de l'assistant de cours est atteint pour aujourd'hui. Réessayez demain ou utilisez la recherche locale.",
        };
      }

      const key = ip || "unknown";
      const cutoff = t - windowMs;
      const hits = (byIp.get(key) ?? []).filter((ts) => ts > cutoff);
      if (hits.length >= perIpPerHour) {
        byIp.set(key, hits);
        const retryAfterSec = Math.max(1, Math.ceil((hits[0] + windowMs - t) / 1000));
        return {
          allowed: false,
          reason: "ip_limit",
          retryAfterSec,
          message: `Trop de requêtes sur la dernière heure. Patientez ${Math.ceil(retryAfterSec / 60)} min avant de réessayer.`,
        };
      }

      hits.push(t);
      byIp.set(key, hits);
      dayCount++;

      // Évite la croissance infinie de la Map en mémoire.
      if (byIp.size > 5000) {
        for (const [k, list] of byIp) {
          if (!list.some((ts) => ts > cutoff)) byIp.delete(k);
        }
      }

      return {
        allowed: true,
        remaining: perIpPerHour - hits.length,
        dailyRemaining: dailyCap - dayCount,
      };
    },
  };
}

/**
 * Lit l'adresse IP du client derrière Coolify/reverse proxy (`CARNET_TRUST_PROXY` sauts).
 */
export function clientIp(request, trustProxy = Number(process.env.CARNET_TRUST_PROXY ?? "1")) {
  const xff = request.headers.get("x-forwarded-for");
  if (xff && trustProxy > 0) {
    const parts = xff
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length) {
      return parts[Math.max(0, parts.length - trustProxy)];
    }
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}
