import { promises as dns } from "node:dns";
import { BlockList, isIP } from "node:net";

const blockList = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
] as const) {
  blockList.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fe80::", 10],
  ["fc00::", 7],
] as const) {
  blockList.addSubnet(network, prefix, "ipv6");
}

export const isBlockedAddress = (ip: string): boolean => {
  const family = isIP(ip);
  if (family === 0) return true;
  return blockList.check(ip, family === 4 ? "ipv4" : "ipv6");
};

type PublicHostResult =
  | { ok: true }
  | { ok: false; reason: "private-address" | "unresolvable" };

export const checkPublicHost = async (
  hostname: string,
): Promise<PublicHostResult> => {
  const host = hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) {
    return isBlockedAddress(host)
      ? { ok: false, reason: "private-address" }
      : { ok: true };
  }
  try {
    const addresses = await dns.lookup(host, { all: true, verbatim: true });
    if (addresses.length === 0) return { ok: false, reason: "unresolvable" };
    return addresses.some(({ address }) => isBlockedAddress(address))
      ? { ok: false, reason: "private-address" }
      : { ok: true };
  } catch {
    return { ok: false, reason: "unresolvable" };
  }
};
