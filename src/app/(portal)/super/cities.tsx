import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { AppInput } from '../../../components/ui/AppInput';
import { FilterChips } from '../../../components/ui/FilterChips';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useAdmin } from '../../../context/AdminContext';
import { COLORS } from '../../../theme/tokens';

export default function SuperCitiesScreen() {
  const { cities, adminUsers, addCity, updateCity } = useAdmin();
  const [showAddForm, setShowAddForm] = useState(false);
  const [cityName, setCityName] = useState('');
  const [stateName, setStateName] = useState('');
  const [zonesText, setZonesText] = useState('');
  const [selectedAdminEmail, setSelectedAdminEmail] = useState(
    adminUsers.find((a) => a.role === 'ADMIN')?.email ?? ''
  );
  const [editingCityId, setEditingCityId] = useState<string | null>(null);
  const [editZonesDraft, setEditZonesDraft] = useState('');

  const cityAdminEmails = adminUsers.map((a) => a.email);

  const handleCreateCity = () => {
    if (!cityName.trim() || !stateName.trim()) return;
    const zones = zonesText
      .split(',')
      .map((z) => z.trim())
      .filter(Boolean);
    addCity({
      name: cityName.trim(),
      state: stateName.trim(),
      zones: zones.length > 0 ? zones : ['Central Zone'],
      active: true,
      serviceAvailable: true,
      passEnabled: true,
      assignedAdminEmails: selectedAdminEmail ? [selectedAdminEmail] : [],
    });
    setCityName('');
    setStateName('');
    setZonesText('');
    setShowAddForm(false);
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
              <Text style={styles.title}>City &amp; Operating Zone Management</Text>
              <Text style={styles.subtitle}>
                Activate cities, manage zones, pass availability &amp; assign City Admins
              </Text>
            </View>
            <AppButton
              label={showAddForm ? 'Close' : '+ Add City'}
              variant="primary"
              size="sm"
              onPress={() => setShowAddForm((p) => !p)}
            />
          </View>

          {showAddForm ? (
            <View style={styles.formBox}>
              <Text style={styles.sectionTitle}>Launch New Operating City</Text>
              <AppInput
                label="City Name"
                value={cityName}
                onChangeText={setCityName}
                placeholder="e.g. Vijayawada"
                autoCapitalize="words"
              />
              <AppInput
                label="State"
                value={stateName}
                onChangeText={setStateName}
                placeholder="e.g. Andhra Pradesh"
                autoCapitalize="words"
              />
              <AppInput
                label="Operating Zones (Comma Separated)"
                value={zonesText}
                onChangeText={setZonesText}
                placeholder="Benz Circle, MG Road, Auto Nagar"
                autoCapitalize="words"
              />
              <Text style={styles.detailLabel}>ASSIGN CITY ADMIN</Text>
              <FilterChips
                options={cityAdminEmails}
                selected={selectedAdminEmail}
                onSelect={setSelectedAdminEmail}
              />
              <AppButton label="Save City" variant="dark" onPress={handleCreateCity} />
            </View>
          ) : null}

          <View style={styles.list}>
            {cities.map((city) => {
              const isEditing = editingCityId === city.id;
              return (
                <View key={city.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.flex1}>
                      <Text style={styles.itemTitle}>
                        {city.name}, {city.state}
                      </Text>
                      <Text style={styles.itemSub}>
                        Admins: {city.assignedAdminEmails.join(', ') || 'Unassigned'}
                      </Text>
                    </View>
                    <StatusBadge
                      label={city.active ? 'Active' : 'Inactive'}
                      tone={city.active ? 'green' : 'red'}
                    />
                  </View>

                  {isEditing ? (
                    <View style={styles.editBox}>
                      <AppInput
                        label="Operating Zones (comma separated)"
                        value={editZonesDraft}
                        onChangeText={setEditZonesDraft}
                      />
                      <View style={styles.actionsRow}>
                        <AppButton
                          label="Save Zones"
                          variant="primary"
                          size="sm"
                          onPress={() => {
                            const nextZones = editZonesDraft
                              .split(',')
                              .map((z) => z.trim())
                              .filter(Boolean);
                            updateCity(city.id, { zones: nextZones });
                            setEditingCityId(null);
                          }}
                        />
                        <AppButton
                          label="Cancel"
                          variant="outline"
                          size="sm"
                          onPress={() => setEditingCityId(null)}
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.chipWrap}>
                      {city.zones.map((z) => (
                        <StatusBadge key={z} label={z} tone="blue" />
                      ))}
                    </View>
                  )}

                  <View style={styles.toggleRow}>
                    <Text style={styles.itemSub}>City Active</Text>
                    <Switch
                      value={city.active}
                      onValueChange={() => updateCity(city.id, { active: !city.active })}
                      trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                      thumbColor={COLORS.inkDark}
                    />
                  </View>
                  <View style={styles.toggleRow}>
                    <Text style={styles.itemSub}>Rides &amp; Service Availability</Text>
                    <Switch
                      value={city.serviceAvailable}
                      onValueChange={() =>
                        updateCity(city.id, { serviceAvailable: !city.serviceAvailable })
                      }
                      trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                      thumbColor={COLORS.inkDark}
                    />
                  </View>
                  <View style={styles.toggleRow}>
                    <Text style={styles.itemSub}>Ultra Pass Enabled</Text>
                    <Switch
                      value={city.passEnabled}
                      onValueChange={() =>
                        updateCity(city.id, { passEnabled: !city.passEnabled })
                      }
                      trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                      thumbColor={COLORS.inkDark}
                    />
                  </View>

                  {!isEditing ? (
                    <View style={styles.actionsRow}>
                      <AppButton
                        label="Edit Zones"
                        variant="outline"
                        size="sm"
                        onPress={() => {
                          setEditingCityId(city.id);
                          setEditZonesDraft(city.zones.join(', '));
                        }}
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
  detailLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textSubtle },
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
  itemSub: { fontSize: 11, color: COLORS.textSubtle },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  editBox: { gap: 8 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
