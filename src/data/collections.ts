import { DeviceMode, WallpaperCategory } from '../types';

export interface SeoCollection {
  slug: string;
  path: string;
  label: string;
  title: string;
  h1: string;
  description: string;
  introCopy: string;
  category: WallpaperCategory;
  deviceMode: DeviceMode;
  query: string;
  badge: string;
  lastmod: string;
}

export const SEO_COLLECTIONS: SeoCollection[] = [
  {
    slug: 'amoled-dark',
    path: '/wallpapers/amoled-dark',
    label: 'AMOLED Dark',
    title: 'AMOLED Dark & Deep Black Wallpapers – PixelDrop',
    h1: 'AMOLED Dark & Deep Black Wallpapers',
    description:
      'True black and moody dark minimalist wallpapers crafted for OLED smartphones and ultra-sharp desktop monitors.',
    introCopy:
      'Curated low-light photography, deep obsidian vistas, and dark minimalist compositions tailored for crisp contrast and OLED battery savings.',
    category: 'amoled',
    deviceMode: 'all',
    query: 'dark moody obsidian minimal night',
    badge: 'OLED Ready',
    lastmod: '2026-12-20',
  },
  {
    slug: 'wild-west-4k',
    path: '/wallpapers/wild-west-4k',
    label: 'Wild West & Desert',
    title: 'Wild West & Desert Canyon Wallpapers – PixelDrop',
    h1: 'Wild West & Desert Horizons',
    description:
      'Cinematic red-rock canyons, golden desert dunes, frontier ridges, and warm sunset horizons for PC and mobile screens.',
    introCopy:
      'Sweep across dramatic sandstone mesas, Monument Valley horizons, and warm dusk landscapes shot in wide panoramic clarity.',
    category: 'western',
    deviceMode: 'desktop',
    query: 'red rock desert canyon sunset horizon',
    badge: 'Featured Trail',
    lastmod: '2026-12-20',
  },
  {
    slug: 'minimalist-pc',
    path: '/wallpapers/minimalist-pc',
    label: 'Minimalist PC',
    title: 'Minimalist PC & Widescreen Desktop Wallpapers – PixelDrop',
    h1: 'Minimalist PC & Desktop Wallpapers',
    description:
      'Clean architectural geometry, calm horizons, and clutter-free widescreen wallpapers filtered strictly for landscape monitors.',
    introCopy:
      'Calm negative space, crisp Nordic architecture, and serene widescreen photography verified strictly in landscape orientation for desktop setups.',
    category: 'minimalist',
    deviceMode: 'desktop',
    query: 'minimalist architecture calm horizon clean',
    badge: 'Strict Landscape',
    lastmod: '2026-12-20',
  },
  {
    slug: 'nature-landscape',
    path: '/wallpapers/nature-landscape',
    label: 'Nature Landscapes',
    title: 'Nature & Alpine Mountain Landscape Wallpapers – PixelDrop',
    h1: 'Nature & Alpine Landscapes',
    description:
      'Misty mountain peaks, emerald alpine lakes, coastal cliffs, and serene forest trails in widescreen desktop clarity.',
    introCopy:
      'Handpicked outdoor scenes across dramatic peaks, misty pine valleys, and calm sunrise coastlines.',
    category: 'nature',
    deviceMode: 'desktop',
    query: 'alpine mountain lake forest sunrise',
    badge: 'Widescreen',
    lastmod: '2026-12-20',
  },
  {
    slug: 'anime-phone',
    path: '/wallpapers/anime-phone',
    label: 'Anime Phone',
    title: 'Anime Scenery & Vertical Phone Wallpapers – PixelDrop',
    h1: 'Anime Scenery for Phone',
    description:
      'Atmospheric anime skies, twilight Tokyo streets, and vertical concept art strictly framed for iPhone and Android screens.',
    introCopy:
      'Portrait-framed illustrated horizons, cherry blossom dusk scenes, and vivid sky art sized for vertical phone locks.',
    category: 'anime',
    deviceMode: 'phone',
    query: 'anime scenery sunset sky japan',
    badge: 'Strict Portrait',
    lastmod: '2026-12-20',
  },
  {
    slug: 'supercars-4k',
    path: '/wallpapers/supercars-4k',
    label: 'Supercars',
    title: 'Supercar & Automotive Desktop Wallpapers – PixelDrop',
    h1: 'Supercar & Automotive Studio',
    description:
      'Sleek sports cars, Porsche studio shots, and dramatic automotive road photography in crisp landscape resolution.',
    introCopy:
      'Moody night rollers, winding alpine passes, and clean studio angles showcasing iconic performance machines.',
    category: 'cars',
    deviceMode: 'desktop',
    query: 'porsche supercar dark studio mountain road',
    badge: 'Desktop & PC',
    lastmod: '2026-12-20',
  },
  {
    slug: 'space-galaxy',
    path: '/wallpapers/space-galaxy',
    label: 'Space & Galaxy',
    title: 'Deep Space, Nebula & Galaxy Wallpapers – PixelDrop',
    h1: 'Deep Space & Galaxy Horizons',
    description:
      'Starfields, Milky Way nights, distant nebulae, and cosmic planetary vistas for desktop and mobile displays.',
    introCopy:
      'Explore glowing nebula dust clouds, crisp Milky Way arches over dark silhouettes, and deep-space telescope photography.',
    category: 'space',
    deviceMode: 'all',
    query: 'milky way nebula galaxy night sky stars',
    badge: 'Cosmos',
    lastmod: '2026-12-20',
  },
  {
    slug: 'cyberpunk-neon',
    path: '/wallpapers/cyberpunk-neon',
    label: 'Cyberpunk Neon',
    title: 'Cyberpunk Neon City Night Wallpapers – PixelDrop',
    h1: 'Cyberpunk & Neon Nightscapes',
    description:
      'Rain-slicked futuristic alleys, glowing neon skylines, and synthwave cityscapes for moody setups.',
    introCopy:
      'Electric Tokyo rain reflections, violet-amber skyline glow, and atmospheric sci-fi environments.',
    category: 'cyberpunk',
    deviceMode: 'desktop',
    query: 'neon tokyo rain night skyline futuristic',
    badge: 'Neon Night',
    lastmod: '2026-12-20',
  },
];

export function getCollectionBySlug(slug: string): SeoCollection | undefined {
  const normalized = slug.toLowerCase().trim();
  return SEO_COLLECTIONS.find((c) => c.slug === normalized);
}

export function getCollectionByPath(pathname: string): SeoCollection | undefined {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  const match = clean.match(/^\/wallpapers\/([a-z0-9-]+)$/);
  if (!match) return undefined;
  return getCollectionBySlug(match[1]);
}
