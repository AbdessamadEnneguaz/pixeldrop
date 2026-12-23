# Guide PixelDrop — PWA & APK Android (Capacitor)

Ce guide regroupe les commandes prêtes à copier-coller pour générer votre APK Android connecté à :
`https://pixeldrop-orcin.vercel.app/?orientation=portrait`

Compte Instagram : **@pixeldrop.wallpapers** (`pixeldrop.4k`)  
Lien APK Releases : `https://github.com/AbdessamadEnneguaz/pixeldrop/releases/latest/download/pixeldrop.apk`

---

## 1. Structure des fichiers ajoutés

- `public/manifest.json` — Manifest PWA dark mode portrait (`PixelDrop`, `display: standalone`, icônes PNG 192 / 512 / maskable).
- `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/apple-touch-icon.png` — Icônes PNG conformes Android & iOS.
- `public/pwa-sw.js` — Service Worker PWA propre (hors ligne + cache statique, sans toucher `/sw.js` Monetag).
- `public/sw.js` — Conservé **intact** pour Monetag (`3nbf4.com`, zoneId `12451762`).
- `public/version.json` — Manifest distant vérifié au lancement (`version`, `apkUrl`, `changelog`, `forceUpdate`).
- `capacitor.config.ts` — Configuration Capacitor Android (`com.pixeldrop.wallpapers`, URL live Vercel).
- `src/utils/appRuntime.ts` — Détection runtime (Capacitor / PWA standalone / navigateur), comparaison semver, config pub via `.env`.
- `src/hooks/usePWAInstall.ts` & `src/hooks/useOnlineStatus.ts` — Hooks d'installation PWA et état réseau.
- `src/components/PWAInstallButton.tsx` — Bouton d'installation in-app (+ guide Safari iOS).
- `src/components/OfflineIndicator.tsx` — Indicateur discret en mode hors ligne.
- `src/components/AppUpdateModal.tsx` — Modale de mise à jour automatique (`version.json`).
- `src/components/FloatingApkBadge.tsx` — Badge discret en bas à droite (se décale au-dessus du bouton *Top* au scroll, masqué dans l'app).
- `src/components/ApkDownloadModal.tsx` — Modale avec compte à rebours **7s** + emplacement pub configurable via env (`adsense` / `monetag` / `community`).
- `.github/workflows/android-release.yml` — Workflow GitHub Actions déclenché sur `push` de tag `v*`.

> **Note Service Worker (Monetag & PWA)** : Les navigateurs n'autorisent qu'un seul Service Worker actif par scope (`/`). `src/main.tsx` enregistre donc `/pwa-sw.js` (Vignette `n6wxm.com` et Direct Link `uplcm.com` restent 100% actifs). `/public/sw.js` est conservé tel quel pour ne rien casser côté fichiers hébergés Monetag. Si vous avez besoin des **notifications Push Monetag** en plus du cache PWA sur le scope `/`, vous pouvez ajouter `importScripts('https://3nbf4.com/act/files/service-worker.min.js?r=sw');` en fin de `public/pwa-sw.js` (avec `self.options = { domain: "3nbf4.com", zoneId: 12451762 }`).

---

## 2. Générer l'APK Android avec Capacitor (en local)

Prérequis : **Node.js 20+**, **Java 21 (JDK)**, et **Android Studio** (avec Android SDK).

```bash
# 1. Installer Capacitor dans le projet
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli

# 2. Builder la version web
npm run build

# 3. Ajouter la plateforme Android (utilise déjà capacitor.config.ts)
npx cap add android

# 4. Synchroniser les fichiers & plugins
npx cap sync android

# 5. Ouvrir dans Android Studio (pour tester ou générer le Signed APK)
npx cap open android
```

### Build APK Debug en ligne de commande (rapide pour tester)

```bash
cd android
./gradlew assembleDebug
# Fichier généré : android/app/build/outputs/apk/debug/app-debug.apk
```

### Générer une clé de signature Release (une seule fois)

```bash
keytool -genkey -v -keystore pixeldrop-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias pixeldrop
```

Puis encodez-la en base64 pour GitHub Actions Secrets :

```bash
# macOS / Linux
base64 -w 0 pixeldrop-release.jks
# (Sur macOS : base64 -i pixeldrop-release.jks | tr -d '\n')
```

Ajoutez ces 4 **Repository Secrets** dans GitHub (*Settings → Secrets and variables → Actions*) :
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS` (`pixeldrop`)
- `ANDROID_KEY_PASSWORD`

*(Si ces secrets ne sont pas définis, le workflow GitHub Actions génère automatiquement un APK debug `pixeldrop.apk` prêt à tester.)*

---

## 3. Publier une nouvelle version (Mise à jour automatique)

1. Modifiez `public/version.json` :
   ```json
   {
     "version": "1.1.0",
     "apkUrl": "https://github.com/AbdessamadEnneguaz/pixeldrop/releases/latest/download/pixeldrop.apk",
     "changelog": [
       "Amélioration des performances sur Android",
       "Nouveaux fonds d'écran AMOLED 4K"
     ],
     "forceUpdate": false,
     "releaseDate": "2026-12-30"
   }
   ```
2. Poussez sur `main` et créez un tag `v*` :
   ```bash
   git add .
   git commit -m "release: v1.1.0"
   git push origin main
   git tag v1.1.0
   git push origin v1.1.0
   ```
3. GitHub Actions build et attache automatiquement **`pixeldrop.apk`** à la Release.
4. Dès que Vercel redéploie `version.json`, tous les utilisateurs sur `v1.0.0` verront la modale de mise à jour au lancement !

*(Pour prévisualiser la modale dans le navigateur sans changer la version, ouvrez `https://pixeldrop-orcin.vercel.app/?checkUpdate=1`.)*

---

## 4. Variables d'environnement Vercel (Pub avant téléchargement APK)

Dans Vercel (*Project Settings → Environment Variables*), vous pouvez configurer :

| Variable | Exemple | Rôle |
|---|---|---|
| `VITE_APP_VERSION` | `1.0.0` | Version locale comparée à `/version.json` |
| `VITE_APK_DOWNLOAD_URL` | `https://github.com/AbdessamadEnneguaz/pixeldrop/releases/latest/download/pixeldrop.apk` | Lien direct vers la dernière release APK |
| `VITE_APK_AD_PROVIDER` | `monetag` / `adsense` / `community` | Format d'annonce affiché pendant les 7s |
| `VITE_ADSENSE_CLIENT` | `ca-pub-7012260166484402` | Requis si `VITE_APK_AD_PROVIDER=adsense` |
| `VITE_ADSENSE_SLOT` | `1234567890` | ID du bloc AdSense display |
| `VITE_MONETAG_DIRECT_LINK` | `https://uplcm.com/4/12452820` | Lien sponsorisé si `VITE_APK_AD_PROVIDER=monetag` |
