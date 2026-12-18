import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { AppInput } from '../../../components/ui/AppInput';
import { FilterChips } from '../../../components/ui/FilterChips';
import { InFrameModal } from '../../../components/ui/InFrameModal';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useAdmin } from '../../../context/AdminContext';
import { useNotifications } from '../../../context/NotificationContext';
import { COLORS } from '../../../theme/tokens';
import type { AdminSubRole, AdminUserAccount, PortalRole } from '../../../types/admin';

const PERMISSION_OPTIONS = [
  'Live Rides',
  'Captain KYC',
  'Customer Wallets',
  'SOS Escalation',
  'Pass Config',
  'Payout Release',
];

const SUB_ROLE_OPTIONS: readonly AdminSubRole[] = [
  'OPERATIONS_ADMIN',
  'FINANCE_ADMIN',
  'SUPPORT_AGENT',
  'SUPER_ADMIN',
];

const MODULE_RESTRICT_OPTIONS = ['Finance', 'RBAC', 'Cities', 'Passes', 'Pricing'];

export default function AdminsRbacScreen() {
  const {
    adminUsers,
    auditLogs,
    createAdminUser,
    updateAdminUser,
    toggleAdminUserStatus,
  } = useAdmin();
  const { confirmAction } = useNotifications();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<PortalRole>('ADMIN');
  const [subRole, setSubRole] = useState<AdminSubRole>('OPERATIONS_ADMIN');
  const [zone, setZone] = useState('Bengaluru South');
  const [permissions, setPermissions] = useState<string[]>(['Live Rides', 'Captain KYC']);
  const [restrictedModules, setRestrictedModules] = useState<string[]>(['Finance', 'RBAC']);

  const [editingAdmin, setEditingAdmin] = useState<AdminUserAccount | null>(null);
  const [editZone, setEditZone] = useState('');
  const [editSubRole, setEditSubRole] = useState<AdminSubRole>('OPERATIONS_ADMIN');
  const [editRestricted, setEditRestricted] = useState<string[]>([]);

  const togglePermission = (perm: string) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const toggleRestriction = (mod: string) => {
    setRestrictedModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const handleSubmit = () => {
    if (!name.trim() || !email.trim()) return;
    createAdminUser({
      name: name.trim(),
      email: email.trim(),
      role: subRole === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : role,
      subRole,
      zone: zone.trim() || 'Pan-India',
      permissions,
      restrictedModules,
    });
    setName('');
    setEmail('');
  };

  const openEditAdmin = (admin: AdminUserAccount) => {
    setEditingAdmin(admin);
    setEditZone(admin.zone);
    setEditSubRole(admin.subRole ?? (admin.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'OPERATIONS_ADMIN'));
    setEditRestricted(admin.restrictedModules ?? []);
  };

  return (
    <SuperAdminGuard>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <AppCard>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={styles.title}>Admin &amp; Super Admin Directory</Text>
              <Text style={styles.subtitle}>Role-based access across city ops teams</Text>
            </View>
            <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.amberText} />
          </View>

          <View style={styles.list}>
            {adminUsers.map((admin) => (
              <View key={admin.id} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <View style={styles.flex1}>
                    <Text style={styles.itemTitle}>{admin.name}</Text>
                    <Text style={styles.itemSub}>{admin.email}</Text>
                    <Text style={styles.itemSub}>
                      {admin.zone} · {admin.lastActive}
                    </Text>
                  </View>
                  <StatusBadge
                    label={admin.status}
                    tone={admin.status === 'Active' ? 'green' : 'red'}
                  />
                </View>

                <View style={styles.badgeWrap}>
                  <StatusBadge
                    label={admin.subRole ?? (admin.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'OPERATIONS_ADMIN')}
                    tone={admin.role === 'SUPER_ADMIN' ? 'yellow' : 'blue'}
                  />
                  {admin.permissions.map((perm) => (
                    <StatusBadge key={perm} label={perm} tone="gray" />
                  ))}
                  {(admin.restrictedModules ?? []).map((mod) => (
                    <StatusBadge key={`res-${mod}`} label={`No ${mod}`} tone="red" />
                  ))}
                </View>

                <View style={styles.actionsRow}>
                  <AppButton
                    label="Edit Access"
                    variant="outline"
                    size="sm"
                    onPress={() => openEditAdmin(admin)}
                  />
                  <AppButton
                    label={admin.status === 'Active' ? 'Deactivate' : 'Activate'}
                    variant={admin.status === 'Active' ? 'danger' : 'success'}
                    size="sm"
                    onPress={() =>
                      confirmAction({
                        title: `${admin.status === 'Active' ? 'Deactivate' : 'Activate'} ${admin.name}?`,
                        message:
                          admin.status === 'Active'
                            ? `Suspending ${admin.email} immediately revokes portal access.`
                            : `Reactivate ${admin.email} for ${admin.zone}?`,
                        confirmLabel: admin.status === 'Active' ? 'Deactivate' : 'Activate',
                        tone: admin.status === 'Active' ? 'danger' : 'primary',
                        onConfirm: () => toggleAdminUserStatus(admin.id),
                      })
                    }
                    icon={
                      <Ionicons
                        name="ban-outline"
                        size={13}
                        color={admin.status === 'Active' ? COLORS.red : COLORS.greenDark}
                      />
                    }
                  />
                </View>
              </View>
            ))}
          </View>
        </AppCard>

        <AppCard>
          <View>
            <Text style={styles.title}>Provision New Operator</Text>
            <Text style={styles.subtitle}>Grant scoped Admin or Super Admin access</Text>
          </View>

          <View style={styles.formStack}>
            <AppInput
              label="Full Name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Kavya Nair"
              autoCapitalize="words"
            />
            <AppInput
              label="Work Email"
              value={email}
              onChangeText={setEmail}
              placeholder="kavya@ultrarapido.in"
              keyboardType="email-address"
            />

            <View style={styles.roleRow}>
              <Pressable
                onPress={() => setRole('ADMIN')}
                style={[styles.roleChip, role === 'ADMIN' ? styles.roleChipActive : null]}
              >
                <Text
                  style={[styles.roleChipText, role === 'ADMIN' ? styles.roleChipTextActive : null]}
                >
                  Admin (City Ops)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setRole('SUPER_ADMIN')}
                style={[styles.roleChip, role === 'SUPER_ADMIN' ? styles.roleChipActive : null]}
              >
                <Text
                  style={[
                    styles.roleChipText,
                    role === 'SUPER_ADMIN' ? styles.roleChipTextActive : null,
                  ]}
                >
                  Super Admin
                </Text>
              </Pressable>
            </View>

            <View style={styles.permSection}>
              <Text style={styles.permLabel}>SUB-ROLE CLASSIFICATION</Text>
              <FilterChips
                options={SUB_ROLE_OPTIONS}
                selected={subRole}
                onSelect={(r) => {
                  setSubRole(r);
                  setRole(r === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'ADMIN');
                }}
              />
            </View>

            <View style={styles.permSection}>
              <Text style={styles.permLabel}>RESTRICTED MODULES</Text>
              <View style={styles.badgeWrap}>
                {MODULE_RESTRICT_OPTIONS.map((mod) => {
                  const active = restrictedModules.includes(mod);
                  return (
                    <Pressable
                      key={mod}
                      onPress={() => toggleRestriction(mod)}
                      style={[styles.permChip, active ? styles.permChipActive : null]}
                    >
                      <Text style={[styles.permText, active ? styles.permTextActive : null]}>
                        Restrict {mod}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <AppInput label="City / Zone" value={zone} onChangeText={setZone} autoCapitalize="words" />

            <View style={styles.permSection}>
              <Text style={styles.permLabel}>PERMISSION SCOPES</Text>
              <View style={styles.badgeWrap}>
                {PERMISSION_OPTIONS.map((perm) => {
                  const active = permissions.includes(perm);
                  return (
                    <Pressable
                      key={perm}
                      onPress={() => togglePermission(perm)}
                      style={[styles.permChip, active ? styles.permChipActive : null]}
                    >
                      <Text style={[styles.permText, active ? styles.permTextActive : null]}>
                        {perm}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <AppButton
              label="Provision Admin Account"
              variant="primary"
              onPress={handleSubmit}
              icon={<Ionicons name="person-add-outline" size={15} color={COLORS.inkDark} />}
            />
          </View>
        </AppCard>

        <AppCard>
          <View>
            <Text style={styles.title}>System Audit Logs</Text>
            <Text style={styles.subtitle}>
              Security ledger of KYC, wallet, pass &amp; payout changes
            </Text>
          </View>

          <View style={styles.list}>
            {auditLogs.map((log) => (
              <View key={log.id} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <Text style={[styles.boldText, styles.flex1]}>{log.actorName}</Text>
                  <StatusBadge
                    label={log.actorRole}
                    tone={log.actorRole === 'SUPER_ADMIN' ? 'yellow' : 'blue'}
                  />
                </View>
                <Text style={styles.actionText}>{log.action}</Text>
                <Text style={styles.itemSub}>
                  {log.target} · {log.timestamp}
                </Text>
              </View>
            ))}
          </View>
        </AppCard>
      </ScrollView>

      <InFrameModal
        visible={Boolean(editingAdmin)}
        onClose={() => setEditingAdmin(null)}
        variant="center"
        testID="edit-admin-modal"
      >
        {editingAdmin ? (
          <>
            <View style={styles.headerRow}>
              <View style={styles.flex1}>
                <Text style={styles.title}>Edit {editingAdmin.name}</Text>
                <Text style={styles.subtitle}>{editingAdmin.email}</Text>
              </View>
              <AppButton
                label="Close"
                variant="outline"
                size="sm"
                onPress={() => setEditingAdmin(null)}
              />
            </View>
            <AppInput label="Assigned City / Zone" value={editZone} onChangeText={setEditZone} />
            <Text style={styles.permLabel}>ASSIGN ROLE</Text>
            <FilterChips
              options={SUB_ROLE_OPTIONS}
              selected={editSubRole}
              onSelect={setEditSubRole}
            />
            <Text style={styles.permLabel}>RESTRICTED MODULES</Text>
            <View style={styles.badgeWrap}>
              {MODULE_RESTRICT_OPTIONS.map((mod) => {
                const active = editRestricted.includes(mod);
                return (
                  <Pressable
                    key={mod}
                    onPress={() =>
                      setEditRestricted((prev) =>
                        prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
                      )
                    }
                    style={[styles.permChip, active ? styles.permChipActive : null]}
                  >
                    <Text style={[styles.permText, active ? styles.permTextActive : null]}>
                      Restrict {mod}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <AppButton
              label="Save Admin Permissions"
              variant="primary"
              onPress={() => {
                updateAdminUser(editingAdmin.id, {
                  zone: editZone,
                  subRole: editSubRole,
                  role: editSubRole === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'ADMIN',
                  restrictedModules: editRestricted,
                });
                setEditingAdmin(null);
              }}
            />
          </>
        ) : null}
      </InFrameModal>
    </SuperAdminGuard>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 22, gap: 12 },
  flex1: { flex: 1, minWidth: 0 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  list: { gap: 10 },
  itemCard: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 12,
    backgroundColor: COLORS.white,
    gap: 8,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.inkDark },
  itemSub: { fontSize: 11, color: COLORS.textSubtle },
  badgeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  formStack: { gap: 10 },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleChip: {
    flex: 1,
    minWidth: 125,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  roleChipActive: { backgroundColor: COLORS.brandYellow, borderColor: COLORS.brandYellow },
  roleChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  roleChipTextActive: { color: COLORS.inkDark },
  permSection: { gap: 6 },
  permLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textWarm },
  permChip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  permChipActive: { backgroundColor: COLORS.brandYellow, borderColor: COLORS.brandYellow },
  permText: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted },
  permTextActive: { color: COLORS.inkDark },
  boldText: { fontSize: 12, fontWeight: '700', color: COLORS.inkDark },
  actionText: { fontSize: 12, color: COLORS.inkDark },
});
