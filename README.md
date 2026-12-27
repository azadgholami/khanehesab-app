name: Android build

on:
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    env:
      KS_B64: ${{ secrets.KEYSTORE_BASE64 }}
      KS_PASS: ${{ secrets.KEYSTORE_PASSWORD }}
      KS_ALIAS: ${{ secrets.KEY_ALIAS }}
      KS_KEYPASS: ${{ secrets.KEY_PASSWORD }}
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22

      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 21

      - name: Install
        run: npm install

      - name: Build web
        run: |
          rm -rf www
          mkdir www
          cp index.html privacy.html manifest.json icon-192.png icon-512.png www/

      - name: Add Android project
        run: npx cap add android

      - name: Decode keystore (only when secrets exist)
        if: env.KS_B64 != ''
        run: |
          echo "$KS_B64" | base64 -d > "$RUNNER_TEMP/release.jks"
          echo "KS_FILE=$RUNNER_TEMP/release.jks" >> "$GITHUB_ENV"

      - name: Patch Android project
        run: |
          node - <<'JS'
          const fs = require('fs');
          const f = 'android/app/build.gradle';
          let g = fs.readFileSync(f, 'utf8');
          const code = process.env.GITHUB_RUN_NUMBER || '1';
          g = g.replace(/versionCode\s+\d+/, 'versionCode ' + code).replace(/versionName\s+"[^"]*"/, 'versionName "1.0.' + code + '"');
          if (process.env.KS_FILE) {
            g += "\nandroid {\n  signingConfigs {\n    release {\n      storeFile file(System.getenv('KS_FILE'))\n      storePassword System.getenv('KS_PASS')\n      keyAlias System.getenv('KS_ALIAS')\n      keyPassword System.getenv('KS_KEYPASS')\n    }\n  }\n  buildTypes {\n    release {\n      signingConfig signingConfigs.release\n    }\n  }\n}\n";
          }
          fs.writeFileSync(f, g);
          console.log('patched build ' + code);
          JS

      - name: Generate icons and splash (only if the 5 images are in the repo root)
        if: hashFiles('icon-only.png') != ''
        run: |
          mkdir -p assets
          cp icon-only.png icon-foreground.png icon-background.png splash.png splash-dark.png assets/
          npx capacitor-assets generate --android

      - name: Sync
        run: npx cap sync android

      - name: Build debug APK
        working-directory: android
        run: ./gradlew assembleDebug

      - name: Build signed release (AAB + APK)
        if: env.KS_B64 != ''
        working-directory: android
        run: ./gradlew bundleRelease assembleRelease

      - uses: actions/upload-artifact@v4
        with:
          name: khanehesab-debug-apk
          path: android/app/build/outputs/apk/debug/*.apk

      - uses: actions/upload-artifact@v4
        if: env.KS_B64 != ''
        with:
          name: khanehesab-release
          path: |
            android/app/build/outputs/bundle/release/*.aab
            android/app/build/outputs/apk/release/*.apk
