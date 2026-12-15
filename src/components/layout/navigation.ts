import {
  LayoutDashboard,
  Users,
  Calendar,
  Church,
  Megaphone,
  Building2,
  Settings,
  Shield,
  Heart,
  MapPin,
  Sparkles,
  Languages,
  BookOpen,
  CreditCard,
  QrCode,
  ScrollText,
} from 'lucide-react';

/** Sidebar entries; `key` is the translation key under `nav.*`. */
export const navigation = [
  { key: 'dashboard', href: '/', icon: LayoutDashboard },
  { key: 'users', href: '/users', icon: Users },
  { key: 'roles', href: '/roles', icon: Shield },
  { key: 'units', href: '/ecclesiastical-units', icon: Building2 },
  { key: 'activities', href: '/activities', icon: Calendar },
  { key: 'readings', href: '/readings', icon: BookOpen },
  { key: 'celebrations', href: '/celebrations', icon: Church },
  { key: 'confessions', href: '/confessions', icon: Heart },
  { key: 'holyPlaces', href: '/holy-places', icon: MapPin },
  { key: 'sacredObjects', href: '/sacred-objects', icon: Sparkles },
  { key: 'announcements', href: '/announcements', icon: Megaphone },
  { key: 'subscriptions', href: '/subscriptions', icon: CreditCard },
  { key: 'qrCodes', href: '/qr-codes', icon: QrCode },
  { key: 'languages', href: '/languages', icon: Languages },
  { key: 'audit', href: '/audit', icon: ScrollText },
  { key: 'settings', href: '/settings', icon: Settings },
] as const;

const extraTitles: Record<string, string> = {
  '/events': 'events',
  '/masses': 'celebrations',
  '/ministries': 'ministries',
  '/donations': 'donations',
};

/** Translation key (under `nav.*`) of the page title for a pathname. */
export function navKeyForPath(pathname: string): string {
  const match = navigation.find((item) => item.href === pathname);
  return match?.key ?? extraTitles[pathname] ?? 'dashboard';
}
