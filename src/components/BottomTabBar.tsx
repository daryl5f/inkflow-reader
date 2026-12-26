import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppChromePalette } from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { AppLanguage, MainTabId } from '../types/book';

export const MAIN_TAB_ORDER: MainTabId[] = ['bookshelf', 'stats', 'settings'];

interface BottomTabBarProps {
  activeTab: MainTabId;
  chrome: AppChromePalette;
  language: AppLanguage;
  onSelectTab: (tab: MainTabId) => void;
  /** Optional shared Animated.Value (0..2) so page track glides in 1:1 lockstep during drag/tap */
  tabProgress?: Animated.Value;
}

const TAB_ITEMS: {
  id: MainTabId;
  iconActive: keyof typeof Ionicons.glyphMap;
  iconInactive: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 'bookshelf', iconActive: 'book', iconInactive: 'book-outline' },
  { id: 'stats', iconActive: 'stats-chart', iconInactive: 'stats-chart-outline' },
  { id: 'settings', iconActive: 'settings', iconInactive: 'settings-outline' },
];

const CAPSULE_INNER_PAD = 4;

function triggerSelectionHaptic() {
  if (Platform.OS === 'web') return;
  try {
    Haptics.selectionAsync().catch(() => {});
  } catch {
    // Ignore if haptics unavailable
  }
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  chrome,
  language,
  onSelectTab,
  tabProgress,
}) => {
  const insets = useSafeAreaInsets();
  const t = TRANSLATIONS[language];
  const activeIndex = Math.max(0, MAIN_TAB_ORDER.indexOf(activeTab));

  const [trackWidth, setTrackWidth] = useState(0);
  const [reduceTransparency, setReduceTransparency] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const internalProgress = useRef(new Animated.Value(activeIndex)).current;
  const progress = tabProgress ?? internalProgress;
  const lensScaleX = useRef(new Animated.Value(1)).current;
  const lensScaleY = useRef(new Animated.Value(1)).current;
  const iconScales = useRef(TAB_ITEMS.map(() => new Animated.Value(1))).current;

  const isDraggingRef = useRef(false);
  const dragStartIndexRef = useRef(activeIndex);
  const lastHapticIndexRef = useRef(activeIndex);
  const activeIndexRef = useRef(activeIndex);
  const trackWidthRef = useRef(trackWidth);
  const reduceMotionRef = useRef(reduceMotion);
  const onSelectTabRef = useRef(onSelectTab);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    trackWidthRef.current = trackWidth;
  }, [trackWidth]);

  useEffect(() => {
    reduceMotionRef.current = reduceMotion;
  }, [reduceMotion]);

  useEffect(() => {
    onSelectTabRef.current = onSelectTab;
  }, [onSelectTab]);

  // Honor iOS Accessibility Reduce Transparency & Reduce Motion (Apple HIG Liquid Glass rule)
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceTransparencyEnabled?.()
      .then((val) => {
        if (mounted) setReduceTransparency(Boolean(val));
      })
      .catch(() => {});
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((val) => {
        if (mounted) setReduceMotion(Boolean(val));
      })
      .catch(() => {});

    const subTrans = AccessibilityInfo.addEventListener?.(
      'reduceTransparencyChanged',
      (val) => setReduceTransparency(Boolean(val))
    );
    const subMotion = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      (val) => setReduceMotion(Boolean(val))
    );
    return () => {
      mounted = false;
      subTrans?.remove?.();
      subMotion?.remove?.();
    };
  }, []);

  // Animate glass lens & icon spring whenever activeTab changes (unless currently thumb-dragging)
  useEffect(() => {
    if (isDraggingRef.current) return;

    if (reduceMotion) {
      progress.setValue(activeIndex);
      lensScaleX.setValue(1);
      lensScaleY.setValue(1);
      return;
    }

    Animated.parallel([
      Animated.spring(progress, {
        toValue: activeIndex,
        stiffness: 270,
        damping: 25,
        mass: 0.9,
        useNativeDriver: true,
      }),
      // Subtle Liquid Glass gelatin stretch during glide
      Animated.sequence([
        Animated.timing(lensScaleX, {
          toValue: 1.06,
          duration: 95,
          useNativeDriver: true,
        }),
        Animated.spring(lensScaleX, {
          toValue: 1,
          stiffness: 300,
          damping: 20,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(iconScales[activeIndex], {
          toValue: 1.12,
          duration: 95,
          useNativeDriver: true,
        }),
        Animated.spring(iconScales[activeIndex], {
          toValue: 1,
          stiffness: 320,
          damping: 18,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [activeIndex, progress, lensScaleX, lensScaleY, iconScales, reduceMotion]);

  // Interactive Liquid Glass thumb-scrubbing across the floating capsule (iOS 26 style)
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 7 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2,
        onPanResponderGrant: () => {
          isDraggingRef.current = true;
          dragStartIndexRef.current = activeIndexRef.current;
          lastHapticIndexRef.current = activeIndexRef.current;
          if (!reduceMotionRef.current) {
            Animated.parallel([
              Animated.spring(lensScaleX, {
                toValue: 1.07,
                stiffness: 340,
                damping: 22,
                useNativeDriver: true,
              }),
              Animated.spring(lensScaleY, {
                toValue: 1.05,
                stiffness: 340,
                damping: 22,
                useNativeDriver: true,
              }),
            ]).start();
          }
        },
        onPanResponderMove: (_, gesture) => {
          const w = trackWidthRef.current;
          if (w <= 0) return;
          const slotW = w / TAB_ITEMS.length;
          const rawIdx = dragStartIndexRef.current + gesture.dx / slotW;
          const clamped = Math.max(0, Math.min(TAB_ITEMS.length - 1, rawIdx));
          progress.setValue(clamped);

          const nearest = Math.round(clamped);
          if (nearest !== lastHapticIndexRef.current) {
            lastHapticIndexRef.current = nearest;
            triggerSelectionHaptic();
          }
        },
        onPanResponderRelease: (_, gesture) => {
          isDraggingRef.current = false;
          const w = trackWidthRef.current;
          const slotW = w > 0 ? w / TAB_ITEMS.length : 100;
          const rawIdx =
            dragStartIndexRef.current + gesture.dx / slotW + gesture.vx * 0.16;
          const targetIdx = Math.max(0, Math.min(TAB_ITEMS.length - 1, Math.round(rawIdx)));

          Animated.parallel([
            Animated.spring(lensScaleX, {
              toValue: 1,
              stiffness: 300,
              damping: 22,
              useNativeDriver: true,
            }),
            Animated.spring(lensScaleY, {
              toValue: 1,
              stiffness: 300,
              damping: 22,
              useNativeDriver: true,
            }),
            Animated.spring(progress, {
              toValue: targetIdx,
              stiffness: 270,
              damping: 25,
              mass: 0.9,
              useNativeDriver: true,
            }),
          ]).start();

          if (targetIdx !== activeIndexRef.current) {
            triggerSelectionHaptic();
            onSelectTabRef.current(MAIN_TAB_ORDER[targetIdx]);
          }
        },
        onPanResponderTerminate: () => {
          isDraggingRef.current = false;
          Animated.parallel([
            Animated.spring(lensScaleX, { toValue: 1, useNativeDriver: true }),
            Animated.spring(lensScaleY, { toValue: 1, useNativeDriver: true }),
            Animated.spring(progress, {
              toValue: activeIndexRef.current,
              stiffness: 270,
              damping: 25,
              useNativeDriver: true,
            }),
          ]).start();
        },
      }),
    [lensScaleX, lensScaleY, progress]
  );

  const slotWidth = trackWidth > 0 ? trackWidth / TAB_ITEMS.length : 0;
  const lensTranslateX = progress.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [0, slotWidth, slotWidth * 2],
    extrapolate: 'clamp',
  });

  // Calibrated Apple Liquid Glass surface tokens (light & dark + Reduce Transparency fallback)
  const glassTintBg = reduceTransparency
    ? chrome.isDark
      ? 'rgba(28, 28, 34, 0.96)'
      : 'rgba(255, 255, 255, 0.96)'
    : chrome.isDark
    ? 'rgba(28, 28, 36, 0.64)'
    : 'rgba(255, 255, 255, 0.68)';

  const glassRimBorder = chrome.isDark
    ? 'rgba(255, 255, 255, 0.16)'
    : 'rgba(255, 255, 255, 0.84)';

  const topSpecularColor = chrome.isDark
    ? 'rgba(255, 255, 255, 0.22)'
    : 'rgba(255, 255, 255, 0.95)';

  const lensBg = chrome.isDark
    ? 'rgba(255, 255, 255, 0.14)'
    : 'rgba(255, 255, 255, 0.86)';

  const lensBorder = chrome.isDark
    ? 'rgba(255, 255, 255, 0.24)'
    : 'rgba(255, 255, 255, 0.98)';

  // True CSS backdrop-filter glass refraction on Web (RN Web passes style directly)
  const webGlassBackdropStyle: ViewStyle =
    Platform.OS === 'web' && !reduceTransparency
      ? ({
          backdropFilter: 'blur(28px) saturate(180%)',
          WebkitBackdropFilter: 'blur(28px) saturate(180%)',
        } as unknown as ViewStyle)
      : {};

  const handlePressTab = (tab: MainTabId) => {
    if (tab !== activeTab) {
      triggerSelectionHaptic();
      onSelectTab(tab);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.floatingHost,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      <View
        accessibilityRole="tablist"
        {...panResponder.panHandlers}
        style={[
          styles.capsuleOuterShadow,
          {
            shadowOpacity: chrome.isDark ? 0.45 : 0.14,
          },
        ]}
      >
        <View
          style={[
            styles.capsuleShell,
            {
              backgroundColor: glassTintBg,
              borderColor: glassRimBorder,
            },
            webGlassBackdropStyle,
          ]}
        >
          {/* Real Native iOS UIVisualEffectView Frosted Glass */}
          {!reduceTransparency && Platform.OS !== 'web' ? (
            <BlurView
              intensity={chrome.isDark ? 65 : 78}
              tint={chrome.isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
              style={StyleSheet.absoluteFill}
            />
          ) : null}

          {/* Specular Top Edge Rim Highlight (Apple Liquid Glass signature) */}
          <View
            pointerEvents="none"
            style={[styles.topSpecularLine, { backgroundColor: topSpecularColor }]}
          />

          {/* Interactive Track + Sliding Liquid Glass Lens */}
          <View
            style={styles.track}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              if (w > 0 && Math.abs(w - trackWidth) > 0.5) {
                setTrackWidth(w);
              }
            }}
          >
            {slotWidth > 0 ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.activeLens,
                  {
                    width: slotWidth,
                    backgroundColor: lensBg,
                    borderColor: lensBorder,
                    transform: [
                      { translateX: lensTranslateX },
                      { scaleX: lensScaleX },
                      { scaleY: lensScaleY },
                    ],
                  },
                ]}
              >
                {/* Subtle accent wash inside active glass lens */}
                <View
                  style={[
                    StyleSheet.absoluteFill,
                    styles.lensAccentWash,
                    { backgroundColor: chrome.accentSoft },
                  ]}
                />
              </Animated.View>
            ) : null}

            {TAB_ITEMS.map((item, idx) => {
              const active = activeTab === item.id;
              const label = t.tabs[item.id];
              const color = active ? chrome.accentText : chrome.secondaryLabel;

              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="tab"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: active }}
                  onPress={() => handlePressTab(item.id)}
                  style={({ pressed }) => [
                    styles.tabBtn,
                    pressed && styles.tabBtnPressed,
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.tabInner,
                      { transform: [{ scale: iconScales[idx] }] },
                    ]}
                  >
                    <Ionicons
                      name={active ? item.iconActive : item.iconInactive}
                      size={22}
                      color={color}
                    />
                    <Text
                      style={[
                        styles.tabLabel,
                        { color, fontWeight: active ? '700' : '500' },
                      ]}
                      numberOfLines={1}
                    >
                      {label}
                    </Text>
                  </Animated.View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  floatingHost: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 4,
    alignItems: 'center',
    zIndex: 40,
  },
  capsuleOuterShadow: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 14,
  },
  capsuleShell: {
    height: 62,
    borderRadius: 32,
    borderWidth: 1,
    padding: CAPSULE_INNER_PAD,
    overflow: 'hidden',
    position: 'relative',
  },
  topSpecularLine: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1,
    opacity: 0.9,
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  activeLens: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  lensAccentWash: {
    opacity: 0.42,
    borderRadius: 28,
  },
  tabBtn: {
    flex: 1,
    height: '100%',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
  },
  tabBtnPressed: {
    opacity: 0.78,
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabLabel: {
    fontSize: 11,
    letterSpacing: 0.1,
  },
});
