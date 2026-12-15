// IP клиента. Заголовок прокси (CF-Connecting-IP / X-Forwarded-For) учитывается ТОЛЬКО если
// соединение пришло от доверенного прокси (CDN / балансировщик). Иначе — адрес сокета.
import net from 'node:net';

const unmap = (ip) => (ip && ip.startsWith('::ffff:') && net.isIPv4(ip.slice(7)) ? ip.slice(7) : ip || '');

export function createClientIp({ trustedProxies = [], header = '' }) {
  const list = new net.BlockList();
  for (const item of trustedProxies) {
    const [ip, prefix] = item.split('/');
    const type = net.isIPv6(ip) ? 'ipv6' : 'ipv4';
    if (prefix !== undefined) list.addSubnet(ip, Number(prefix), type);
    else list.addAddress(ip, type);
  }
  const isTrusted = (ip) => {
    if (!ip || !net.isIP(ip)) return false;
    return list.check(ip, net.isIPv6(ip) ? 'ipv6' : 'ipv4');
  };

  return (req) => {
    const remote = unmap(req.socket.remoteAddress);
    if (!header || !isTrusted(remote)) return remote;
    const raw = req.headers[header];
    if (typeof raw !== 'string') return remote;
    if (header === 'x-forwarded-for') {
      // Идем справа налево, пропуская доверенные прокси: первый недоверенный адрес — клиент.
      const parts = raw.split(',').map((s) => unmap(s.trim()));
      for (let i = parts.length - 1; i >= 0; i--) {
        if (!net.isIP(parts[i])) return remote;
        if (!isTrusted(parts[i])) return parts[i];
      }
      return remote;
    }
    const ip = unmap(raw.trim());
    return net.isIP(ip) ? ip : remote;
  };
}
