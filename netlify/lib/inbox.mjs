// Customer emails shown in the desk ("Email inbox"). Blobs store "emails": mail/<time>-<id>, last/<sender> (last automatic reply).
import { getStore } from "@netlify/blobs";
import { emailKey } from "./session.mjs";

export const inboxStore = () => getStore({ name: "emails", consistency: "strong" });
export const autoOn = async (ls) => ((await ls.get("config/email-auto", { type: "json" })) || {}).on !== false;
export async function allMail(limit = 150) {
  const s = inboxStore(), { blobs } = await s.list({ prefix: "mail/" });
  const keys = blobs.map((b) => b.key).sort().reverse().slice(0, limit);
  return (await Promise.all(keys.map(async (key) => { const m = await s.get(key, { type: "json" }); return m && { ...m, key }; }))).filter(Boolean);
}
/** One automatic reply per sender every 12 hours, so two robots can never email each other in a loop. */
export async function repliedLately(sender) { return Date.now() - Number((await inboxStore().get("last/" + emailKey(sender))) || 0) < 12 * 3600_000; }
export const markReplied = (sender) => inboxStore().set("last/" + emailKey(sender), String(Date.now()));
