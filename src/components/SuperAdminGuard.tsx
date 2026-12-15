import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/tokens';
import { AppButton } from './ui/AppButton';
import { AppCard } from './ui/AppCard';

export function SuperAdminGuard({ children }: { children: React.ReactNode }) {
  const { session, switchRole } = useAuth();
  const router = useRouter();

  if (!session) return null;

  if (session.role !== 'SUPER_ADMIN') {
    const canSwitchBackToSuper = session.accountRole === 'SUPER_ADMIN';
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <AppCard style={styles.card}>
          <View style={styles.iconBox}>
            <Ionicons name="lock-closed-outline" size={26} color={COLORS.brandGoldDark} />
          </View>
          <Text style={styles.title}>Super Admin Access Required</Text>
          <Text style={styles.desc}>
            You are currently signed in as an Admin ({session.zone}). Pass pricing, fare/surge
            rules, finance payouts, and RBAC audit logs are restricted to Super Admin accounts.
          </Text>
          <View style={styles.actions}>
            <AppButton
              label="Back to Overview"
              variant="outline"
              size="sm"
              onPress={() => router.replace('/dashboard')}
              style={styles.flex1}
            />
            {canSwitchBackToSuper ? (
              <AppButton
                label="Switch to Super Admin"
                variant="primary"
                size="sm"
                onPress={() => switchRole('SUPER_ADMIN')}
                icon={<Ionicons name="ribbon-outline" size={14} color={COLORS.inkDark} />}
                style={styles.flex1}
              />
            ) : null}
          </View>
        </AppCard>
      </ScrollView>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    alignItems: 'center',
    padding: 20,
    gap: 12,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.warmTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.inkDark,
    textAlign: 'center',
  },
  desc: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
    marginTop: 4,
  },
  flex1: {
    flex: 1,
    minWidth: 130,
  },
});
