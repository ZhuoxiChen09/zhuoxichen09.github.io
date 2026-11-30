// The archive and the portrait subscribe to the same browser frame.
const subscribers = new Map<number, FrameRequestCallback>();
let serial = 0;
let frame = 0;
export function nextFrame(callback: FrameRequestCallback) {
  const id = ++serial;
  subscribers.set(id, callback);
  if (!frame) frame = requestAnimationFrame((time) => {
    frame = 0;
    const batch = Array.from(subscribers.keys());
    for (const key of batch) {
      const run = subscribers.get(key);
      subscribers.delete(key);
      run?.(time);
    }
  });
  return id;
}
export function cancelFrame(id: number) {
  subscribers.delete(id);
  if (frame && !subscribers.size) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
}
