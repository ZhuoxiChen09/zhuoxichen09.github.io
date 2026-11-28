import type { APIRoute } from 'astro';
import { sitePath } from '../lib/paths';

export const GET: APIRoute = ({ site }) => {
  const routes = ['', 'work/midi-audio-music-classification/', 'work/imagej-intensity-tool/'];
  const entries = routes.map(path => '<url><loc>' + new URL(sitePath(path), site).href + '</loc></url>');
  return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + entries.join('') + '</urlset>', { headers: { 'Content-Type': 'application/xml' } });
};
