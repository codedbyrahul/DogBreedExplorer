import React, { useCallback, useEffect, useState } from 'react';
import {
  Dimensions,
  Image,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { DARK_THEME, LIGHT_THEME, AppTheme } from '../theme/colors';
import { RootStackParamList } from '../navigation/types';
import { NumericRange } from '../types/breed';
import { fetchBreedById } from '../services/dogApi';

type Props = NativeStackScreenProps<RootStackParamList, 'BreedDetails'>;
type DetailTab = 'Overview' | 'Traits' | 'Gallery';
const SCREEN_WIDTH = Dimensions.get('window').width;
const pretty = (value: string) =>
  value.replace(/_/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
const rangeText = (range?: NumericRange, unit = '') =>
  range ? `${range.min}–${range.max}${unit}` : '—';
const TRAITS = [
  'energy',
  'trainability',
  'barking',
  'grooming',
  'shedding',
  'drooling',
  'good_with_children',
  'good_with_dogs',
  'good_with_strangers',
  'apartment_friendly',
  'exercise_minutes',
];

function BreedDetailsScreen({ navigation, route }: Props) {
  const { groupName } = route.params;
  const [breed, setBreed] = useState(route.params.breed);
  const [refreshing, setRefreshing] = useState(false);
  const [detailOffline, setDetailOffline] = useState(false);
  const [tab, setTab] = useState<DetailTab>('Overview');
  const [dark, setDark] = useState(route.params.dark);
  const theme: AppTheme = dark ? DARK_THEME : LIGHT_THEME;
  const { attributes } = breed;
  const leadImage = attributes.images?.[0];
  const refreshDetails = useCallback(async () => {
    setRefreshing(true);
    try {
      const freshBreed = await fetchBreedById(breed.id);
      setBreed(freshBreed);
      setDetailOffline(false);
    } catch {
      setDetailOffline(true);
    } finally {
      setRefreshing(false);
    }
  }, [breed.id]);

  useEffect(() => {
    refreshDetails();
  }, [refreshDetails]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <View style={styles.page}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.goBack()}
            style={styles.back}
          >
            <Text style={{ color: theme.accent, fontSize: 17 }}>
              ‹ All breeds
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle color theme"
            onPress={() => setDark(!dark)}
          >
            <Text style={{ color: theme.muted, fontSize: 19 }}>
              {dark ? '☀' : '☾'}
            </Text>
          </Pressable>
        </View>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refreshDetails}
              tintColor={theme.accent}
            />
          }
        >
          {leadImage ? (
            <Image
              source={{ uri: leadImage.large || leadImage.url }}
              style={styles.hero}
            />
          ) : (
            <View style={[styles.hero, styles.emptyHero]}>
              <Text style={{ fontSize: 40 }}>🐕</Text>
            </View>
          )}
          <Text style={[styles.eyebrow, { color: theme.accent }]}>
            {groupName.toUpperCase()}
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>
            {attributes.name}
          </Text>
          <Text style={[styles.subtitle, { color: theme.muted }]}>
            {attributes.origin?.country || 'Origin unknown'} ·{' '}
            {rangeText(attributes.life, ' years')}
          </Text>
          <View style={[styles.tabs, { borderBottomColor: theme.line }]}>
            {(['Overview', 'Traits', 'Gallery'] as const).map(value => (
              <Pressable
                key={value}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === value }}
                onPress={() => setTab(value)}
                style={[
                  styles.tab,
                  tab === value && { borderBottomColor: theme.accent },
                ]}
              >
                <Text
                  style={{
                    color: tab === value ? theme.accent : theme.muted,
                    fontWeight: '700',
                  }}
                >
                  {value}
                </Text>
              </Pressable>
            ))}
          </View>
          {detailOffline && (
            <Text style={[styles.offlineNote, { color: theme.muted }]}>
              Offline · Showing saved breed details
            </Text>
          )}
          {tab === 'Overview' && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                About
              </Text>
              <Text style={[styles.body, { color: theme.muted }]}>
                {attributes.description ||
                  'A loyal companion with a character all their own.'}
              </Text>
              <View style={styles.factGrid}>
                {[
                  ['LIFE SPAN', rangeText(attributes.life, ' yrs')],
                  ['COAT', attributes.coat?.length || '—'],
                  ['MALE WEIGHT', rangeText(attributes.male_weight, ' kg')],
                  ['FEMALE WEIGHT', rangeText(attributes.female_weight, ' kg')],
                  ['MALE HEIGHT', rangeText(attributes.male_height, ' cm')],
                  ['FEMALE HEIGHT', rangeText(attributes.female_height, ' cm')],
                ].map(([label, value]) => (
                  <View
                    key={label}
                    style={[styles.fact, { backgroundColor: theme.card }]}
                  >
                    <Text style={[styles.factLabel, { color: theme.muted }]}>
                      {label}
                    </Text>
                    <Text style={[styles.factValue, { color: theme.text }]}>
                      {value}
                    </Text>
                  </View>
                ))}
              </View>
              <Text
                style={[styles.body, { color: theme.muted, marginTop: 14 }]}
              >
                Origin:{' '}
                {[attributes.origin?.region, attributes.origin?.country]
                  .filter(Boolean)
                  .join(', ') || 'Not listed'}
              </Text>
              {!!attributes.other_names?.length && (
                <Text
                  style={[styles.body, { color: theme.muted, marginTop: 8 }]}
                >
                  Also known as: {attributes.other_names.join(', ')}
                </Text>
              )}
              <Text style={[styles.body, { color: theme.muted, marginTop: 8 }]}>
                Recognized by: {attributes.recognized_by?.join(', ') || '—'}
              </Text>
            </View>
          )}
          {tab === 'Traits' && (
            <View style={styles.section}>
              {TRAITS.map(key => {
                const value = attributes.traits?.[key];
                if (value === undefined) {
                  return null;
                }
                return (
                  <View
                    key={key}
                    style={[styles.traitRow, { borderBottomColor: theme.line }]}
                  >
                    <Text style={[styles.traitLabel, { color: theme.text }]}>
                      {pretty(key)}
                    </Text>
                    {key === 'exercise_minutes' ? (
                      <Text style={{ color: theme.accent, fontWeight: '700' }}>
                        {value} min/day
                      </Text>
                    ) : (
                      <View
                        accessibilityLabel={`${pretty(key)} ${value} out of 5`}
                        style={styles.rating}
                      >
                        <Text
                          style={{ color: theme.accent, fontWeight: '700' }}
                        >
                          {'●'.repeat(Number(value))}
                        </Text>
                        <Text style={{ color: theme.line }}>
                          {'●'.repeat(Math.max(0, 5 - Number(value)))}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}
              {Array.isArray(attributes.traits?.temperament) && (
                <Text
                  style={[styles.body, { color: theme.muted, marginTop: 18 }]}
                >
                  Temperament ·{' '}
                  {(attributes.traits.temperament as string[]).join(' · ')}
                </Text>
              )}
            </View>
          )}
          {tab === 'Gallery' && (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={styles.gallery}
            >
              {(attributes.images || []).map((image, index) => (
                <View
                  key={`${image.url}-${index}`}
                  style={[styles.galleryPage, { backgroundColor: theme.card }]}
                >
                  <Image
                    source={{ uri: image.large || image.url }}
                    style={styles.galleryImage}
                    resizeMode="cover"
                  />
                  <Text style={[styles.caption, { color: theme.muted }]}>
                    {image.attribution?.author
                      ? `Photo: ${image.attribution.author}`
                      : 'Photo'}
                    {image.attribution?.license
                      ? ` · ${image.attribution.license}`
                      : ''}
                    {image.attribution?.source_url
                      ? `\n${image.attribution.source_url}`
                      : ''}
                  </Text>
                </View>
              ))}
            </ScrollView>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: { flex: 1, paddingHorizontal: 20 },
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: { paddingVertical: 8 },
  content: { paddingBottom: 36 },
  hero: {
    width: '100%',
    height: 235,
    borderRadius: 20,
    backgroundColor: '#E6E4DA',
    marginTop: 4,
  },
  emptyHero: { alignItems: 'center', justifyContent: 'center' },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 22,
  },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.7, marginTop: 5 },
  subtitle: { fontSize: 13, marginTop: 6 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, marginTop: 20, gap: 24 },
  tab: {
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  offlineNote: { fontSize: 12, marginTop: 10 },
  section: { paddingTop: 17 },
  sectionTitle: { fontWeight: '800', fontSize: 18, marginBottom: 8 },
  body: { fontSize: 14, lineHeight: 21 },
  factGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 17 },
  fact: { width: '48%', borderRadius: 12, padding: 12 },
  factLabel: { fontSize: 9, letterSpacing: 1, fontWeight: '700' },
  factValue: {
    fontWeight: '700',
    fontSize: 14,
    marginTop: 7,
    textTransform: 'capitalize',
  },
  traitRow: {
    minHeight: 48,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  traitLabel: { fontSize: 14 },
  rating: { flexDirection: 'row' },
  gallery: { marginTop: 16, marginHorizontal: -20 },
  galleryPage: {
    width: SCREEN_WIDTH - 40,
    marginHorizontal: 20,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 14,
  },
  galleryImage: { height: 320, width: '100%' },
  caption: { fontSize: 11, lineHeight: 16, padding: 10 },
});

export default BreedDetailsScreen;
