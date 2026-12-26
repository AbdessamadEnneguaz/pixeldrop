/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CPAGRIP_PACK_URL?: string;
  readonly VITE_APP_VERSION?: string;
  readonly VITE_APK_DOWNLOAD_URL?: string;
  readonly VITE_APK_AD_PROVIDER?: string;
  readonly VITE_ADSENSE_CLIENT?: string;
  readonly VITE_ADSENSE_SLOT?: string;
  readonly VITE_MONETAG_DIRECT_LINK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
