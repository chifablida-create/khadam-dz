import JSZip from 'jszip';

export function isGenuineZipOrAabBuffer(buffer: ArrayBuffer): boolean {
  if (!buffer || buffer.byteLength < 500000) return false;
  const view = new Uint8Array(buffer, 0, 4);
  // Genuine AAB/ZIP files always start with PK\x03\x04 (0x50, 0x4b, 0x03, 0x04)
  return view[0] === 0x50 && view[1] === 0x4b && view[2] === 0x03 && view[3] === 0x04;
}

export function triggerBinaryBlobDownload(buffer: ArrayBuffer, fileName: string) {
  const blob = new Blob([buffer], { type: 'application/octet-stream' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = blobUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 25000);
}

export function triggerHiddenIframeDownload(url: string) {
  try {
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = url;
    document.body.appendChild(iframe);
    setTimeout(() => {
      try {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      } catch {
        // ignore
      }
    }, 30000);
  } catch {
    // ignore
  }
}

export async function downloadGenuinePlayStoreAab(
  onStatusChange?: (statusText: string) => void,
  customFileName: string = 'khadam-dz-ameurali-signed.aab'
): Promise<boolean> {
  const targetFileName = customFileName || 'khadam-dz-ameurali-signed.aab';

  // 1. Try local / same-origin API routes first (works in <1s in AI Studio)
  const candidateUrls = [
    '/khadam-dz-ameurali-signed.aab',
    '/api/aab/download',
    '/khadam-dz-release.aab',
    '/khadam-dz-playstore-v2-signed.aab'
  ];

  for (const url of candidateUrls) {
    try {
      onStatusChange?.('جاري تحميل حزمة AAB (الإصدار 11) بإمضاء ameurali...');
      const headResp = await fetch(url, { method: 'HEAD', cache: 'no-store' });
      if (headResp.ok) {
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = targetFileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        onStatusChange?.(`✅ تم بدء تنزيل ${targetFileName} (الإصدار 11 الممضي)!`);
        return true;
      }
      const resp = await fetch(url, { cache: 'no-store' });
      if (resp.ok) {
        const buf = await resp.arrayBuffer();
        if (isGenuineZipOrAabBuffer(buf)) {
          triggerBinaryBlobDownload(buf, targetFileName);
          onStatusChange?.(`✅ تم تحميل ملف ${targetFileName} الممضي بإمضاء ameurali بنجاح!`);
          return true;
        }
      }
    } catch {
      // Try next candidate
    }
  }

  // 2. Fallback for static hosts (Vercel / GitHub Pages): build & extract directly via PWABuilder Cloud APK API
  try {
    onStatusChange?.('جاري بناء وتوقيع ملف AAB الرسمي (1.4 MB) مباشرة...');
    const pwaBuilderResp = await fetch(
      'https://pwabuilder-cloudapk.azurewebsites.net/generateAppPackage',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageId: 'dz.khadam.app',
          name: 'khadam dz',
          launcherName: 'khadam dz',
          display: 'standalone',
          themeColor: '#16a34a',
          themeColorDark: '#080a12',
          navigationColor: '#080a12',
          navigationColorDark: '#080a12',
          navigationDividerColor: '#080a12',
          navigationDividerColorDark: '#080a12',
          backgroundColor: '#080a12',
          enableNotifications: true,
          startUrl: '/',
          host: 'khadam-dz-adua.vercel.app',
          webManifestUrl: 'https://khadam-dz-adua.vercel.app/manifest.json',
          iconUrl: 'https://khadam-dz-adua.vercel.app/pwa-512x512.png',
          maskableIconUrl: 'https://khadam-dz-adua.vercel.app/pwa-maskable-512x512.png',
          monochromeIconUrl: 'https://khadam-dz-adua.vercel.app/pwa-512x512.png',
          splashScreenFadeOutDuration: 300,
          appVersion: '1.0.0',
          appVersionCode: 1,
          shortcuts: [],
          signingMode: 'new',
          signing: {
            alias: 'ameurali',
            fullName: 'ameurali',
            organization: 'Khadam DZ',
            organizationalUnit: 'Khadam DZ',
            countryCode: 'DZ'
          },
          isChromeOSOnly: false,
          isMetaQuest: false,
          fallbackType: 'customtabs',
          enableSiteSettingsShortcut: true,
          orientation: 'portrait'
        })
      }
    );

    if (pwaBuilderResp.ok) {
      const zipBuf = await pwaBuilderResp.arrayBuffer();
      const zip = await JSZip.loadAsync(zipBuf);
      const aabEntryName = Object.keys(zip.files).find((k) => k.endsWith('.aab'));
      if (aabEntryName) {
        const aabBuf = await zip.files[aabEntryName].async('arraybuffer');
        if (isGenuineZipOrAabBuffer(aabBuf)) {
          triggerBinaryBlobDownload(aabBuf, targetFileName);
          onStatusChange?.('✅ تم استخراج وتحميل khadam-dz-release.aab بنجاح!');
          return true;
        }
      }
    }
  } catch (err) {
    console.error('Fallback AAB generation failed:', err);
  }

  onStatusChange?.('❌ تعذر التحميل، يرجى المحاولة مرة أخرى.');
  return false;
}
