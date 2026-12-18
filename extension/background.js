// Bookmarks MCP Bridge — service worker.
// Se connecte en WebSocket au serveur MCP local et exécute ses commandes
// sur l'API chrome.bookmarks. Aucune donnée ne quitte la machine.

const PORTS = [8765, 8766, 8767, 8768, 8769]; // un port par serveur MCP lancé
const RETRY_ALARM = "bookmarks-mcp-retry";
const KEEPALIVE_MS = 20000;

const sockets = new Map(); // port -> WebSocket

const handlers = {
  getTree: () => chrome.bookmarks.getTree(),
  create: (p) => chrome.bookmarks.create(p),
  move: (p) => chrome.bookmarks.move(p.id, { parentId: p.parentId, index: p.index }),
  update: (p) => chrome.bookmarks.update(p.id, p.changes),
  remove: (p) => chrome.bookmarks.remove(p.id),
  removeTree: (p) => chrome.bookmarks.removeTree(p.id),
};

function updateBadge() {
  const open = [...sockets.values()].filter((ws) => ws.readyState === WebSocket.OPEN).length;
  chrome.action.setBadgeText({ text: open ? "ON" : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#1a7f37" });
  chrome.action.setTitle({
    title: open
      ? `Bookmarks MCP Bridge — connecté (${open} serveur${open > 1 ? "s" : ""})`
      : "Bookmarks MCP Bridge — en attente d'un serveur MCP",
  });
}

function connect(port) {
  if (sockets.has(port)) return;
  let ws;
  try {
    ws = new WebSocket(`ws://127.0.0.1:${port}`);
  } catch (e) {
    return;
  }
  sockets.set(port, ws);

  ws.onopen = () => {
    ws.send(JSON.stringify({ type: "hello", version: chrome.runtime.getManifest().version }));
    updateBadge();
  };

  ws.onmessage = async (event) => {
    let msg;
    try {
      msg = JSON.parse(event.data);
    } catch (e) {
      return;
    }
    if (msg.id === undefined) return;
    const handler = handlers[msg.method];
    try {
      if (!handler) throw new Error(`Méthode inconnue : ${msg.method}`);
      const result = await handler(msg.params || {});
      ws.send(JSON.stringify({ id: msg.id, result: result === undefined ? null : result }));
    } catch (e) {
      ws.send(JSON.stringify({ id: msg.id, error: String((e && e.message) || e) }));
    }
  };

  ws.onclose = () => {
    if (sockets.get(port) === ws) sockets.delete(port);
    updateBadge();
  };
  ws.onerror = () => {}; // serveur non lancé sur ce port : on réessaiera
}

function connectAll() {
  PORTS.forEach(connect);
}

// Un message toutes les 20 s garde le service worker éveillé tant qu'un
// serveur est connecté ; sans serveur, il s'endort et l'alarme le réveille.
setInterval(() => {
  for (const ws of sockets.values()) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "ping" }));
  }
}, KEEPALIVE_MS);

chrome.alarms.create(RETRY_ALARM, { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === RETRY_ALARM) connectAll();
});
chrome.runtime.onStartup.addListener(connectAll);
chrome.runtime.onInstalled.addListener(connectAll);
chrome.action.onClicked.addListener(connectAll); // clic sur l'icône = reconnexion immédiate

connectAll();
updateBadge();
