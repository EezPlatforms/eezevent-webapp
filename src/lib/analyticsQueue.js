// IDs identify analytics events only; they are not authentication credentials.
export const analyticsId = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
  const n = Math.floor(Math.random() * 16);
  return (c === 'x' ? n : (n & 3) | 8).toString(16);
});

export function createAnalyticsQueue({ send, visitor, platform, active = () => true }) {
  let queue = [], timer = null, sending = false, failures = 0;
  const seen = new Set();
  const schedule = () => {
    if (!timer && queue.length && active()) timer = setTimeout(() => { timer = null; flush(); }, Math.min(60000, 10000 * 2 ** failures));
  };
  async function flush({ force = false } = {}) {
    if (sending || !queue.length || (!force && !active())) return;
    sending = true;
    const batch = queue.slice(0, 20);
    try {
      await send({ visitor_id: await visitor(), platform, events: batch });
      queue = queue.filter(e => !batch.some(b => b.event_id === e.event_id));
      failures = 0;
    } catch {
      failures++;
      if (failures >= 3) { queue = queue.filter(e => !batch.some(b => b.event_id === e.event_id)); failures = 0; }
    } finally { sending = false; schedule(); }
  }
  return {
    track(serviceId, kind, contextId) {
      if (!Number.isInteger(Number(serviceId)) || Number(serviceId) <= 0 || !active()) return;
      const key = `${contextId}:${kind}:${serviceId}`;
      if (seen.has(key)) return;
      seen.add(key);
      if (seen.size > 2000) seen.delete(seen.values().next().value);
      if (queue.length >= 200) queue.shift();
      queue.push({ event_id: analyticsId(), service_id: Number(serviceId), kind, context_id: contextId, occurred_at: new Date().toISOString() });
      if (queue.length >= 20) void flush(); else schedule();
    },
    flush,
    pause() { clearTimeout(timer); timer = null; },
    resume: schedule,
  };
}

// A single timer for all visible cards. Backgrounding resets dwell time, not deduplication.
export function createExposureTracker({ onExposure, delay = 1000, now = Date.now }) {
  let context, timer, visible = new Map(), seen = new Set();
  const cancel = () => { clearTimeout(timer); timer = null; };
  const schedule = () => {
    cancel();
    if (!visible.size) return;
    const remaining = Math.max(0, Math.min(...visible.values()) + delay - now());
    timer = setTimeout(() => {
      for (const [id, started] of visible) {
        if (now() - started >= delay) {
          visible.delete(id); seen.add(id); onExposure(id, context);
        }
      }
      schedule();
    }, remaining);
  };
  return {
    update(ids, active, nextContext) {
      if (nextContext !== context) { context = nextContext; seen = new Set(); visible.clear(); }
      if (!active) { visible.clear(); cancel(); return; }
      const next = new Set(ids);
      for (const id of visible.keys()) if (!next.has(id)) visible.delete(id);
      for (const id of next) if (!seen.has(id) && !visible.has(id)) visible.set(id, now());
      schedule();
    },
    pause() { visible.clear(); cancel(); },
  };
}
