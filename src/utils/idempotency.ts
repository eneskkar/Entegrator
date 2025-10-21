import crypto from "crypto";
export function makeIdemKey(tenantId: string, channel: string, body: any) {
  const h = crypto.createHash("sha1").update(JSON.stringify({tenantId, channel, body})).digest("hex");
  return `${tenantId}:${channel}:${h}`;
}
