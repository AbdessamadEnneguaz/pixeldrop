import type { CapacitorConfig } from '@capacitor/cli';

/**
 * PixelDrop Capacitor Configuration
 * Points the Android WebView shell directly to the live Vercel portrait deployment.
 */
const config: CapacitorConfig = {
  appId: 'com.pixeldrop.wallpapers',
  appName: 'PixelDrop',
  webDir: 'dist',
  backgroundColor: '#140e09',
  server: {
    url: 'https://pixeldrop-orcin.vercel.app/?orientation=portrait',
    cleartext: false,
    androidScheme: 'https',
    allowNavigation: [
      'pixeldrop-orcin.vercel.app',
      'github.com',
      'objects.githubusercontent.com',
      'images.pexels.com',
      'images.unsplash.com',
      'i.pinimg.com',
      'pixabay.com',
      'cdn.pixabay.com',
      'w.wallhaven.cc',
      'th.wallhaven.cc',
    ],
  },
  android: {
    backgroundColor: '#140e09',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    adjustMarginsForEdgeToEdge: 'force',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#140e09',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#140e09',
      overlaysWebView: false,
    },
  },
};

export default config;
