import { createClient } from "redis";

// Eine Verbindung pro Funktions-Instanz wiederverwenden (Fluid Compute).
let clientPromise = null;

export async function getRedis() {
  if (!process.env.REDIS_URL) return null;
  if (!clientPromise) {
    const client = createClient({ url: process.env.REDIS_URL });
    client.on("error", err => console.error("Redis-Fehler", err));
    clientPromise = client.connect().then(() => client).catch(err => { clientPromise = null; throw err; });
  }
  return clientPromise;
}

export const normKey = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8" } });
