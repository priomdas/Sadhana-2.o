import {release} from '../release.mjs';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/playfair-display';
import './styles.css';
import './setup.css';
import './design.css';
import './mobile-refinement.css';
import './notifications.css';
import './sadhana-first.css';
import './account-hub.css';
import './unified.css';
import './digital.css';
import './public-info.css';
import './refinement.css';
import './smart-report.css';
import './administration.css';
import './motion.css';
export const metadata = {
  other:{'sadhana-version':release.version},
  title: 'Sadhana — Your Daily Spiritual Journey',
  description: 'A quiet space for your daily devotional practice, study, and reflection.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/app-icon-192.png', apple: '/app-icon-192.png' },
  appleWebApp: { capable: true, title: 'Sadhana', statusBarStyle: 'default' },
};
export const viewport = { themeColor: '#f8f7f1', viewportFit: 'cover' };
export default function Layout({children}) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>;
}
