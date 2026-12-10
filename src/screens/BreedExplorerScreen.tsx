import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  SectionList,
  Image,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import NetInfo from '@react-native-community/netinfo';
import {
  fetchBreedDataset,
  readBreedDataset,
  saveBreedDataset,
} from '../services/dogApi';
import { Breed, BreedGroup } from '../types/breed';
import { AppTheme, DARK_THEME, LIGHT_THEME } from '../theme/colors';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'BreedExplorer'>;

const pretty = (s: string) =>
  s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

const relativeTime = (timestamp: number) => {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

function BreedExplorerScreen({ navigation }: Props) {
  const [breeds, setBreeds] = useState<Breed[]>([]);
  const [groups, setGroups] = useState<BreedGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState('');
  const [syncedAt, setSyncedAt] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [selectedCoats, setSelectedCoats] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [hypo, setHypo] = useState(false);
  const [minTrait, setMinTrait] = useState(0);
  const [dark, setDark] = useState(false);
  const offlineRef = useRef(offline);
  const syncing = useRef(false);
  const t: AppTheme = dark ? DARK_THEME : LIGHT_THEME;

  const load = useCallback(async (manual = false) => {
    if (syncing.current) return;
    syncing.current = true;
    if (manual) {
      setRefreshing(true);
    }
    setError('');
    const cached = await readBreedDataset().catch(() => null);
    if (cached) {
      setBreeds(cached.breeds);
      setGroups(cached.groups);
      setSyncedAt(cached.syncedAt);
      setOffline(false);
      setLoading(false);
    }
    try {
      const result = await fetchBreedDataset(cached);
      const dataset = result.dataset;
      setBreeds(dataset.breeds);
      setGroups(dataset.groups);
      const partial = result.failedPages.length > 0 || result.groupsFailed;
      setOffline(partial);
      setSyncedAt(dataset.syncedAt);
      if (partial) {
        setError(`Some updates failed (${result.failedPages.length} breed page${result.failedPages.length === 1 ? '' : 's'}${result.groupsFailed ? ', groups' : ''}). Showing saved data where available.`);
      }
      try {
        await saveBreedDataset(dataset);
      } catch {
        setError(
          'Breeds are up to date, but this sync could not be saved for offline use.',
        );
      }
    } catch (e) {
      setOffline(true);
      const stored = await readBreedDataset().catch(() => null);
      if (stored) {
        setBreeds(stored.breeds);
        setGroups(stored.groups);
        setSyncedAt(stored.syncedAt);
        setError('You’re offline. Showing your saved breeds.');
      } else {
        setError(
          e instanceof Error
            ? e.message
            : 'Could not load breeds. Check your connection.',
        );
      }
    } finally {
      syncing.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    offlineRef.current = offline;
  }, [offline]);
  useEffect(
    () =>
      NetInfo.addEventListener(state => {
        if (!state.isConnected || state.isInternetReachable === false) {
          setOffline(true);
          return;
        }
        if (state.isConnected && offlineRef.current) {
          load(true);
        }
      }),
    [load],
  );
  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(timeout);
  }, [query]);
  const groupNames = useMemo(
    () => new Map(groups.map(g => [g.id, g.attributes.name])),
    [groups],
  );
  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return breeds.filter(b => {
      const a = b.attributes;
      if (
        q &&
        ![a.name, ...(a.other_names || [])].some(n =>
          n?.toLowerCase().includes(q),
        )
      )
        return false;
      if (
        selectedGroups.length &&
        !selectedGroups.includes(
          groupNames.get(b.relationships?.group?.data?.id || '') || '',
        )
      )
        return false;
      if (
        selectedCoats.length &&
        !selectedCoats.includes((a.coat?.length || '').toLowerCase())
      )
        return false;
      if (hypo && !a.hypoallergenic) return false;
      if (selectedSizes.length) {
        const weight = Math.max(
          a.male_weight?.max || 0,
          a.female_weight?.max || 0,
        );
        const band =
          weight < 10
            ? 'Small'
            : weight < 25
            ? 'Medium'
            : weight < 45
            ? 'Large'
            : 'Giant';
        if (!selectedSizes.includes(band)) return false;
      }
      if (
        minTrait &&
        (Number(a.traits?.good_with_children || 0) < minTrait ||
          Number(a.traits?.good_with_dogs || 0) < minTrait ||
          Number(a.traits?.good_with_strangers || 0) < minTrait)
      )
        return false;
      return true;
    });
  }, [
    breeds,
    debouncedQuery,
    selectedGroups,
    selectedCoats,
    selectedSizes,
    hypo,
    minTrait,
    groupNames,
  ]);
  const sections = useMemo(() => {
    const byGroup = new Map<string, Breed[]>();
    filtered.forEach(b => {
      const name =
        groupNames.get(b.relationships?.group?.data?.id || '') ||
        'Other breeds';
      byGroup.set(name, [...(byGroup.get(name) || []), b]);
    });
    return Array.from(byGroup, ([title, data]) => ({ title, data })).sort(
      (a, b) => a.title.localeCompare(b.title),
    );
  }, [filtered, groupNames]);

  const imageOf = (
    breed: Breed,
    sizeName: 'thumb' | 'medium' | 'large' = 'medium',
  ) => {
    const img = breed.attributes.images?.[0];
    return img?.[sizeName] || img?.url;
  };
  const renderCard = ({ item }: { item: Breed }) => {
    const group =
      groupNames.get(item.relationships?.group?.data?.id || '') || 'Breed';
    return (
      <Pressable
        onPress={() =>
          navigation.navigate('BreedDetails', {
            breed: item,
            groupName: group,
            dark,
          })
        }
        style={[
          styles.breedCard,
          { backgroundColor: t.card, borderColor: t.line },
        ]}
      >
        {imageOf(item, 'thumb') ? (
          <Image
            source={{ uri: imageOf(item, 'thumb') }}
            style={styles.thumb}
          />
        ) : (
          <View style={styles.imageFallback}>
            <Text>🐕</Text>
          </View>
        )}
        <View style={styles.cardCopy}>
          <Text numberOfLines={1} style={[styles.breedName, { color: t.text }]}>
            {item.attributes.name}
          </Text>
          <Text style={[styles.cardMeta, { color: t.muted }]}>
            {group} · {item.attributes.coat?.length || 'Coat varies'}
          </Text>
        </View>
        <Text style={[styles.chevron, { color: t.muted }]}>›</Text>
      </Pressable>
    );
  };
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <View style={styles.screen}>
        <View style={styles.topline}>
          <View>
            <Text style={[styles.kicker, { color: t.accent }]}>
              TRIPARE AI · FIELD GUIDE
            </Text>
            <Text style={[styles.title, { color: t.text }]}>
              Find your kind.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle color theme"
            onPress={() => setDark(!dark)}
            style={[styles.themeButton, { backgroundColor: t.card }]}
          >
            <Text style={{ color: t.text, fontSize: 18 }}>
              {dark ? '☀' : '☾'}
            </Text>
          </Pressable>
        </View>
        <Text style={[styles.subtitle, { color: t.muted }]}>
          A little more insight into your next best friend.
        </Text>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: t.card, borderColor: t.line },
          ]}
        >
          <Text style={{ fontSize: 17, marginRight: 9 }}>⌕</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search breeds or other names"
            placeholderTextColor={t.muted}
            style={[styles.searchInput, { color: t.text }]}
            returnKeyType="search"
            accessibilityLabel="Search breeds by name or other name"
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filters}
          contentContainerStyle={styles.filterContent}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: selectedGroups.length === 0 }}
            onPress={() => setSelectedGroups([])}
            style={[
              styles.pill,
              {
                borderColor: selectedGroups.length === 0 ? t.accent : t.line,
                backgroundColor: selectedGroups.length === 0 ? t.soft : t.card,
              },
            ]}
          >
            <Text
              style={{
                color: selectedGroups.length === 0 ? t.accent : t.muted,
                fontSize: 12,
                fontWeight: '600',
              }}
            >
              All groups
            </Text>
          </Pressable>
          {groups.map(g => {
            const active = selectedGroups.includes(g.attributes.name);
            return (
              <Pressable
                key={g.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() =>
                  setSelectedGroups(current =>
                    active
                      ? current.filter(name => name !== g.attributes.name)
                      : [...current, g.attributes.name],
                  )
                }
                style={[
                  styles.pill,
                  {
                    borderColor: active ? t.accent : t.line,
                    backgroundColor: active ? t.soft : t.card,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? t.accent : t.muted,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {g.attributes.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContent}
          style={styles.filtersSecond}
        >
          {(['Small', 'Medium', 'Large', 'Giant'] as const).map(value => {
            const active = selectedSizes.includes(value);
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() =>
                  setSelectedSizes(current =>
                    active
                      ? current.filter(item => item !== value)
                      : [...current, value],
                  )
                }
                style={[
                  styles.pill,
                  {
                    borderColor: active ? t.accent : t.line,
                    backgroundColor: active ? t.soft : t.card,
                  },
                ]}
              >
                <Text
                  style={{ color: active ? t.accent : t.muted, fontSize: 12 }}
                >
                  {value}
                </Text>
              </Pressable>
            );
          })}
          {(['short', 'medium', 'long', 'wire'] as const).map(value => {
            const active = selectedCoats.includes(value);
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() =>
                  setSelectedCoats(current =>
                    active
                      ? current.filter(item => item !== value)
                      : [...current, value],
                  )
                }
                style={[
                  styles.pill,
                  {
                    borderColor: active ? t.accent : t.line,
                    backgroundColor: active ? t.soft : t.card,
                  },
                ]}
              >
                <Text
                  style={{ color: active ? t.accent : t.muted, fontSize: 12 }}
                >
                  {pretty(value)}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: hypo }}
            onPress={() => setHypo(!hypo)}
            style={[
              styles.pill,
              {
                borderColor: hypo ? t.accent : t.line,
                backgroundColor: hypo ? t.soft : t.card,
              },
            ]}
          >
            <Text style={{ color: hypo ? t.accent : t.muted, fontSize: 12 }}>
              Hypoallergenic
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: !!minTrait }}
            onPress={() => setMinTrait(minTrait ? 0 : 4)}
            style={[
              styles.pill,
              {
                borderColor: minTrait ? t.accent : t.line,
                backgroundColor: minTrait ? t.soft : t.card,
              },
            ]}
          >
            <Text
              style={{ color: minTrait ? t.accent : t.muted, fontSize: 12 }}
            >
              Good with family 4+
            </Text>
          </Pressable>
        </ScrollView>
        <View style={styles.listHeading}>
          <Text style={[styles.listTitle, { color: t.text }]}>All breeds</Text>
          <Text style={[styles.count, { color: t.muted }]}>
            {filtered.length} breeds
          </Text>
        </View>
        {error ? (
          <View
            style={[
              styles.notice,
              { backgroundColor: offline ? t.soft : '#FCEBE7' },
            ]}
          >
            <Text style={{ color: offline ? t.accent : '#A54D3B', flex: 1 }}>
              {error}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => load(true)}>
              <Text style={{ color: t.accent, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          </View>
        ) : null}
      {syncedAt ? (
          <Text style={[styles.sync, { color: t.muted }]}>
          ● {offline ? 'Partial / offline' : 'Synced'} · Last updated {relativeTime(syncedAt)}
          </Text>
        ) : null}
        {loading && breeds.length === 0 ? (
          <View style={styles.loading}>
            <ActivityIndicator color={t.accent} />
            <Text style={{ color: t.muted, marginTop: 12 }}>
              Gathering the good dogs…
            </Text>
          </View>
        ) : breeds.length === 0 ? (
          <View style={styles.loading}>
            <Text style={{ color: t.text, fontWeight: '700' }}>
              No breeds available yet
            </Text>
            <Text style={{ color: t.muted, marginTop: 8 }}>
              Connect to the internet, then try again.
            </Text>
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={item => item.id}
            renderItem={renderCard}
            renderSectionHeader={({ section }) => (
              <Text style={[styles.groupHeader, { color: t.accent }]}>
                {section.title.toUpperCase()}
              </Text>
            )}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => load(true)}
                tintColor={t.accent}
              />
            }
            initialNumToRender={12}
            maxToRenderPerBatch={12}
            windowSize={9}
            stickySectionHeadersEnabled={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  screen: { flex: 1, paddingHorizontal: 20 },
  topline: {
    paddingTop: 17,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kicker: { fontSize: 10, letterSpacing: 1.8, fontWeight: '800' },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -1.2, marginTop: 7 },
  subtitle: { fontSize: 13, marginTop: 4, marginBottom: 17 },
  themeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    height: 48,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 8 },
  filters: { maxHeight: 40, marginTop: 13, flexGrow: 0 },
  filtersSecond: { maxHeight: 38, marginTop: 7, flexGrow: 0 },
  filterContent: { alignItems: 'center', gap: 7, paddingRight: 8 },
  pill: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  listHeading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 19,
    marginBottom: 9,
  },
  listTitle: { fontSize: 18, fontWeight: '800' },
  count: { fontSize: 12 },
  listContent: { paddingBottom: 20 },
  groupHeader: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginTop: 10,
    marginBottom: 7,
  },
  breedCard: {
    height: 78,
    borderWidth: 1,
    borderRadius: 15,
    padding: 9,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 9,
  },
  thumb: {
    height: 58,
    width: 58,
    borderRadius: 11,
    backgroundColor: '#E6E4DA',
  },
  imageFallback: {
    height: 58,
    width: 58,
    borderRadius: 11,
    backgroundColor: '#E6E4DA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCopy: { flex: 1, marginLeft: 12 },
  breedName: { fontWeight: '700', fontSize: 15 },
  cardMeta: { fontSize: 11, marginTop: 5 },
  chevron: { fontSize: 25, marginHorizontal: 8 },
  notice: {
    borderRadius: 10,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  sync: { fontSize: 11, marginBottom: 8 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  detailHeader: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: { paddingVertical: 8 },
  detailScroll: { paddingBottom: 36 },
  hero: {
    width: '100%',
    height: 235,
    borderRadius: 20,
    backgroundColor: '#E6E4DA',
    marginTop: 4,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 22,
  },
  detailTitle: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.7,
    marginTop: 5,
  },
  detailSub: { fontSize: 13, marginTop: 6 },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderColor: '#DADBD3',
    marginTop: 20,
    gap: 24,
  },
  tab: {
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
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
  galleryItem: { borderRadius: 14, overflow: 'hidden', marginBottom: 14 },
  galleryImage: { height: 220, width: '100%' },
  caption: { fontSize: 11, lineHeight: 16, padding: 10 },
});

export default BreedExplorerScreen;
