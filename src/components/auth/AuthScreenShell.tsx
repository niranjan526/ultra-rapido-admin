import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { COLORS } from '../../theme/tokens';
import { AppCard } from '../ui/AppCard';

const LOGO = require('../../../assets/ultra-logo.png');

interface RoleBadgeConfig {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: 'blue' | 'yellow';
}

interface AuthScreenShellProps {
  brandSubtitle: string;
  title: string;
  description: string;
  roleBadge?: RoleBadgeConfig;
  errorMessage?: string | null;
  successMessage?: string | null;
  infoMessage?: string | null;
  headerExtra?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  testID?: string;
}

export function AuthScreenShell({
  brandSubtitle,
  title,
  description,
  roleBadge,
  errorMessage,
  successMessage,
  infoMessage,
  headerExtra,
  footer,
  children,
  testID,
}: AuthScreenShellProps) {
  const { width } = useWindowDimensions();
  const isCompact = width <= 375;

  return (
    <KeyboardAvoidingView
      style={styles.keyboardWrap}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          isCompact ? styles.scrollContentCompact : null,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppCard
          style={[styles.card, isCompact ? styles.cardCompact : null]}
        >
          <View style={styles.brand} testID={testID ?? 'auth-card-brand'}>
            <Image
              source={LOGO}
              style={[styles.logo, isCompact ? styles.logoCompact : null]}
              resizeMode="cover"
            />
            <Text style={styles.brandName}>Ultra Rapido</Text>
            <Text style={styles.brandSub}>{brandSubtitle}</Text>
          </View>

          {roleBadge ? (
            <View
              style={[
                styles.roleBadge,
                roleBadge.tone === 'yellow' ? styles.roleBadgeYellow : styles.roleBadgeBlue,
              ]}
            >
              <Ionicons
                name={roleBadge.icon}
                size={13}
                color={roleBadge.tone === 'yellow' ? COLORS.brandGoldDark : COLORS.blueDark}
              />
              <Text
                style={[
                  styles.roleBadgeText,
                  {
                    color:
                      roleBadge.tone === 'yellow' ? COLORS.brandGoldDark : COLORS.blueDark,
                  },
                ]}
              >
                {roleBadge.label}
              </Text>
            </View>
          ) : null}

          <View style={styles.headingGroup}>
            <Text style={[styles.title, isCompact ? styles.titleCompact : null]}>{title}</Text>
            <Text style={styles.subtitle}>{description}</Text>
          </View>

          {headerExtra}

          {infoMessage ? (
            <View style={[styles.alert, styles.alertInfo]}>
              <Ionicons name="lock-closed-outline" size={15} color={COLORS.textWarm} />
              <Text style={[styles.alertText, { color: COLORS.textWarm }]}>{infoMessage}</Text>
            </View>
          ) : null}

          {errorMessage ? (
            <View style={[styles.alert, styles.alertError]}>
              <Ionicons name="alert-circle" size={16} color={COLORS.redDark} />
              <Text style={[styles.alertText, { color: COLORS.redDark }]}>{errorMessage}</Text>
            </View>
          ) : null}

          {successMessage ? (
            <View style={[styles.alert, styles.alertSuccess]}>
              <Ionicons name="checkmark-circle" size={16} color={COLORS.greenDark} />
              <Text style={[styles.alertText, { color: COLORS.greenDark }]}>{successMessage}</Text>
            </View>
          ) : null}

          <View style={styles.body}>{children}</View>

          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </AppCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardWrap: {
    flex: 1,
    backgroundColor: COLORS.ink,
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.ink,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  scrollContentCompact: {
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    padding: 18,
    borderRadius: 18,
    gap: 11,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 10,
  },
  cardCompact: {
    padding: 15,
    gap: 10,
  },
  brand: {
    alignItems: 'center',
    gap: 3,
    marginBottom: 2,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: COLORS.brandYellow,
    marginBottom: 2,
  },
  logoCompact: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  brandName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  brandSub: {
    fontSize: 12,
    color: COLORS.textSubtle,
    textAlign: 'center',
  },
  roleBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  roleBadgeBlue: {
    backgroundColor: COLORS.blueBg,
    borderColor: COLORS.blueBorder,
  },
  roleBadgeYellow: {
    backgroundColor: COLORS.brandYellow,
    borderColor: COLORS.warmBorder,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  headingGroup: {
    gap: 3,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.inkDark,
  },
  titleCompact: {
    fontSize: 19,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  alertError: {
    backgroundColor: COLORS.redBg,
    borderColor: COLORS.redBorder,
  },
  alertSuccess: {
    backgroundColor: COLORS.greenBg,
    borderColor: COLORS.greenBorder,
  },
  alertInfo: {
    backgroundColor: COLORS.warmTint,
    borderColor: COLORS.warmBorder,
  },
  alertText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  body: {
    gap: 10,
  },
  footer: {
    paddingTop: 2,
    alignItems: 'center',
  },
});
