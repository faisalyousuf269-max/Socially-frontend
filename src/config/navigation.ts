import {
  BarChart3,
  Bell,
  FileText,
  Flag,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
  UserRound,
} from 'lucide-react';
import type { ComponentType } from 'react';
import {
  BellGlyph,
  BookmarkGlyph,
  CompassGlyph,
  HomeGlyph,
  MessageGlyph,
  PlusSquareGlyph,
  ReelGlyph,
  SearchGlyph,
  SettingsGlyph,
  UserGlyph,
  type GlyphProps,
} from '@/components/ui/icons';

/** Both Lucide icons and SOCIALY glyphs satisfy this shape. */
export type NavIcon = ComponentType<GlyphProps>;

export interface NavItem {
  label: string;
  to: string;
  icon: NavIcon;
  /** Filled counterpart used by navigation for the active state. */
  activeIcon?: NavIcon;
  end?: boolean;
}

export const primaryNav: NavItem[] = [
  { label: 'Home', to: '/home', icon: HomeGlyph, activeIcon: HomeGlyph, end: true },
  { label: 'Explore', to: '/explore', icon: CompassGlyph, activeIcon: CompassGlyph },
  { label: 'Reels', to: '/reels', icon: ReelGlyph, activeIcon: ReelGlyph },
  { label: 'Search', to: '/search', icon: SearchGlyph },
  { label: 'Create', to: '/create', icon: PlusSquareGlyph, activeIcon: PlusSquareGlyph },
  { label: 'Notifications', to: '/notifications', icon: BellGlyph, activeIcon: BellGlyph },
  { label: 'Messages', to: '/messages', icon: MessageGlyph, activeIcon: MessageGlyph },
  { label: 'Saved', to: '/saved', icon: BookmarkGlyph, activeIcon: BookmarkGlyph },
];

export const secondaryNav: NavItem[] = [
  { label: 'Settings', to: '/settings', icon: Settings, activeIcon: SettingsGlyph },
];

export const mobileNav: NavItem[] = [
  { label: 'Home', to: '/home', icon: HomeGlyph, activeIcon: HomeGlyph, end: true },
  { label: 'Explore', to: '/explore', icon: CompassGlyph, activeIcon: CompassGlyph },
  { label: 'Reels', to: '/reels', icon: ReelGlyph, activeIcon: ReelGlyph },
  { label: 'Create', to: '/create', icon: PlusSquareGlyph, activeIcon: PlusSquareGlyph },
  { label: 'Notifications', to: '/notifications', icon: BellGlyph, activeIcon: BellGlyph },
  { label: 'Messages', to: '/messages', icon: MessageGlyph, activeIcon: MessageGlyph },
  { label: 'Profile', to: '/profile/me', icon: UserGlyph, activeIcon: UserGlyph },
];

export const adminNav: NavItem[] = [
  { label: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Posts', to: '/admin/posts', icon: FileText },
  { label: 'Reports', to: '/admin/reports', icon: Flag },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'Settings', to: '/admin/settings', icon: ShieldCheck },
];

export const settingsNav: NavItem[] = [
  { label: 'Overview', to: '/settings', icon: Settings, end: true },
  { label: 'Edit profile', to: '/settings/edit-profile', icon: UserRound },
  { label: 'Privacy', to: '/settings/privacy', icon: ShieldCheck },
  { label: 'Notifications', to: '/settings/notifications', icon: Bell },
  { label: 'Security', to: '/settings/security', icon: ShieldCheck },
];

