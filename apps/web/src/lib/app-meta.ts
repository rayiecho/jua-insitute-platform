import type { Metadata, Viewport } from 'next';

/** The learning app's install details (manifest, home-screen icon), for its layouts only. */
export const APP_METADATA: Metadata = {
  manifest: '/app.webmanifest',
  appleWebApp: { capable: true, title: 'Jua', statusBarStyle: 'black-translucent' },
  // The bold gold app icon: in the browser tab, on the home screen and on iPhone.
  icons: {
    icon: [
      { url: '/app/app-icon-v2.svg', type: 'image/svg+xml' },
      { url: '/app/icon-192-v2.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/app/apple-touch-icon-v2.png',
  },
};
export const APP_VIEWPORT: Viewport = { themeColor: '#17140F', viewportFit: 'cover' };
