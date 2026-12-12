import type { Metadata, Viewport } from 'next';

/** The learning app's install details (manifest, home-screen icon), for its layouts only. */
export const APP_METADATA: Metadata = {
  manifest: '/app.webmanifest',
  appleWebApp: { capable: true, title: 'Jua', statusBarStyle: 'black-translucent' },
  icons: { apple: '/app/apple-touch-icon.png' },
};
export const APP_VIEWPORT: Viewport = { themeColor: '#17140F', viewportFit: 'cover' };
