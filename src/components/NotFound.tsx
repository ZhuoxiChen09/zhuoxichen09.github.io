import { useLayoutEffect } from 'react';
import { Link } from 'react-router';
import { glyph, ui } from '../content';
import DotScatter from './DotScatter';

export default function NotFound() {
  useLayoutEffect(() => {
    // App updates existing address tags on navigation. Give them back
    // when leaving this page, and remove them again on history back.
    const canonical = document.querySelector('link[rel="canonical"]') ?? document.createElement('link');
    const url = document.querySelector('meta[property="og:url"]') ?? document.createElement('meta');
    const robots = document.querySelector('meta[name="robots"]') ?? document.createElement('meta');
    canonical.remove();
    url.remove();
    robots.setAttribute('name', 'robots');
    robots.setAttribute('content', 'noindex');
    document.head.append(robots);
    return () => {
      robots.remove();
      canonical.setAttribute('rel', 'canonical');
      url.setAttribute('property', 'og:url');
      document.head.append(canonical, url);
    };
  }, []);

  return (
    <section className="missing">
      <div className="frame">
        <DotScatter text={ui.code404} />
        <h1>{ui.missing}</h1>
        <p>{ui.missingBody}</p>
        <Link className="textlink" to="/#specimens">
          {ui.viewWork} {glyph.forward}
        </Link>
      </div>
    </section>
  );
}
