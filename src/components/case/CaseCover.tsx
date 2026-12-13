import { useEffect, useRef } from 'react';
import { ui, type Specimen } from '../../content';
import { mediaFor } from '../Specimens';

export function CaseCover({item, index, motion}: {item: Specimen; index: number; motion: boolean}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const movie = useRef<HTMLVideoElement>(null);
  const media = mediaFor(item);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    let stopped = false;
    let observer: ResizeObserver | undefined;
    let scale = 0;
    // The artwork's layout width is its final width. Neither the mask nor
    // the transform used during the opening changes this measurement.
    const prepare = async () => {
      const [{drawCover}] = await Promise.all([
        import('../../lib/covers'),
        document.fonts.load('400 47px "Newsreader Variable"'),
        item.slug === 'syllabus-tasks' && document.fonts.load('500 28px "Geist Mono Variable"', '1234'),
      ]);
      if (stopped) return;
      const paint = () => {
        const pixels = Math.ceil(parseFloat(getComputedStyle(surface).width) * devicePixelRatio / 3) * 3;
        const next = motion ? pixels / 840 : 1;
        if (next > 0 && next !== scale) {
          drawCover(surface, item, next);
          scale = next;
        }
      };
      paint();
      if (motion) {
        observer = new ResizeObserver(paint);
        observer.observe(surface, 'devicePixelContentBoxSize' in ResizeObserverEntry.prototype
          ? {box:'device-pixel-content-box'} : undefined);
      }
    };
    void prepare();
    return () => { stopped = true; observer?.disconnect(); };
  }, [item, motion]);

  useEffect(() => {
    const video = movie.current;
    if (!video) return;
    let visible = false;
    const sync = () => {
      if (visible && !document.hidden) void video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio > 0;
      sync();
    }, {threshold: [0, .000001]});
    observer.observe(video);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      video.pause();
    };
  }, [motion, media.video]);

  const label = motion ? ui.coverCaption(index, item) : !media.video && item.schematic && ui.schematic;
  return (
    <figure className="case-cover">
      <div className={motion ? 'cover-window' : 'sleeve'} data-cover={item.slug} data-detail
        style={{backgroundColor:item.color[0], color:item.color[1]}}>
        <canvas ref={canvas} width="840" height="560" aria-hidden="true" />
        {motion && media.video ? (
          <video ref={movie} src={media.video} muted playsInline loop preload="metadata"
            poster={media.still} aria-hidden="true" />
        ) : !motion && media.still && <img src={media.still} alt="" />}
      </div>
      {label && <figcaption>{label}</figcaption>}
    </figure>
  );
}
