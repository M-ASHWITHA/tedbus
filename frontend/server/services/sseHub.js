// "Real-time" in-app updates.
// A browser opens one long-lived connection (Server-Sent Events) and we push every new
// notification through it the moment it is created. No page refresh needed.

const clients = new Map(); // userId -> Set of open responses

exports.add = (userId, res) => {
  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId).add(res);
};

exports.remove = (userId, res) => {
  const set = clients.get(userId);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) clients.delete(userId);
};

exports.send = (userId, payload) => {
  const set = clients.get(String(userId));
  if (!set) return 0;
  for (const res of set) {
    res.write(`event: notification\ndata: ${JSON.stringify(payload)}\n\n`);
  }
  return set.size;
};

// A small "ping" every 25 seconds keeps the connection from being closed by the hosting service
setInterval(() => {
  for (const set of clients.values()) for (const res of set) res.write(': ping\n\n');
}, 25000).unref();
