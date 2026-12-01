// The ending is optional. The poster remains the source until decoded footage
// exists. Cutting the exact final frame to its alpha mask preserves registration.
export function letterPlayback(section: HTMLElement) {
  const video = section.querySelector('video');
  let requested = false,
    starting = false,
    failed = false;
  let held: HTMLCanvasElement | undefined;
  const load = async (url: string) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  };
  async function prepare() {
    if (!video) return;
    requested = true;
    try {
      const [frame, cut] = await Promise.all([
        load(video.dataset.last!),
        load(video.dataset.cut!),
      ]);
      if (!section.isConnected) return;
      const composite = document.createElement('canvas');
      composite.width = frame.naturalWidth;
      composite.height = frame.naturalHeight;
      const ctx = composite.getContext('2d')!;
      ctx.drawImage(frame, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(cut, 0, 0, composite.width, composite.height);
      held = composite;
      video.src = video.dataset.src!;
    } catch {
      failed = true;
    }
  }
  function show(shot: 'still' | 'playing' | 'held') {
    if (section.dataset.shot !== shot) section.dataset.shot = shot;
  }
  function pause() {
    if (video && !video.paused) video.pause();
  }
  return {
    pause,
    source(visible: boolean): HTMLCanvasElement | HTMLVideoElement | undefined {
      if (!video || failed || video.error || !visible || document.hidden) {
        pause();
        show('still');
        return;
      }
      if (!requested) void prepare();
      if (!held) return;
      if (video.ended) {
        show('held');
        return held;
      }
      if (video.paused && !starting) {
        starting = true;
        void video
          .play()
          .catch((e: DOMException) => {
            if (e.name !== 'AbortError') failed = true;
          })
          .finally(() => {
            starting = false;
          });
      }
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        show('playing');
        return video;
      }
    },
  };
}
