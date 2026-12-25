'use client';
import { useEffect, useRef } from 'react';
import { analytics, analyticsId } from '../lib/analytics';
// One observer shared by every card on the page. Timers run only for visible cards.
const callbacks = new Map();
let observer;
function observe(node, callback) {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  if (!observer) observer = new IntersectionObserver(entries => entries.forEach(e => callbacks.get(e.target)?.(e.isIntersecting && e.intersectionRatio >= .5)), { threshold: [0, .5] });
  callbacks.set(node, callback); observer.observe(node);
  return () => { observer.unobserve(node); callbacks.delete(node); };
}
export default function AnalyticsExposure({ serviceId, contextId, children }) {
  const ref = useRef(null);
  useEffect(() => {
    let timer, visible = false, sent = false;
    const clear = () => { clearTimeout(timer); timer = null; };
    const check = () => {
      clear();
      if (visible && !sent && document.visibilityState === 'visible') timer = setTimeout(() => {
        sent = true; analytics()?.track(serviceId, 'search_impression', contextId);
        stop(); document.removeEventListener('visibilitychange', check);
      }, 1000);
    };
    const stop = observe(ref.current, value => { visible = value; check(); });
    document.addEventListener('visibilitychange', check);
    return () => { clear(); stop(); document.removeEventListener('visibilitychange', check); };
  }, [serviceId, contextId]);
  return <div ref={ref} style={{ height: '100%' }}>{children}</div>;
}
export function useProfileVisit(serviceId) {
  const last = useRef(null);
  useEffect(() => {
    const track = () => {
      if (serviceId && last.current !== serviceId && document.visibilityState === 'visible') {
        last.current = serviceId; analytics()?.track(serviceId, 'profile_visit', analyticsId());
      }
    };
    track(); document.addEventListener('visibilitychange', track);
    return () => document.removeEventListener('visibilitychange', track);
  }, [serviceId]);
}
