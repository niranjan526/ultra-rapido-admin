import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { type Href, usePathname, useRouter } from 'expo-router';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useAdmin } from '../context/AdminContext';
import { useNotifications } from '../context/NotificationContext';
import { COLORS } from '../theme/tokens';
import { NOTIFICATION_CATEGORY_META, type IoniconName } from '../utils/notificationMeta';
import { ConfirmDialog } from './ConfirmDialog';
import { NotificationBell } from './NotificationBell';
import { NotificationToasts } from './NotificationToasts';
import { AppButton } from './ui/AppButton';
import { InFrameModal } from './ui/InFrameModal';

const LOGO = require('../../assets/ultra-logo.png');

interface NavItem {
  href: Href;
  path: string;
  label: string;
  icon: IoniconName;
  showUnreadBadge?: boolean;
}

const ADMIN_NAV: NavItem[] = [
  { href: '/dashboard', path: '/dashboard', label: 'Dashboard', icon: 'grid-outline' },
  { href: '/customers', path: '/customers', label: 'Customers', icon: 'people-outline' },
  { href: '/captains', path: '/captains', label: 'Riders/Drivers', icon: 'shield-checkmark-outline' },
  { href: '/rides', path: '/rides', label: 'Trips', icon: 'car-outline' },
  { href: '/passes' as Href, path: '/passes', label: 'Passes', icon: 'ticket-outline' },
  { href: '/fares' as Href, path: '/fares', label: 'Fares & Surge', icon: 'options-outline' },
  { href: '/payments' as Href, path: '/payments', label: 'Payments & Payouts', icon: 'card-outline' },
  { href: '/safety', path: '/safety', label: 'Support & SOS', icon: 'warning-outline' },
  {
    href: '/notifications',
    path: '/notifications',
    label: 'Notifications',
    icon: 'notifications-outline',
    showUnreadBadge: true,
  },
  { href: '/profile', path: '/profile', label: 'Profile', icon: 'person-circle-outline' },
];

const SUPER_ADMIN_NAV: NavItem[] = [
  { href: '/super/overview', path: '/super/overview', label: 'Super Dashboard', icon: 'pulse-outline' },
  { href: '/super/admins', path: '/super/admins', label: 'Admin Management', icon: 'people-circle-outline' },
  { href: '/super/roles' as Href, path: '/super/roles', label: 'Roles & Permissions', icon: 'ribbon-outline' },
  { href: '/super/cities' as Href, path: '/super/cities', label: 'City Management', icon: 'map-outline' },
  { href: '/super/commission' as Href, path: '/super/commission', label: 'Commission Rules', icon: 'pie-chart-outline' },
  { href: '/super/settings', path: '/super/settings', label: 'Platform Settings', icon: 'settings-outline' },
  { href: '/super/security' as Href, path: '/super/security', label: 'Security & Audit', icon: 'lock-closed-outline' },
  { href: '/super/monitoring' as Href, path: '/super/monitoring', label: 'System Monitoring', icon: 'hardware-chip-outline' },
  { href: '/super/finance', path: '/super/finance', label: 'Financial Overview', icon: 'cash-outline' },
  { href: '/super/passes', path: '/super/passes', label: 'Pass Governance', icon: 'ticket-outline' },
  { href: '/super/pricing', path: '/super/pricing', label: 'Fare & Surge Engine', icon: 'options-outline' },
  { href: '/super/profile' as Href, path: '/super/profile', label: 'Super Admin Profile', icon: 'person-circle-outline' },
];

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/rides': 'Trips & Dispatch',
  '/captains': 'Riders/Drivers & KYC',
  '/customers': 'Customers',
  '/passes': 'Ultra Pass Management',
  '/fares': 'Fare & Surge Settings',
  '/payments': 'Payments & Payouts',
  '/safety': 'Support & Complaints',
  '/notifications': 'Notifications',
  '/profile': 'Admin Profile',
  '/super/overview': 'Super Dashboard',
  '/super/admins': 'Admin Management',
  '/super/roles': 'Roles & Permissions',
  '/super/cities': 'City Management',
  '/super/commission': 'Commission Rules',
  '/super/passes': 'Pass Governance',
  '/super/pricing': 'Fare & Surge Engine',
  '/super/finance': 'Financial Overview',
  '/super/settings': 'Platform Settings',
  '/super/security': 'Security & Audit',
  '/super/monitoring': 'System Monitoring',
  '/super/profile': 'Super Admin Profile',
};

export function PortalLayout({ children }: { children: React.ReactNode }) {
  const { session, switchRole, logout } = useAdmin();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const router = useRouter();
  const pathname = usePathname();
  const { width, height } = useWindowDimensions();
  const drawerWidth = Math.min(276, Math.max(240, Math.round(width * 0.8)));
  const popoverMaxHeight = Math.min(340, Math.max(200, Math.round(height * 0.44)));

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [signOutSheetOpen, setSignOutSheetOpen] = useState(false);

  if (!session) return null;

  const isSuperAdmin = session.role === 'SUPER_ADMIN';
  const pageTitle = PAGE_TITLES[pathname] ?? 'Ultra Rapido';
  const recentNotifications = notifications.slice(0, 6);

  const navigateTo = (href: Href) => {
    setDrawerOpen(false);
    setPopoverOpen(false);
    router.push(href);
  };

  const canSwitchRole = session.accountRole === 'SUPER_ADMIN';

  const handleSwitchRole = () => {
    if (!canSwitchRole) return;
    const nextRole = isSuperAdmin ? 'ADMIN' : 'SUPER_ADMIN';
    switchRole(nextRole);
    if (nextRole === 'ADMIN' && pathname.startsWith('/super')) {
      router.replace('/dashboard');
    }
    setDrawerOpen(false);
  };

  const initials = session.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

  return (
    <View style={styles.shell}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <View style={styles.topbarLeft}>
          <Pressable
            onPress={() => {
              setPopoverOpen(false);
              setDrawerOpen((prev) => !prev);
            }}
            accessibilityRole="button"
            accessibilityLabel="Toggle navigation menu"
            style={styles.menuBtn}
          >
            <Ionicons name="menu" size={20} color={COLORS.inkDark} />
          </Pressable>
          <Text style={styles.topbarTitle} numberOfLines={1}>
            {pageTitle}
          </Text>
        </View>

        <View style={styles.topbarRight}>
          <NotificationBell
            onPress={() => {
              setDrawerOpen(false);
              setPopoverOpen((prev) => !prev);
            }}
          />
          {canSwitchRole ? (
            <Pressable
              onPress={handleSwitchRole}
              accessibilityRole="button"
              style={[
                styles.rolePill,
                isSuperAdmin ? styles.rolePillSuper : styles.rolePillAdmin,
              ]}
            >
              <Ionicons
                name={isSuperAdmin ? 'ribbon-outline' : 'person-outline'}
                size={12}
                color={isSuperAdmin ? COLORS.brandGoldDark : COLORS.blueDark}
              />
              <Text
                style={[
                  styles.rolePillText,
                  { color: isSuperAdmin ? COLORS.brandGoldDark : COLORS.blueDark },
                ]}
              >
                {isSuperAdmin ? 'SUPER' : 'ADMIN'}
              </Text>
            </Pressable>
          ) : (
            <View style={[styles.rolePill, styles.rolePillAdmin]}>
              <Ionicons name="person-outline" size={12} color={COLORS.blueDark} />
              <Text style={[styles.rolePillText, { color: COLORS.blueDark }]}>ADMIN</Text>
            </View>
          )}
        </View>
      </View>

      {/* Main Screen Content */}
      <KeyboardAvoidingView
        style={styles.contentArea}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {children}
      </KeyboardAvoidingView>

      {/* Fixed Bottom Navigation */}
      <View style={styles.bottomNav} testID="mobile-bottom-nav">
        {(
          [
            { href: '/dashboard', path: '/dashboard', label: 'Overview', icon: 'grid-outline' },
            { href: '/rides', path: '/rides', label: 'Rides', icon: 'car-outline' },
            { href: '/captains', path: '/captains', label: 'Riders', icon: 'shield-checkmark-outline' },
          ] as const
        ).map((tab) => {
          const active = pathname === tab.path;
          return (
            <Pressable
              key={tab.path}
              onPress={() => navigateTo(tab.href)}
              accessibilityRole="button"
              style={[styles.bottomNavItem, active ? styles.bottomNavItemActive : null]}
            >
              <Ionicons
                name={tab.icon}
                size={19}
                color={active ? COLORS.inkDark : COLORS.textSubtle}
              />
              <Text
                style={[styles.bottomNavLabel, active ? styles.bottomNavLabelActive : null]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Notification Bell Popover (strictly inside 412x915 frame) */}
      {popoverOpen ? (
        <View style={styles.popoverOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setPopoverOpen(false)}
          />
          <View style={styles.popoverCard} testID="notif-popover">
            <View style={styles.popoverHeader}>
              <View style={styles.flex1}>
                <Text style={styles.popoverTitle}>Admin Notifications</Text>
                <Text style={styles.popoverSub}>
                  {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
                </Text>
              </View>
              {unreadCount > 0 ? (
                <AppButton
                  label="Mark all"
                  variant="outline"
                  size="sm"
                  onPress={() => markAllAsRead()}
                />
              ) : null}
            </View>

            <ScrollView style={[styles.popoverList, { maxHeight: popoverMaxHeight }]}>
              {recentNotifications.length === 0 ? (
                <Text style={styles.emptyPopoverText}>No notifications yet.</Text>
              ) : (
                recentNotifications.map((item) => {
                  const meta = NOTIFICATION_CATEGORY_META[item.category];
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        markAsRead(item.id);
                        navigateTo(item.targetRoute as Href);
                      }}
                      style={[
                        styles.popoverItem,
                        !item.read ? styles.popoverItemUnread : null,
                      ]}
                    >
                      <View style={[styles.popoverIconBox, { backgroundColor: meta.bg }]}>
                        <Ionicons name={meta.icon} size={14} color={meta.color} />
                      </View>
                      <View style={styles.popoverItemBody}>
                        <View style={styles.popoverItemTop}>
                          <Text style={styles.popoverItemTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text style={styles.popoverItemTime}>{item.createdAt}</Text>
                        </View>
                        <Text style={styles.popoverItemMsg} numberOfLines={2}>
                          {item.message}
                        </Text>
                      </View>
                      {!item.read ? <View style={styles.unreadDot} /> : null}
                    </Pressable>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.popoverFooter}>
              <Text style={styles.popoverFooterHint}>Tap alert to open</Text>
              <AppButton
                label="View All"
                variant="primary"
                size="sm"
                onPress={() => navigateTo('/notifications')}
              />
            </View>
          </View>
        </View>
      ) : null}

      {/* Slide-Over Navigation Drawer (strictly inside 412x915 frame) */}
      {drawerOpen ? (
        <View style={styles.drawerOverlay} testID="navigation-drawer-overlay">
          <Pressable
            style={styles.drawerBackdrop}
            onPress={() => setDrawerOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close navigation drawer"
          />
          <View style={[styles.drawer, { width: drawerWidth }]} testID="navigation-drawer">
            <View style={styles.drawerBrand}>
              <Image source={LOGO} style={styles.drawerLogo} resizeMode="cover" />
              <View style={styles.flex1}>
                <Text style={styles.drawerBrandTitle}>ULTRA RAPIDO</Text>
                <Text style={styles.drawerBrandSub}>
                  {isSuperAdmin ? 'SUPER ADMIN' : 'ADMIN OPS'}
                </Text>
              </View>
              <Pressable
                onPress={() => setDrawerOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close sidebar"
                style={styles.drawerCloseBtn}
              >
                <Ionicons name="close" size={18} color={COLORS.white} />
              </Pressable>
            </View>

            <ScrollView style={styles.drawerNavScroll} contentContainerStyle={styles.drawerNavContent}>
              <View style={styles.navSection}>
                <Text style={styles.navSectionLabel}>ADMIN OPERATIONS</Text>
                {ADMIN_NAV.map((item) => {
                  const active = pathname === item.path;
                  return (
                    <Pressable
                      key={item.path}
                      onPress={() => navigateTo(item.href)}
                      accessibilityRole="button"
                      style={[styles.navItem, active ? styles.navItemActive : null]}
                    >
                      <Ionicons
                        name={item.icon}
                        size={17}
                        color={active ? COLORS.inkDark : 'rgba(255,255,255,0.82)'}
                      />
                      <Text style={[styles.navLabel, active ? styles.navLabelActive : null]}>
                        {item.label}
                      </Text>
                      {item.showUnreadBadge && unreadCount > 0 ? (
                        <View style={styles.drawerBadge}>
                          <Text style={styles.drawerBadgeText}>{unreadCount}</Text>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              {isSuperAdmin ? (
                <View style={styles.navSection}>
                  <Text style={styles.navSectionLabel}>SUPER ADMIN GOVERNANCE</Text>
                  {SUPER_ADMIN_NAV.map((item) => {
                    const active = pathname === item.path;
                    return (
                      <Pressable
                        key={item.path}
                        onPress={() => navigateTo(item.href)}
                        accessibilityRole="button"
                        style={[styles.navItem, active ? styles.navItemActive : null]}
                      >
                        <Ionicons
                          name={item.icon}
                          size={17}
                          color={active ? COLORS.inkDark : 'rgba(255,255,255,0.82)'}
                        />
                        <Text style={[styles.navLabel, active ? styles.navLabelActive : null]}>
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </ScrollView>

            <View style={styles.drawerFooter}>
              <View style={styles.sessionCard}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>{initials}</Text>
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.sessionName} numberOfLines={1}>
                    {session.name}
                  </Text>
                  <Text style={styles.sessionZone} numberOfLines={1}>
                    {session.zone}
                  </Text>
                </View>
              </View>

              {canSwitchRole ? (
                <AppButton
                  label={`Switch to ${isSuperAdmin ? 'Admin' : 'Super Admin'}`}
                  variant="outline"
                  size="sm"
                  onPress={handleSwitchRole}
                  icon={<Ionicons name="swap-horizontal" size={14} color={COLORS.inkDark} />}
                />
              ) : null}

              <AppButton
                label="Logout"
                variant="danger"
                size="sm"
                onPress={() => {
                  setDrawerOpen(false);
                  setSignOutSheetOpen(true);
                }}
                icon={<Ionicons name="log-out-outline" size={14} color={COLORS.red} />}
              />
            </View>
          </View>
        </View>
      ) : null}

      <NotificationToasts />
      <ConfirmDialog />

      {/* Sign-out Confirmation Bottom Sheet */}
      <InFrameModal
        visible={signOutSheetOpen}
        onClose={() => setSignOutSheetOpen(false)}
        variant="bottom-sheet"
        testID="signout-bottom-sheet"
      >
        <View style={styles.sheetHeader}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.sheetTitle}>Sign Out of Portal?</Text>
            <Text style={styles.sheetSub}>
              {session.name} · {session.email}
            </Text>
          </View>
        </View>
        <Text style={styles.sheetBody}>
          You will be signed out of the {isSuperAdmin ? 'Super Admin' : 'Admin Operations'} session
          and returned to the sign-in screen.
        </Text>
        <AppButton
          label="Confirm Sign Out"
          variant="danger"
          size="lg"
          onPress={() => {
            setSignOutSheetOpen(false);
            logout();
            router.replace('/login' as never);
          }}
          icon={<Ionicons name="log-out-outline" size={16} color={COLORS.red} />}
        />
        <AppButton
          label="Stay Signed In"
          variant="outline"
          size="lg"
          onPress={() => setSignOutSheetOpen(false)}
        />
      </InFrameModal>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    position: 'relative',
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
  },
  flex1: {
    flex: 1,
    minWidth: 0,
  },
  topbar: {
    height: 56,
    backgroundColor: COLORS.warmTint,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  topbarLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  menuBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topbarTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  topbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  rolePillAdmin: {
    backgroundColor: COLORS.blueBg,
    borderColor: COLORS.blueBorder,
  },
  rolePillSuper: {
    backgroundColor: COLORS.brandYellow,
    borderColor: COLORS.warmBorder,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  contentArea: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  bottomNav: {
    height: 62,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    padding: 4,
  },
  bottomNavItem: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: 10,
    position: 'relative',
  },
  bottomNavItemActive: {
    backgroundColor: COLORS.warmTint,
  },
  bottomNavLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSubtle,
  },
  bottomNavLabelActive: {
    color: COLORS.inkDark,
  },
  popoverOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 60,
  },
  popoverCard: {
    position: 'absolute',
    top: 60,
    left: 12,
    right: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 16,
  },
  popoverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 12,
    backgroundColor: COLORS.warmTint,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  popoverTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  popoverSub: {
    fontSize: 11,
    color: COLORS.textSubtle,
  },
  popoverList: {
    maxHeight: 340,
  },
  emptyPopoverText: {
    padding: 20,
    textAlign: 'center',
    fontSize: 13,
    color: COLORS.textSubtle,
  },
  popoverItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  popoverItemUnread: {
    backgroundColor: '#FFFBEB',
    borderLeftColor: COLORS.brandYellow,
  },
  popoverIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popoverItemBody: {
    flex: 1,
    gap: 2,
  },
  popoverItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  popoverItemTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  popoverItemTime: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  popoverItemMsg: {
    fontSize: 11,
    color: COLORS.textMuted,
    lineHeight: 16,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.blue,
    marginTop: 5,
  },
  popoverFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    padding: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  popoverFooterHint: {
    fontSize: 11,
    color: COLORS.textSubtle,
  },
  drawerOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
    flexDirection: 'row',
  },
  drawerBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17, 24, 39, 0.5)',
  },
  drawer: {
    width: 276,
    height: '100%',
    backgroundColor: COLORS.inkDark,
    borderRightWidth: 1,
    borderRightColor: '#2A2C2C',
  },
  drawerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  drawerLogo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.brandYellow,
  },
  drawerBrandTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  drawerBrandSub: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.brandYellow,
  },
  drawerCloseBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  drawerNavScroll: {
    flex: 1,
  },
  drawerNavContent: {
    padding: 12,
    gap: 16,
  },
  navSection: {
    gap: 4,
  },
  navSectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.45)',
    letterSpacing: 0.8,
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  navItemActive: {
    backgroundColor: COLORS.brandYellow,
  },
  navLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.82)',
  },
  navLabelActive: {
    color: COLORS.inkDark,
    fontWeight: '700',
  },
  drawerBadge: {
    backgroundColor: COLORS.red,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerBadgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
  },
  drawerFooter: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    gap: 8,
  },
  sessionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.brandYellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  sessionName: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },
  sessionZone: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  sheetSub: {
    fontSize: 12,
    color: COLORS.textSubtle,
  },
  sheetBody: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
});
