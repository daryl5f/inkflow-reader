import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppChromePalette } from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { AppLanguage, MainTabId } from '../types/book';

interface BottomTabBarProps {
  activeTab: MainTabId;
  chrome: AppChromePalette;
  language: AppLanguage;
  onSelectTab: (tab: MainTabId) => void;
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

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  chrome,
  language,
  onSelectTab,
}) => {
  const insets = useSafeAreaInsets();
  const t = TRANSLATIONS[language];

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: chrome.tabBarBg,
          borderTopColor: chrome.separator,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      <View style={styles.innerRow}>
        {TAB_ITEMS.map((item) => {
          const active = activeTab === item.id;
          const label = t.tabs[item.id];
          const color = active ? chrome.accentText : chrome.secondaryLabel;

          return (
            <TouchableOpacity
              key={item.id}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              activeOpacity={0.75}
              onPress={() => onSelectTab(item.id)}
              style={styles.tabBtn}
            >
              <Ionicons
                name={active ? item.iconActive : item.iconInactive}
                size={23}
                color={color}
              />
              <Text style={[styles.tabLabel, { color, fontWeight: active ? '700' : '500' }]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
  },
  innerRow: {
    flexDirection: 'row',
    maxWidth: 760,
    width: '100%',
    alignSelf: 'center',
  },
  tabBtn: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
  },
});
