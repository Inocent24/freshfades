import { BlockList, isIP } from "node:net"

// Proxies between a visitor and this server: the host's private network and Cloudflare's edge.
// 100.64.0.0/10 is left out on purpose: phone carriers put visitors there.
const middle = new BlockList()
for (const [net, prefix] of [
    ["127.0.0.0", 8],
    ["10.0.0.0", 8],
    ["172.16.0.0", 12],
    ["192.168.0.0", 16],
    ["169.254.0.0", 16],
    ["173.245.48.0", 20],
    ["103.21.244.0", 22],
    ["103.22.200.0", 22],
    ["103.31.4.0", 22],
    ["141.101.64.0", 18],
    ["108.162.192.0", 18],
    ["190.93.240.0", 20],
    ["188.114.96.0", 20],
    ["197.234.240.0", 22],
    ["198.41.128.0", 17],
    ["162.158.0.0", 15],
    ["104.16.0.0", 13],
    ["104.24.0.0", 14],
    ["172.64.0.0", 13],
    ["131.0.72.0", 22],
] as const) {
    middle.addSubnet(net, prefix, "ipv4")
}
for (const [net, prefix] of [
    ["::1", 128],
    ["fc00::", 7],
    ["fe80::", 10],
    ["2400:cb00::", 32],
    ["2606:4700::", 32],
    ["2803:f800::", 32],
    ["2405:b500::", 32],
    ["2405:8100::", 32],
    ["2a06:98c0::", 29],
    ["2c0f:f248::", 32],
] as const) {
    middle.addSubnet(net, prefix, "ipv6")
}

// Inside the ranges above, but visitors' own traffic can leave from these.
const visitors = new BlockList()
visitors.addSubnet("104.28.0.0", 16, "ipv4")
visitors.addSubnet("2a06:98c0:3600::", 48, "ipv6")

function isMiddleServer(address: string): boolean {
    // BlockList matches ::ffff: mapped IPv4 against the IPv4 rules itself.
    const version = isIP(address)
    if (!version) return false
    const family = version === 4 ? "ipv4" : "ipv6"
    return middle.check(address, family) && !visitors.check(address, family)
}

/** Value for app.set("trust proxy"). The number of private hops varies, so they are recognised by address. */
export function trustProxy(hops: number) {
    if (hops === 0) return 0
    return (address: string, i: number) => i < hops || isMiddleServer(address)
}
