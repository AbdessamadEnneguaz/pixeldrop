export type WallpaperCategory = 
  | 'all'
  | 'trending'
  | 'anime'
  | 'fantasy'
  | 'cyberpunk'
  | 'nature'
  | 'minimalist'
  | 'tech'
  | 'abstract'
  | 'dark'
  | 'space'
  | 'city'
  | 'amoled'
  | 'cars'
  | 'bikes'
  | 'samurai'
  | 'western';

export type WallpaperOrientation = 'all' | 'landscape' | 'portrait' | 'square';

export type DetectedDeviceType = 'phone' | 'tablet' | 'desktop';

export type DeviceMode = 'all' | 'desktop' | 'phone' | 'tablet';

export type WallpaperSourceFilter = 'all' | 'pinterest';

// Pexels API Color Parameter Palette options (supported officially by Pexels API search endpoint)
export type PexelsColorPalette =
  | 'all'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'turquoise'
  | 'blue'
  | 'violet'
  | 'pink'
  | 'brown'
  | 'black'
  | 'gray'
  | 'white'
  | string; // Allows custom hex codes e.g. '#06b6d4' or '06b6d4'

// Pexels API Size / Resolution Parameter options
// 'large' = 24MP+ (4K Ultra HD & 8K), 'medium' = 12MP-24MP (2K QHD), 'small' = 4MP-12MP (1080p Full HD)
export type PexelsResolutionRange = 'all' | 'large' | 'medium' | 'small';

export interface PexelsFilterOptions {
  color?: PexelsColorPalette;
  size?: PexelsResolutionRange;
  orientation?: WallpaperOrientation;
}

export interface PexelsPhotoSrc {
  original: string;
  large2x: string;
  large: string;
  medium: string;
  small: string;
  portrait: string;
  landscape: string;
  tiny: string;
}

export interface NormalizedWallpaper {
  id: string;
  url: string; // High-res download link
  thumbnail: string; // Preview image
  source: 'pexels' | 'wallhaven' | 'unsplash' | 'pixabay' | 'Pinterest';
  photographer?: string;
  title?: string;
  authorName?: string;
  authorProfile?: string;
  width?: number;
  height?: number;
  category?: WallpaperCategory;
  orientation?: 'landscape' | 'portrait' | 'square';
}

export interface UnifiedWallpaperItem {
  id: string;
  imageUrl: string;
  authorName: string;
  authorProfile: string;
  width: number;
  height: number;
  source: 'pexels' | 'wallhaven' | 'unsplash' | 'pixabay' | 'Pinterest';
}

export interface Wallpaper {
  id: string;
  url?: string; // High-res download link
  thumbnail?: string; // Preview image
  imageUrl?: string;
  authorProfile?: string;
  title: string;
  category: WallpaperCategory;
  fullUrl: string;
  thumbUrl: string;
  authorName: string;
  authorLink?: string;
  photographerId?: number;
  width: number;
  height: number;
  tags: string[];
  description: string;
  source: 'pexels' | 'wallhaven' | 'pixabay' | 'unsplash' | 'Pinterest' | 'curated' | 'waifupics';
  views: number;
  downloads: number;
  likes: number;
  orientation: 'landscape' | 'portrait' | 'square';
  color?: string;
  rawSrc?: PexelsPhotoSrc;
}

export type DownloadResolution = 
  | 'screen'    // Auto-detected exact user screen size (cover crop)
  | 'desktop'   // 16:9 (3840x2160)
  | 'mobile'    // Phone HD (<= 1920px safe JPEG)
  | 'tablet'    // 4:3 (2048x1536)
  | 'fhd'       // Full HD 1080p (<= 1920px)
  | 'qhd'       // QHD 2K (<= 2560px)
  | '4k'        // 3840x2160
  | 'original'; // Native 4K/Master size

export interface GradientConfig {
  id: string;
  name: string;
  color1: string;
  color2: string;
  color3?: string;
  angle: number;
  type: 'linear' | 'radial';
  category?: string;
}

export interface ConsentSettings {
  hasConsented: boolean;
  necessary: boolean;
  analytics: boolean;
  marketing: boolean; // For AdSense personalized ads
  doNotSellCCPA: boolean;
  timestamp?: number;
}
