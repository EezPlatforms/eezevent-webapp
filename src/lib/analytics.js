import { analyticsId, createAnalyticsQueue } from './analyticsQueue';
import { sendAnalyticsEvents, getAnalyticsVisitorId } from './api';
export { analyticsId };
let client;
export function analytics() {
  if (client || typeof window === 'undefined') return client;
  client = createAnalyticsQueue({ send: sendAnalyticsEvents, platform: 'web', active: () => document.visibilityState === 'visible', visitor: async () => getAnalyticsVisitorId() });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') client.resume();
    else { void client.flush({ force: true }); client.pause(); }
  });
  window.addEventListener('pagehide', () => { void client.flush({ force: true }); client.pause(); });
  return client;
}
