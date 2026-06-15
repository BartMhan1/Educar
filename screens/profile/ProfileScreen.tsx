import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert,
    Platform,
    Modal,
    TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Colors';
import { useApp } from '../../context/AppContext';
import { COUNTRIES, EXAM_BODIES } from '../../constants/Curriculum';
import { getSavedExplanations } from '../../utils/storage';
import { router } from 'expo-router';

const colors = Colors.light;

export default function ProfileScreen() {
    const { profile, setProfile, notes, logout } = useApp();
    const [showEditModal, setShowEditModal] = useState(false);
    const [editField, setEditField] = useState<string>('');
    const [editValue, setEditValue] = useState<string>('');
    const [savedCount, setSavedCount] = useState(0);

    React.useEffect(() => {
        getSavedExplanations().then((items) => setSavedCount(items.length));
    }, []);

    const country = COUNTRIES.find((c) => c.code === profile?.country);
    const examBody = profile?.examBody ? EXAM_BODIES[profile.examBody] : null;

    const handleEditField = (field: string, currentValue: string) => {
        setEditField(field);
        setEditValue(currentValue);
        setShowEditModal(true);
    };

    const saveField = async () => {
        if (!profile) return;
        const updated = { ...profile, [editField]: editValue };
        await setProfile(updated);
        setShowEditModal(false);
    };

    const updateTheme = async (theme: 'light' | 'dark' | 'auto') => {
        if (!profile) return;
        await setProfile({ ...profile, theme });
    };

    const handleLogOut = () => {
        Alert.alert(
            'Log Out',
            'Are you sure you want to sign out?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Log Out',
                    style: 'destructive',
                    onPress: async () => {
                        await logout();
                        router.replace('/onboarding');
                    },
                },
            ]
        );
    };

    const statCards = [
        { icon: 'document-text', label: 'Notes', value: notes.length.toString(), color: '#000000' },
        { icon: 'bookmark', label: 'Saved', value: savedCount.toString(), color: '#000000' },
        { icon: 'school', label: 'Exam', value: profile?.examBody || '-', color: '#000000' },
        { icon: 'globe', label: 'Country', value: country?.flag || '🌍', color: '#000000' },
    ];

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Profile</Text>
                </View>

                {/* Profile Card */}
                <View style={styles.profileCard}>
                    <View style={styles.avatarContainer}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                                {profile?.name?.charAt(0)?.toUpperCase() || '?'}
                            </Text>
                        </View>
                    </View>

                    <Text style={styles.profileName}>{profile?.name || 'Student'}</Text>
                    <Text style={styles.profileEmail}>{profile?.email || 'No email'}</Text>

                    <View style={styles.profileBadges}>
                        <View style={styles.profileBadge}>
                            <Text style={styles.profileBadgeText}>
                                {country?.flag} {country?.name}
                            </Text>
                        </View>
                        <View style={styles.profileBadge}>
                            <Text style={styles.profileBadgeText}>
                                {examBody?.name} • {profile?.grade}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Stats */}
                <View style={styles.statsGrid}>
                    {statCards.map((stat, index) => (
                        <View key={index} style={styles.statCard}>
                            <View style={styles.statIcon}>
                                <Ionicons name={stat.icon as any} size={20} color={stat.color} />
                            </View>
                            <Text style={styles.statValue}>{stat.value}</Text>
                            <Text style={styles.statLabel}>{stat.label}</Text>
                        </View>
                    ))}
                </View>

                {/* Settings Sections */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Academic Settings</Text>

                    <TouchableOpacity
                        style={styles.settingItem}
                        onPress={() => handleEditField('subject', profile?.subject || '')}
                        activeOpacity={0.7}
                    >
                        <View style={styles.settingLeft}>
                            <View style={styles.settingIcon}>
                                <Ionicons name="book-outline" size={18} color="#000" />
                            </View>
                            <View>
                                <Text style={styles.settingLabel}>Primary Subject</Text>
                                <Text style={styles.settingValue}>{profile?.subject}</Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.settingItem}
                        onPress={() => handleEditField('grade', profile?.grade || '')}
                        activeOpacity={0.7}
                    >
                        <View style={styles.settingLeft}>
                            <View style={styles.settingIcon}>
                                <Ionicons name="school-outline" size={18} color="#000" />
                            </View>
                            <View>
                                <Text style={styles.settingLabel}>Grade Level</Text>
                                <Text style={styles.settingValue}>{profile?.grade}</Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                    </TouchableOpacity>
                </View>

                {/* App Settings */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>App Preferences</Text>

                    <TouchableOpacity
                        style={styles.settingItem}
                        onPress={() => router.push('/settings')}
                        activeOpacity={0.7}
                    >
                        <View style={styles.settingLeft}>
                            <View style={[styles.settingIcon, { backgroundColor: '#F3F4F6' }]}>
                                <Ionicons name="settings-outline" size={18} color="#000" />
                            </View>
                            <View>
                                <Text style={styles.settingLabel}>General Settings</Text>
                                <Text style={styles.settingValue}>Theme, Voice & Appearance</Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                    </TouchableOpacity>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Account & Privacy</Text>

                    <TouchableOpacity
                        style={styles.settingItem}
                        onPress={() => handleEditField('name', profile?.name || '')}
                        activeOpacity={0.7}
                    >
                        <View style={styles.settingLeft}>
                            <View style={styles.settingIcon}>
                                <Ionicons name="person-outline" size={18} color="#000" />
                            </View>
                            <View>
                                <Text style={styles.settingLabel}>Name</Text>
                                <Text style={styles.settingValue}>{profile?.name}</Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.settingItem}
                        onPress={handleLogOut}
                        activeOpacity={0.7}
                    >
                        <View style={styles.settingLeft}>
                            <View style={[styles.settingIcon, { backgroundColor: '#FEE2E2' }]}>
                                <Ionicons name="log-out-outline" size={18} color="#DC2626" />
                            </View>
                            <View>
                                <Text style={[styles.settingLabel, { color: '#DC2626' }]}>Log Out</Text>
                                <Text style={styles.settingValue}>Sign out of your account</Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                    </TouchableOpacity>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Educar AI</Text>
                    <Text style={styles.footerSubtext}>Professional Learning Assistant • v1.0.0</Text>
                </View>
            </ScrollView>

            {/* Edit Modal */}
            <Modal visible={showEditModal} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>
                            Update {editField.charAt(0).toUpperCase() + editField.slice(1)}
                        </Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={styles.modalInput}
                                value={editValue}
                                onChangeText={setEditValue}
                                autoFocus
                                placeholder="Enter value..."
                            />
                        </View>
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={styles.modalCancelBtn}
                                onPress={() => setShowEditModal(false)}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.modalSaveBtn} onPress={saveField}>
                                <Text style={styles.modalSaveText}>Update</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    scrollContent: {
        paddingTop: Platform.OS === 'ios' ? 60 : 48,
        paddingHorizontal: 20,
        paddingBottom: 100,
    },
    header: {
        marginBottom: 24,
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: '800',
        color: '#000000',
        letterSpacing: -1,
    },
    profileCard: {
        borderRadius: 24,
        padding: 32,
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#000000',
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 6,
    },
    avatarContainer: {
        marginBottom: 16,
    },
    avatar: {
        width: 88,
        height: 88,
        borderRadius: 30,
        backgroundColor: '#000000',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 36,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    editAvatarBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#000',
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#FFF',
    },
    profileName: {
        fontSize: 24,
        fontWeight: '800',
        color: '#000000',
        marginBottom: 4,
    },
    profileEmail: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 20,
    },
    profileBadges: {
        flexDirection: 'row',
        gap: 8,
        flexWrap: 'wrap',
        justifyContent: 'center',
    },
    profileBadge: {
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    profileBadgeText: {
        fontSize: 12,
        color: '#374151',
        fontWeight: '700',
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 32,
    },
    statCard: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    statIcon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    statValue: {
        fontSize: 18,
        fontWeight: '800',
        color: '#000000',
    },
    statLabel: {
        fontSize: 11,
        color: '#6B7280',
        marginTop: 4,
        fontWeight: '600',
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: '#6B7280',
        marginBottom: 12,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    settingItemStatic: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    brightnessSliderTrack: {
        height: 6,
        backgroundColor: '#F3F4F6',
        borderRadius: 3,
        marginTop: 12,
        position: 'relative',
    },
    brightnessSliderFill: {
        height: '100%',
        backgroundColor: '#000',
        borderRadius: 3,
    },
    brightnessSliderThumb: {
        position: 'absolute',
        top: -5,
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: '#FFF',
        borderWidth: 2,
        borderColor: '#000',
        marginLeft: -8,
    },
    themeSelector: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 4,
    },
    themeOption: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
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
    settingLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        flex: 1,
    },
    settingIcon: {
        width: 38,
        height: 38,
        borderRadius: 12,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    settingLabel: {
        fontSize: 15,
        fontWeight: '700',
        color: '#111827',
    },
    settingValue: {
        fontSize: 13,
        color: '#6B7280',
        marginTop: 2,
    },
    footer: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    footerText: {
        fontSize: 16,
        fontWeight: '800',
        color: '#000000',
    },
    footerSubtext: {
        fontSize: 12,
        color: '#9CA3AF',
        marginTop: 4,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    modalCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 32,
        width: '100%',
        borderWidth: 1,
        borderColor: '#000000',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#000000',
        marginBottom: 24,
        textAlign: 'center',
    },
    inputWrapper: {
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        paddingHorizontal: 16,
        marginBottom: 24,
    },
    modalInput: {
        height: 52,
        fontSize: 16,
        color: '#000000',
    },
    modalActions: {
        flexDirection: 'row',
        gap: 12,
    },
    modalCancelBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    modalCancelText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#374151',
    },
    modalSaveBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: '#000000',
        alignItems: 'center',
    },
    modalSaveText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#FFFFFF',
    },
});
