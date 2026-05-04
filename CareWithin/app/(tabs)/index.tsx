import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import FoodCard from '@/components/FoodCard';
import FoodDetailModal from '@/components/FoodDetailModal';
import NutritionInfoModal, {
  NUTRITION_TOPICS,
  type NutritionTopic,
} from '@/components/NutritionInfoModal';
import SideDrawer from '@/components/SideDrawer';
import { searchEdibleProducts, type EdibleProduct } from '@/data/edibleCatalog';
import { HEALTHY_SNACKS, type HealthySnack } from '@/data/healthySnacks';
import { pushScan } from '@/utils/api';
import { buildCatalogPickItem } from '@/utils/catalogPick';
import { buildOffProductResult } from '@/utils/offResultBuilder';
import { fetchProductByBarcode } from '@/utils/openFoodFacts';
import {
  searchUnifiedFoods,
  type UnifiedFoodHit,
} from '@/utils/unifiedFoodSearch';
import { getHistory, getProfile, saveScan } from '@/utils/storage';

const QUOTES = [
  'You are what you eat — make it worth becoming.',
  'Small daily choices outrun big monthly diets.',
  "Real food doesn't need a barcode to prove it's good.",
  'Sugar hides. Read labels, not marketing.',
  'Your gut is your second brain — feed it fiber.',
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

// Pull a friendly first name out of "Shivam Mehra" -> "Shivam".
function firstName(full: string): string {
  const trimmed = full.trim();
  if (!trimmed) return 'Friend';
  return trimmed.split(/\s+/)[0];
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState({ scanned: 0, consumed: 0, avoided: 0 });
  const [name, setName] = useState('Friend');
  const [selectedSnack, setSelectedSnack] = useState<HealthySnack | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<NutritionTopic | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [foodSearch, setFoodSearch] = useState('');
  const [unifiedHits, setUnifiedHits] = useState<UnifiedFoodHit[]>([]);
  const [catalogHits, setCatalogHits] = useState<EdibleProduct[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [openingOff, setOpeningOff] = useState(false);

  // Header entry animation
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerTranslate = useRef(new Animated.Value(-12)).current;
  const statsOpacity = useRef(new Animated.Value(0)).current;
  const statsTranslate = useRef(new Animated.Value(14)).current;
  const cardsOpacity = useRef(new Animated.Value(0)).current;

  const playEntry = useCallback(() => {
    headerOpacity.setValue(0);
    headerTranslate.setValue(-12);
    statsOpacity.setValue(0);
    statsTranslate.setValue(14);
    cardsOpacity.setValue(0);

    Animated.stagger(120, [
      Animated.parallel([
        Animated.timing(headerOpacity, {
          toValue: 1,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(headerTranslate, {
          toValue: 0,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(statsOpacity, {
          toValue: 1,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(statsTranslate, {
          toValue: 0,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(cardsOpacity, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [headerOpacity, headerTranslate, statsOpacity, statsTranslate, cardsOpacity]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const [history, profile] = await Promise.all([
          getHistory(),
          getProfile(),
        ]);
        if (!active) return;
        const scans = history.filter((h) => h.origin !== 'catalog');
        setStats({
          scanned: scans.length,
          consumed: scans.filter((h) => h.consumed === true).length,
          avoided: scans.filter((h) => h.tag === 'AVOID').length,
        });
        setName(firstName(profile.name));
      })();
      playEntry();
      return () => {
        active = false;
      };
    }, [playEntry]),
  );

  // Rotate the quote every 8 seconds for a subtle "alive" feel.
  useEffect(() => {
    const t = setInterval(() => {
      setQuoteIndex((i) => (i + 1) % QUOTES.length);
    }, 8000);
    return () => clearInterval(t);
  }, []);

  const quote = useMemo(() => QUOTES[quoteIndex], [quoteIndex]);
  const greeting = useMemo(() => getGreeting(), []);

  useEffect(() => {
    const ac = new AbortController();
    const q = foodSearch.trim();
    setCatalogHits(searchEdibleProducts(foodSearch));

    if (q.length < 2) {
      setUnifiedHits([]);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    const timer = setTimeout(() => {
      void (async () => {
        setSearchLoading(true);
        setSearchError(null);
        try {
          const { hits } = await searchUnifiedFoods(q, { signal: ac.signal });
          if (!ac.signal.aborted) {
            setUnifiedHits(hits);
          }
        } catch {
          if (!ac.signal.aborted) {
            setUnifiedHits([]);
            setSearchError(
              'Could not search food sources. Check your connection.',
            );
          }
        } finally {
          if (!ac.signal.aborted) {
            setSearchLoading(false);
          }
        }
      })();
    }, 400);

    return () => {
      clearTimeout(timer);
      ac.abort();
    };
  }, [foodSearch]);

  const clearFoodSearch = () => {
    setFoodSearch('');
    setUnifiedHits([]);
    setCatalogHits([]);
    setSearchError(null);
  };

  const openUnifiedHit = (hit: UnifiedFoodHit) => {
    if (openingOff) return;
    void (async () => {
      setOpeningOff(true);
      try {
        const id = hit.barcode.trim();
        if (!id) return;

        let product = hit.offProduct;
        if (hit.source === 'off') {
          const full = await fetchProductByBarcode(id);
          if (!full) {
            Alert.alert(
              'Product unavailable',
              'Could not load full details for this item. Try another result.',
            );
            return;
          }
          product = full;
        }

        const profile = await getProfile();
        const { navigate, savePayload } = buildOffProductResult(
          product,
          id,
          profile.allergies,
        );
        const saved = await saveScan(savePayload);
        pushScan(saved).catch(() => {});
        router.push(navigate);
        clearFoodSearch();
      } catch {
        Alert.alert('Error', 'Something went wrong opening this product.');
      } finally {
        setOpeningOff(false);
      }
    })();
  };

  const addCatalogPick = (product: EdibleProduct, choice: 'eat' | 'avoid') => {
    const draft = buildCatalogPickItem(product, choice);
    void (async () => {
      const saved = await saveScan(draft);
      pushScan(saved).catch(() => {});
      clearFoodSearch();
    })();
  };

  const onPickProduct = (product: EdibleProduct) => {
    Alert.alert(
      product.name,
      'Add this edible to your History lists?',
      [
        {
          text: 'Will eat',
          onPress: () => addCatalogPick(product, 'eat'),
        },
        {
          text: 'Will not eat',
          style: 'destructive',
          onPress: () => addCatalogPick(product, 'avoid'),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  return (
    <>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 18,
          paddingTop: insets.top + 4,
          paddingBottom: 140 + insets.bottom,
        }}
      >
        {/* 🔹 Header */}
        <Animated.View
          style={[
            styles.header,
            {
              opacity: headerOpacity,
              transform: [{ translateY: headerTranslate }],
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.name} numberOfLines={1}>
              {name} <Text style={styles.wave}>👋</Text>
            </Text>
          </View>

          <Pressable
            onPress={() => setDrawerOpen(true)}
            style={({ pressed }) => [
              styles.profileIcon,
              pressed && { opacity: 0.7, transform: [{ scale: 0.94 }] },
            ]}
            hitSlop={8}
          >
            <Ionicons name="leaf" size={20} color="#fff" />
          </Pressable>
        </Animated.View>

        {/* 🔹 Stats */}
        <Animated.View
          style={[
            styles.statsRow,
            {
              opacity: statsOpacity,
              transform: [{ translateY: statsTranslate }],
            },
          ]}
        >
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.scanned}</Text>
            <Text style={styles.statLabel}>Scanned</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.consumed}</Text>
            <Text style={styles.statLabel}>Consumed</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#e74c3c' }]}>
              {stats.avoided}
            </Text>
            <Text style={styles.statLabel}>Avoided</Text>
          </View>
        </Animated.View>

        <Animated.View style={{ opacity: cardsOpacity }}>
          {/* 🔹 Search edible catalog (healthy + packaged foods) */}
          <View style={styles.searchCard}>
            <View style={styles.searchInner}>
              <Ionicons name="globe-outline" size={18} color="#0f9d8a" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search any food (fruit, veg, packaged…)…"
                placeholderTextColor="#9aa6a3"
                value={foodSearch}
                onChangeText={setFoodSearch}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                editable={!openingOff}
              />
              {searchLoading && (
                <ActivityIndicator size="small" color="#0f9d8a" />
              )}
              {foodSearch.length > 0 && !searchLoading && (
                <Pressable onPress={clearFoodSearch} hitSlop={8}>
                  <Ionicons name="close-circle" size={20} color="#bbb" />
                </Pressable>
              )}
            </View>
            <Text style={styles.searchAttribution}>
              Combines Fruityvice (fruits), a whole-food reference list, and Open
              Food Facts (packaged). Tap any row for the full detail screen.
            </Text>
            {searchError && (
              <Text style={styles.searchError}>{searchError}</Text>
            )}
            {(unifiedHits.length > 0 || catalogHits.length > 0) && (
              <View style={styles.searchResults}>
                {unifiedHits.length > 0 && (
                  <>
                    <Text style={styles.searchSectionLabel}>
                      Fruits, whole foods and packaged
                    </Text>
                    {unifiedHits.map((hit) => (
                      <Pressable
                        key={hit.key}
                        style={({ pressed }) => [
                          styles.searchRow,
                          pressed && { opacity: 0.75 },
                        ]}
                        onPress={() => openUnifiedHit(hit)}
                        disabled={openingOff}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.searchRowTitle}>{hit.title}</Text>
                          <Text style={styles.searchRowSub} numberOfLines={2}>
                            {hit.subtitle}
                          </Text>
                        </View>
                        <Ionicons
                          name="open-outline"
                          size={22}
                          color="#0f9d8a"
                        />
                      </Pressable>
                    ))}
                  </>
                )}
                {catalogHits.length > 0 && (
                  <>
                    <Text
                      style={[
                        styles.searchSectionLabel,
                        unifiedHits.length > 0 && { marginTop: 12 },
                      ]}
                    >
                      Your in-app catalog
                    </Text>
                    {catalogHits.map((p) => (
                      <Pressable
                        key={p.catalogId}
                        style={({ pressed }) => [
                          styles.searchRow,
                          pressed && { opacity: 0.75 },
                        ]}
                        onPress={() => onPickProduct(p)}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.searchRowTitle}>{p.name}</Text>
                          <Text style={styles.searchRowSub} numberOfLines={1}>
                            {p.source === 'healthy' ? 'Whole food' : 'Packaged'}{' '}
                            · {p.subtitle}
                          </Text>
                        </View>
                        <Ionicons
                          name="add-circle-outline"
                          size={22}
                          color="#0f9d8a"
                        />
                      </Pressable>
                    ))}
                  </>
                )}
              </View>
            )}
            {foodSearch.trim().length >= 2 &&
              !searchLoading &&
              unifiedHits.length === 0 &&
              catalogHits.length === 0 &&
              !searchError && (
                <Text style={styles.searchEmpty}>
                  No matches — try another spelling or a simpler word.
                </Text>
              )}
          </View>

          {/* 🔹 Info / Quote Card with interactive nutrition chips */}
          <View style={styles.infoCard}>
            <View style={styles.infoHeaderRow}>
              <Ionicons name="bulb" size={16} color="#fff" />
              <Text style={styles.infoBadge}>DAILY INSIGHT</Text>
            </View>
            <Text style={styles.infoTitle}>{quote}</Text>
            <Text style={styles.infoSubtitle}>
              Tap a nutrient to see what science actually says about it.
            </Text>

            <View style={styles.chipsRow}>
              {NUTRITION_TOPICS.slice(0, 3).map((t) => (
                <Pressable
                  key={t.id}
                  style={({ pressed }) => [
                    styles.infoChip,
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => setSelectedTopic(t)}
                >
                  <Ionicons name={t.icon} size={14} color="#fff" />
                  <Text style={styles.infoChipText}>
                    {t.title.split(' ')[1]}
                  </Text>
                </Pressable>
              ))}
              <Pressable
                style={({ pressed }) => [
                  styles.infoChip,
                  styles.infoChipMore,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() =>
                  setSelectedTopic(
                    NUTRITION_TOPICS[NUTRITION_TOPICS.length - 1],
                  )
                }
              >
                <Ionicons name="leaf" size={14} color="#fff" />
                <Text style={styles.infoChipText}>Fiber</Text>
              </Pressable>
            </View>
          </View>

          {/* 🔹 Section Title */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>⭐ Top Healthy Indian Snacks</Text>
            <Text style={styles.sectionHint}>Tap a card for full details</Text>
          </View>

          {/* 🔹 Snack Cards */}
          <View style={styles.cardGrid}>
            {HEALTHY_SNACKS.map((snack) => (
              <FoodCard
                key={snack.id}
                snack={snack}
                onPress={() => setSelectedSnack(snack)}
              />
            ))}
          </View>
        </Animated.View>
      </ScrollView>

      <FoodDetailModal
        snack={selectedSnack}
        visible={selectedSnack !== null}
        onClose={() => setSelectedSnack(null)}
      />

      <NutritionInfoModal
        topic={selectedTopic}
        visible={selectedTopic !== null}
        onClose={() => setSelectedTopic(null)}
      />

      <SideDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7f6',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  greeting: {
    color: '#7a8a86',
    fontSize: 13.5,
    letterSpacing: 0.4,
    fontWeight: '500',
  },
  name: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f1f1c',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  wave: {
    fontSize: 24,
  },
  profileIcon: {
    backgroundColor: '#0f9d8a',
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#0f9d8a',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 22,
  },
  statCard: {
    backgroundColor: '#fff',
    width: '31%',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  statNumber: { fontSize: 22, fontWeight: '800', color: '#1a1a1a' },
  statLabel: {
    fontSize: 11,
    color: '#888',
    marginTop: 3,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },

  searchCard: {
    marginTop: 18,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  searchInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },
  searchAttribution: {
    fontSize: 11,
    color: '#8a9693',
    marginTop: 10,
    lineHeight: 16,
    paddingHorizontal: 2,
  },
  searchError: {
    fontSize: 12,
    color: '#c0392b',
    marginTop: 8,
  },
  searchEmpty: {
    fontSize: 12,
    color: '#888',
    marginTop: 10,
    fontStyle: 'italic',
  },
  searchSectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0f9d8a',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#0f1f1c',
    paddingVertical: 8,
  },
  searchResults: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eef2f0',
    paddingTop: 6,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  searchRowTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  searchRowSub: {
    fontSize: 11,
    color: '#888',
    marginTop: 2,
  },

  infoCard: {
    backgroundColor: '#0f9d8a',
    marginTop: 16,
    borderRadius: 20,
    padding: 18,
  },
  infoHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  infoBadge: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    opacity: 0.9,
  },
  infoTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 23,
  },
  infoSubtitle: {
    color: '#d4f5ec',
    marginTop: 6,
    fontSize: 12,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 14,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  infoChipMore: {
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  infoChipText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },

  sectionHeader: {
    marginTop: 26,
    marginBottom: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionHint: {
    fontSize: 11,
    color: '#888',
  },

  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 12,
  },
});
