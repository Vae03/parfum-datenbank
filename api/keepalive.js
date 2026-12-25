import { handleSchedule } from "@vercel/schedules";
import { getRedis } from "../lib/redis.js";

// Redis löscht kostenlose Datenbanken, die länger niemand benutzt. Deshalb schreibt der
// tägliche Zeitplan aus vercel.json einen Zeitstempel. Nicht öffentlich aufrufbar.
export const POST = handleSchedule(async () => {
  const redis = await getRedis();
  if (!redis) throw new Error("REDIS_URL fehlt");
  await redis.set("keepalive", new Date().toISOString());
  console.log("keepalive", await redis.get("keepalive"));
});
