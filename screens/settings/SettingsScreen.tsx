import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { router } from 'expo-router';

export default function SettingsScreen() {
    const { profile, setProfile } = useApp();

    const updateTheme = async (theme: 'light' | 'dark' | 'auto') => {
        if (!profile) return;
        await setProfile({ ...profile, theme });
    };

    return (
        <View style={styles.container}>
            {/* Custom Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={24} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Settings</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Appearance</Text>

                    <View style={styles.themeSelector}>
                        {(['light', 'dark', 'auto'] as const).map((t) => (
                            <TouchableOpacity
                                key={t}
                                style={[
                                    styles.themeOption,
                                    (profile?.theme || 'auto') === t && styles.themeOptionActive,
                                ]}
                                onPress={() => updateTheme(t)}
                            >
                                <Ionicons
                                    name={t === 'light' ? 'sunny' : t === 'dark' ? 'moon' : 'contrast'}
                                    size={18}
                                    color={(profile?.theme || 'auto') === t ? '#FFF' : '#6B7280'}
                                />
                                <Text
                                    style={[
                                        styles.themeOptionText,
                                        (profile?.theme || 'auto') === t && styles.themeOptionTextActive,
                                    ]}
                                >
                                    {t.charAt(0).toUpperCase() + t.slice(1)}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>App Info</Text>
                    <View style={styles.infoCard}>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Version</Text>
                            <Text style={styles.infoValue}>1.0.0 (Gold)</Text>
                        </View>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>AI Core</Text>
                            <Text style={styles.infoValue}>DeepSeek-V3</Text>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 60 : 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    backBtn: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#000',
    },
    scrollContent: {
        padding: 20,
    },
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: '#6B7280',
        marginBottom: 16,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    settingLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        flex: 1,
    },
    settingIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    themeSelector: {
        flexDirection: 'row',
        gap: 10,
    },
    themeOption: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        gap: 8,
    },
    themeOptionActive: {
        backgroundColor: '#000',
        borderColor: '#000',
    },
    themeOptionText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#6B7280',
    },
    themeOptionTextActive: {
        color: '#FFF',
    },
    infoCard: {
        backgroundColor: '#FAFAFA',
        borderRadius: 16,
        padding: 20,
        gap: 12,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    infoLabel: {
        fontSize: 14,
        color: '#6B7280',
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111827',
    },
});
