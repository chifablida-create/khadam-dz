import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { LanguageProvider } from './utils/i18n';

if (typeof window !== 'undefined') {
  try {
    const host = String(window.location.hostname || '');
    const isPreviewHost =
      host.includes('.run.app') || host === 'localhost' || host === '127.0.0.1';

    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => {
          for (const k of keys) {
            if (isPreviewHost || !k.includes('khadam-dz-pwa-v13')) {
              caches.delete(k).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }
    if ('serviceWorker' in navigator) {
      if (isPreviewHost) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => {
            for (const reg of regs) {
              reg.unregister().catch(() => {});
            }
          })
          .catch(() => {});
      } else {
        const rootScope = `${window.location.origin}/`;
        const registerAppSw = async () => {
          try {
            const regs = await navigator.serviceWorker.getRegistrations();
            for (const reg of regs) {
              // Only remove legacy non-root scope registrations (e.g. /khadam-dz/ or /assets/)
              if (reg.scope !== rootScope) {
                await reg.unregister().catch(() => {});
              }
            }
            const registration = await navigator.serviceWorker.register('/sw.js?v=20261207', {
              scope: '/',
              updateViaCache: 'none',
            });
            registration.update().catch(() => {});
          } catch {
            // ignore SW registration errors in restricted webviews
          }
        };

        if (document.readyState === 'complete') {
          void registerAppSw();
        } else {
          window.addEventListener('load', () => {
            void registerAppSw();
          });
        }
      }
    }
  } catch {
    // ignore cache cleanup errors
  }
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMsg: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, errorMsg: String(error?.message || error || 'Unknown error') };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-900 text-white text-center"
        >
          <div className="w-16 h-16 rounded-2xl bg-emerald-600 flex items-center justify-center text-3xl mb-4 shadow-lg">
            🛠️
          </div>
          <h1 className="text-xl font-black mb-2">خدّام ديزاد — Khadam DZ</h1>
          <p className="text-xs text-slate-300 mb-4 max-w-md">{this.state.errorMsg}</p>
          <button
            type="button"
            onClick={() => {
              window.location.reload();
            }}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm cursor-pointer"
          >
            إعادة تشغيل التطبيق الآن 🔄
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <RootErrorBoundary>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </RootErrorBoundary>
  );
}

setTimeout(() => {
  import('./supabase.js')
    .then(({ startSync }) => {
      startSync();
    })
    .catch(() => {
      // never block React mount if background sync init hits a WebView quirk
    });
}, 1500);
