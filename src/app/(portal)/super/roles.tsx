import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { AppInput } from '../../../components/ui/AppInput';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useAdmin } from '../../../context/AdminContext';
import { useNotifications } from '../../../context/NotificationContext';
import { COLORS } from '../../../theme/tokens';
import type { AdminSubRole } from '../../../types/admin';

const MODULE_OPTIONS = [
  'Dashboard',
  'Customers',
  'Riders/Drivers',
  'Trips',
  'Passes',
  'Fares',
  'Payments',
  'Support',
  'Disputes',
];

export default function SuperRolesScreen() {
  const { roles, createRoleDefinition, updateRoleModules, deleteRoleDefinition } = useAdmin();
  const { confirmAction } = useNotifications();
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [draftModules, setDraftModules] = useState<string[]>([]);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newModules, setNewModules] = useState<string[]>(['Dashboard', 'Support']);

  const startEdit = (roleId: string, modules: string[]) => {
    setEditingRoleId(roleId);
    setDraftModules(modules);
  };

  const toggleDraftModule = (mod: string) => {
    setDraftModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const toggleNewModule = (mod: string) => {
    setNewModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const handleCreateRole = () => {
    if (!newDisplayName.trim()) return;
    createRoleDefinition({
      roleKey: 'OPERATIONS_ADMIN' as AdminSubRole,
      displayName: newDisplayName.trim(),
      description: newDesc.trim() || 'Scoped operational module role',
      modules: newModules,
      editable: true,
    });
    setNewDisplayName('');
    setNewDesc('');
    setShowNewForm(false);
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
              <Text style={styles.title}>Roles &amp; Module Permissions</Text>
              <Text style={styles.subtitle}>
                Super Admin, Operations Admin, Finance Admin &amp; Support Agent access matrix
              </Text>
            </View>
            <AppButton
              label={showNewForm ? 'Close' : '+ Role'}
              variant="primary"
              size="sm"
              onPress={() => setShowNewForm((p) => !p)}
            />
          </View>

          {showNewForm ? (
            <View style={styles.formBox}>
              <Text style={styles.sectionTitle}>Create Custom Role Policy</Text>
              <AppInput
                label="Role Title"
                value={newDisplayName}
                onChangeText={setNewDisplayName}
                placeholder="e.g. Regional Pass Lead"
                autoCapitalize="words"
              />
              <AppInput
                label="Scope Description"
                value={newDesc}
                onChangeText={setNewDesc}
                placeholder="Module responsibilities..."
              />
              <View style={styles.chipWrap}>
                {MODULE_OPTIONS.map((mod) => {
                  const active = newModules.includes(mod);
                  return (
                    <Pressable
                      key={mod}
                      onPress={() => toggleNewModule(mod)}
                      style={[styles.modChip, active ? styles.modChipActive : null]}
                    >
                      <Text style={[styles.modText, active ? styles.modTextActive : null]}>
                        {mod}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <AppButton label="Create Role" variant="dark" onPress={handleCreateRole} />
            </View>
          ) : null}

          <View style={styles.list}>
            {roles.map((role) => {
              const isEditing = editingRoleId === role.id;
              return (
                <View key={role.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.flex1}>
                      <Text style={styles.itemTitle}>{role.displayName}</Text>
                      <Text style={styles.itemSub}>{role.description}</Text>
                    </View>
                    <StatusBadge
                      label={role.editable ? 'Editable' : 'Locked'}
                      tone={role.editable ? 'blue' : 'yellow'}
                    />
                  </View>

                  {isEditing ? (
                    <View style={styles.editBox}>
                      <View style={styles.chipWrap}>
                        {MODULE_OPTIONS.map((mod) => {
                          const active = draftModules.includes(mod);
                          return (
                            <Pressable
                              key={mod}
                              onPress={() => toggleDraftModule(mod)}
                              style={[styles.modChip, active ? styles.modChipActive : null]}
                            >
                              <Text style={[styles.modText, active ? styles.modTextActive : null]}>
                                {mod}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                      <View style={styles.actionsRow}>
                        <AppButton
                          label="Save Modules"
                          variant="primary"
                          size="sm"
                          onPress={() => {
                            updateRoleModules(role.id, draftModules);
                            setEditingRoleId(null);
                          }}
                        />
                        <AppButton
                          label="Cancel"
                          variant="outline"
                          size="sm"
                          onPress={() => setEditingRoleId(null)}
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.chipWrap}>
                      {role.modules.map((mod) => (
                        <StatusBadge key={mod} label={mod} tone="gray" />
                      ))}
                    </View>
                  )}

                  {role.editable && !isEditing ? (
                    <View style={styles.actionsRow}>
                      <AppButton
                        label="Edit Permissions"
                        variant="outline"
                        size="sm"
                        onPress={() => startEdit(role.id, role.modules)}
                        icon={<Ionicons name="key-outline" size={13} color={COLORS.inkDark} />}
                      />
                      <AppButton
                        label="Delete"
                        variant="danger"
                        size="sm"
                        onPress={() =>
                          confirmAction({
                            title: `Delete ${role.displayName}?`,
                            message: `Remove role definition "${role.displayName}" from RBAC templates?`,
                            confirmLabel: 'Delete Role',
                            tone: 'danger',
                            onConfirm: () => deleteRoleDefinition(role.id),
                          })
                        }
                      />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </AppCard>
      </ScrollView>
    </SuperAdminGuard>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 22 },
  flex1: { flex: 1, minWidth: 0 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.inkDark },
  formBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.warmBorder,
    backgroundColor: COLORS.warmTint,
    gap: 10,
  },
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
  itemSub: { fontSize: 11, color: COLORS.textSubtle, marginTop: 2 },
  editBox: { gap: 8, paddingTop: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  modChip: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  modChipActive: { backgroundColor: COLORS.brandYellow, borderColor: COLORS.brandYellow },
  modText: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted },
  modTextActive: { color: COLORS.inkDark },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
