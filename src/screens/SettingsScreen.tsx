import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ACCENT_ORDER,
  ACCENT_PRESETS,
  AppChromePalette,
} from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import {
  AccentColorId,
  AppLanguage,
  AppearanceMode,
  AppPreferences,
} from '../types/book';

interface SettingsScreenProps {
  preferences: AppPreferences;
  chrome: AppChromePalette;
  onUpdatePreferences: (patch: Partial<AppPreferences>) => void;
}

const GOAL_OPTIONS = [15, 30, 45, 60];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  preferences,
  chrome,
  onUpdatePreferences,
}) => {
  const insets = useSafeAreaInsets();
  const t = TRANSLATIONS[preferences.language];

  const [guideVisible, setGuideVisible] = useState(false);
  const [aboutVisible, setAboutVisible] = useState(false);

  const appearanceOptions: { id: AppearanceMode; label: string }[] = [
    { id: 'system', label: t.settings.appearanceSystem },
    { id: 'light', label: t.settings.appearanceLight },
    { id: 'dark', label: t.settings.appearanceDark },
  ];

  const languageOptions: { id: AppLanguage; label: string }[] = [
    { id: 'zh', label: t.settings.languageZh },
    { id: 'en', label: t.settings.languageEn },
  ];

  return (
    <View style={[styles.root, { backgroundColor: chrome.groupedBg, paddingTop: insets.top }]}>
      <View style={styles.maxWidthWrap}>
        {/* iOS Large Title Header */}
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.largeTitle, { color: chrome.label }]}>
            {t.settings.title}
          </Text>
          <Text style={[styles.subtitle, { color: chrome.secondaryLabel }]}>
            {t.settings.subtitle}
          </Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 116 }]}
        >
          {/* Section 1: General & Goal */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionHeader, { color: chrome.secondaryLabel }]}>
              {t.settings.sectionGeneral}
            </Text>
            <View style={[styles.groupCard, { backgroundColor: chrome.cardBg }]}>
              {/* Language Switcher */}
              <View style={styles.settingBlockRow}>
                <View style={styles.rowHeader}>
                  <View style={[styles.iconBadge, { backgroundColor: '#0071EC' }]}>
                    <Ionicons name="language" size={17} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.rowTitle, { color: chrome.label }]}>
                    {t.settings.language}
                  </Text>
                </View>

                <View style={[styles.segmentTrack, { backgroundColor: chrome.segmentTrack }]}>
                  {languageOptions.map((opt) => {
                    const active = preferences.language === opt.id;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        onPress={() => onUpdatePreferences({ language: opt.id })}
                        style={[
                          styles.segmentBtn,
                          active && [
                            styles.segmentBtnActive,
                            { backgroundColor: chrome.segmentSelected },
                          ],
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentText,
                            {
                              color: active ? chrome.label : chrome.secondaryLabel,
                              fontWeight: active ? '600' : '500',
                            },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={[styles.separator, { backgroundColor: chrome.separator }]} />

              {/* Daily Goal */}
              <View style={styles.settingBlockRow}>
                <View style={styles.rowHeader}>
                  <View style={[styles.iconBadge, { backgroundColor: '#1E7249' }]}>
                    <Ionicons name="flag" size={17} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.rowTitle, { color: chrome.label }]}>
                    {t.settings.dailyGoal}
                  </Text>
                  <Text style={[styles.rowRightValue, { color: chrome.accentText }]}>
                    {t.settings.goalMinutes(preferences.dailyGoalMinutes)}
                  </Text>
                </View>

                <View style={[styles.segmentTrack, { backgroundColor: chrome.segmentTrack }]}>
                  {GOAL_OPTIONS.map((mins) => {
                    const active = preferences.dailyGoalMinutes === mins;
                    return (
                      <TouchableOpacity
                        key={mins}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        onPress={() => onUpdatePreferences({ dailyGoalMinutes: mins })}
                        style={[
                          styles.segmentBtn,
                          active && [
                            styles.segmentBtnActive,
                            { backgroundColor: chrome.segmentSelected },
                          ],
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentText,
                            {
                              color: active ? chrome.label : chrome.secondaryLabel,
                              fontWeight: active ? '600' : '500',
                            },
                          ]}
                        >
                          {mins}m
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          </View>

          {/* Section 2: Appearance & Color Theme */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionHeader, { color: chrome.secondaryLabel }]}>
              {t.settings.sectionAppearance}
            </Text>
            <View style={[styles.groupCard, { backgroundColor: chrome.cardBg }]}>
              {/* Dark Mode */}
              <View style={styles.settingBlockRow}>
                <View style={styles.rowHeader}>
                  <View style={[styles.iconBadge, { backgroundColor: '#3A3A40' }]}>
                    <Ionicons name="moon" size={16} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.rowTitle, { color: chrome.label }]}>
                    {t.settings.darkMode}
                  </Text>
                </View>

                <View style={[styles.segmentTrack, { backgroundColor: chrome.segmentTrack }]}>
                  {appearanceOptions.map((opt) => {
                    const active = preferences.appearance === opt.id;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        onPress={() => onUpdatePreferences({ appearance: opt.id })}
                        style={[
                          styles.segmentBtn,
                          active && [
                            styles.segmentBtnActive,
                            { backgroundColor: chrome.segmentSelected },
                          ],
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentText,
                            {
                              color: active ? chrome.label : chrome.secondaryLabel,
                              fontWeight: active ? '600' : '500',
                            },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={[styles.separator, { backgroundColor: chrome.separator }]} />

              {/* Accent Color Theme */}
              <View style={styles.settingBlockRow}>
                <View style={styles.rowHeader}>
                  <View style={[styles.iconBadge, { backgroundColor: chrome.accentFill }]}>
                    <Ionicons name="color-palette" size={17} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.rowTitle, { color: chrome.label }]}>
                    {t.settings.accentColor}
                  </Text>
                  <Text style={[styles.rowRightValue, { color: chrome.accentText }]}>
                    {t.settings.accentNames[preferences.accentColor]}
                  </Text>
                </View>

                <View style={styles.swatchRow}>
                  {ACCENT_ORDER.map((id: AccentColorId) => {
                    const preset = ACCENT_PRESETS[id];
                    const fill = chrome.isDark ? preset.darkFill : preset.lightFill;
                    const active = preferences.accentColor === id;
                    return (
                      <TouchableOpacity
                        key={id}
                        accessibilityRole="radio"
                        accessibilityLabel={t.settings.accentNames[id]}
                        accessibilityState={{ selected: active }}
                        onPress={() => onUpdatePreferences({ accentColor: id })}
                        style={styles.swatchItem}
                      >
                        <View
                          style={[
                            styles.swatchRing,
                            {
                              borderColor: active ? fill : 'transparent',
                            },
                          ]}
                        >
                          <View style={[styles.swatchDot, { backgroundColor: fill }]}>
                            {active ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
                          </View>
                        </View>
                        <Text
                          style={[
                            styles.swatchLabel,
                            {
                              color: active ? chrome.label : chrome.secondaryLabel,
                              fontWeight: active ? '700' : '500',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {t.settings.accentNames[id]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          </View>

          {/* Section 3: Help & About */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionHeader, { color: chrome.secondaryLabel }]}>
              {t.settings.sectionHelp}
            </Text>
            <View style={[styles.groupCard, { backgroundColor: chrome.cardBg }]}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setGuideVisible(true)}
                style={styles.navRow}
              >
                <View style={[styles.iconBadge, { backgroundColor: '#A45318' }]}>
                  <Ionicons name="compass" size={17} color="#FFFFFF" />
                </View>
                <View style={styles.navRowText}>
                  <Text style={[styles.rowTitle, { color: chrome.label }]}>
                    {t.settings.userGuide}
                  </Text>
                  <Text style={[styles.rowSub, { color: chrome.secondaryLabel }]}>
                    {t.settings.userGuideSub}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={chrome.secondaryLabel} />
              </TouchableOpacity>

              <View style={[styles.separator, { backgroundColor: chrome.separator }]} />

              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setAboutVisible(true)}
                style={styles.navRow}
              >
                <View style={[styles.iconBadge, { backgroundColor: '#5244D8' }]}>
                  <Ionicons name="information" size={18} color="#FFFFFF" />
                </View>
                <View style={styles.navRowText}>
                  <Text style={[styles.rowTitle, { color: chrome.label }]}>
                    {t.settings.aboutUs}
                  </Text>
                  <Text style={[styles.rowSub, { color: chrome.secondaryLabel }]}>
                    {t.settings.aboutUsSub}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={chrome.secondaryLabel} />
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </View>

      {/* User Guide Sheet */}
      <Modal
        visible={guideVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setGuideVisible(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setGuideVisible(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: chrome.elevatedBg }]}
            onPress={() => {}}
          >
            <View style={styles.grabberRow}>
              <View style={[styles.grabber, { backgroundColor: chrome.grabber }]} />
            </View>
            <View style={[styles.sheetNavBar, { borderBottomColor: chrome.separator }]}>
              <View style={styles.sheetNavSide} />
              <Text style={[styles.sheetNavTitle, { color: chrome.label }]}>
                {t.settings.guideTitle}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setGuideVisible(false)}
                style={[styles.sheetNavSide, styles.sheetNavRight]}
              >
                <Text style={[styles.sheetDoneText, { color: chrome.accentText }]}>
                  {t.settings.done}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.sheetScrollContent}>
              {t.settings.guideSteps.map((step) => (
                <View
                  key={step.title}
                  style={[styles.guideCard, { backgroundColor: chrome.groupedBg }]}
                >
                  <View style={[styles.guideIconWrap, { backgroundColor: chrome.accentSoft }]}>
                    <Ionicons
                      name={step.icon as keyof typeof Ionicons.glyphMap}
                      size={20}
                      color={chrome.accentOnSoft}
                    />
                  </View>
                  <View style={styles.guideTextCol}>
                    <Text style={[styles.guideStepTitle, { color: chrome.label }]}>
                      {step.title}
                    </Text>
                    <Text style={[styles.guideStepBody, { color: chrome.secondaryLabel }]}>
                      {step.body}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* About Us Sheet */}
      <Modal
        visible={aboutVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAboutVisible(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setAboutVisible(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: chrome.elevatedBg }]}
            onPress={() => {}}
          >
            <View style={styles.grabberRow}>
              <View style={[styles.grabber, { backgroundColor: chrome.grabber }]} />
            </View>
            <View style={[styles.sheetNavBar, { borderBottomColor: chrome.separator }]}>
              <View style={styles.sheetNavSide} />
              <Text style={[styles.sheetNavTitle, { color: chrome.label }]}>
                {t.settings.aboutTitle}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setAboutVisible(false)}
                style={[styles.sheetNavSide, styles.sheetNavRight]}
              >
                <Text style={[styles.sheetDoneText, { color: chrome.accentText }]}>
                  {t.settings.done}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.sheetScrollContent}>
              <View style={styles.aboutHero}>
                <View style={[styles.appEmblem, { backgroundColor: chrome.accentFill }]}>
                  <Ionicons name="book" size={34} color="#FFFFFF" />
                </View>
                <Text style={[styles.aboutAppName, { color: chrome.label }]}>{t.appName}</Text>
                <Text style={[styles.aboutTagline, { color: chrome.accentText }]}>
                  {t.settings.aboutTagline}
                </Text>
                <Text style={[styles.aboutVersion, { color: chrome.secondaryLabel }]}>
                  {t.settings.aboutVersion}
                </Text>
              </View>

              <Text style={[styles.aboutBody, { color: chrome.label }]}>
                {t.settings.aboutDesc}
              </Text>

              <View style={[styles.aboutInfoCard, { backgroundColor: chrome.groupedBg }]}>
                <View style={styles.aboutInfoHeader}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={chrome.accentText} />
                  <Text style={[styles.aboutInfoTitle, { color: chrome.label }]}>
                    {t.settings.aboutPrivacyTitle}
                  </Text>
                </View>
                <Text style={[styles.aboutInfoDesc, { color: chrome.secondaryLabel }]}>
                  {t.settings.aboutPrivacyDesc}
                </Text>
              </View>

              <View style={[styles.aboutInfoCard, { backgroundColor: chrome.groupedBg }]}>
                <View style={styles.aboutInfoHeader}>
                  <Ionicons name="layers-outline" size={18} color={chrome.accentText} />
                  <Text style={[styles.aboutInfoTitle, { color: chrome.label }]}>
                    {t.settings.aboutFormatsTitle}
                  </Text>
                </View>
                <Text style={[styles.aboutInfoDesc, { color: chrome.secondaryLabel }]}>
                  {t.settings.aboutFormatsDesc}
                </Text>
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  maxWidthWrap: {
    flex: 1,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
  },
  largeTitle: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 20,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 4,
  },
  groupCard: {
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  settingBlockRow: {
    padding: 16,
    gap: 12,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  rowRightValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 56,
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    height: 42,
    gap: 2,
  },
  segmentBtn: {
    flex: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  segmentText: {
    fontSize: 14,
  },
  swatchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  swatchItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  swatchRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchLabel: {
    fontSize: 11,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 60,
    gap: 12,
  },
  navRowText: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '84%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  grabberRow: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
  },
  sheetNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetNavSide: {
    minWidth: 56,
    height: 44,
    justifyContent: 'center',
  },
  sheetNavRight: {
    alignItems: 'flex-end',
  },
  sheetNavTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  sheetDoneText: {
    fontSize: 17,
    fontWeight: '600',
  },
  sheetScrollContent: {
    padding: 20,
    gap: 12,
    paddingBottom: 34,
  },
  guideCard: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 14,
    gap: 12,
    alignItems: 'flex-start',
  },
  guideIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideTextCol: {
    flex: 1,
    gap: 4,
  },
  guideStepTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  guideStepBody: {
    fontSize: 13,
    lineHeight: 20,
  },
  aboutHero: {
    alignItems: 'center',
    paddingVertical: 10,
    gap: 6,
  },
  appEmblem: {
    width: 68,
    height: 68,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 4,
  },
  aboutAppName: {
    fontSize: 22,
    fontWeight: '700',
  },
  aboutTagline: {
    fontSize: 14,
    fontWeight: '600',
  },
  aboutVersion: {
    fontSize: 12,
  },
  aboutBody: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 4,
  },
  aboutInfoCard: {
    padding: 14,
    borderRadius: 14,
    gap: 6,
  },
  aboutInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aboutInfoTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  aboutInfoDesc: {
    fontSize: 13,
    lineHeight: 20,
  },
});
