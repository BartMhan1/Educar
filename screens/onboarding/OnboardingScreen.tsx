import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Animated,
    Dimensions,
    KeyboardAvoidingView,
    Platform,
    StatusBar,
    Alert,
    Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Colors';
import { COUNTRIES, EXAM_BODIES, Country } from '../../constants/Curriculum';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../utils/supabase';
import { router } from 'expo-router';

const { width, height } = Dimensions.get('window');
const colors = Colors.light;

type OnboardingStep = 'welcome' | 'signup' | 'login' | 'country' | 'examBody' | 'grade' | 'subject';

export default function OnboardingScreen() {
    const { setProfile, completeOnboarding } = useApp();

    const [step, setStep] = useState<OnboardingStep>('welcome');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
    const [selectedExamBody, setSelectedExamBody] = useState('');
    const [selectedGrade, setSelectedGrade] = useState('');
    const [selectedSubject, setSelectedSubject] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [loginError, setLoginError] = useState('');

    const fadeAnim = useRef(new Animated.Value(1)).current;
    const slideAnim = useRef(new Animated.Value(0)).current;

    const animateTransition = (nextStep: OnboardingStep) => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: -30, duration: 200, useNativeDriver: true }),
        ]).start(() => {
            setStep(nextStep);
            slideAnim.setValue(30);
            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
                Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
            ]).start();
        });
    };

    const handleComplete = async () => {
        if (!selectedCountry) return;
        setIsSubmitting(true);
        try {
            const { error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: name,
                        country: selectedCountry.code,
                        exam_body: selectedExamBody,
                        grade: selectedGrade,
                        subject: selectedSubject,
                    }
                }
            });

            if (error) {
                if (error.message.includes('already registered')) {
                    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
                    if (signInError) {
                        Alert.alert('Authentication Error', signInError.message);
                        setIsSubmitting(false);
                        return;
                    }
                } else {
                    Alert.alert('Sign up Error', error.message);
                    setIsSubmitting(false);
                    return;
                }
            }

            await setProfile({
                name, email,
                country: selectedCountry.code,
                examBody: selectedExamBody,
                grade: selectedGrade,
                subject: selectedSubject,
            });
            await completeOnboarding();
            router.replace('/(tabs)');
        } catch (err: any) {
            Alert.alert('Error', err.message || 'An unexpected error occurred.');
            setIsSubmitting(false);
        }
    };

    const handleLogin = async () => {
        if (!email || !password) return;
        setIsSubmitting(true);
        setLoginError('');
        try {
            const { error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) {
                setLoginError(error.message);
                setIsSubmitting(false);
                return;
            }
            // If they have a saved profile from onboarding, go straight to tabs
            await completeOnboarding();
            router.replace('/(tabs)');
        } catch (err: any) {
            setLoginError(err.message || 'Login failed. Please try again.');
            setIsSubmitting(false);
        }
    };

    const getStepIndex = (): number => {
        const steps: OnboardingStep[] = ['welcome', 'signup', 'country', 'examBody', 'grade', 'subject'];
        return steps.indexOf(step);
    };

    const filteredCountries = COUNTRIES.filter((c) =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const availableExamBodies = selectedCountry
        ? selectedCountry.examBodies.filter((eb) => EXAM_BODIES[eb])
        : [];

    const availableGrades = selectedExamBody && EXAM_BODIES[selectedExamBody]
        ? EXAM_BODIES[selectedExamBody].grades
        : [];

    const availableSubjects = selectedExamBody && EXAM_BODIES[selectedExamBody]
        ? EXAM_BODIES[selectedExamBody].subjects
        : [];

    const renderProgressBar = () => {
        if (step === 'welcome') return null;
        const progress = getStepIndex() / 5;
        return (
            <View style={styles.progressContainer}>
                <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
                </View>
                <Text style={styles.progressText}>
                    Step {getStepIndex()} of 5
                </Text>
            </View>
        );
    };

    const renderWelcome = () => (
        <View style={styles.welcomeContainer}>
            <View style={styles.logoContainer}>
                <Image
                    source={require('../../assets/images/logo.png')}
                    style={styles.logo}
                    resizeMode="contain"
                />
            </View>
            <Text style={styles.welcomeTitle}>Welcome to Educar</Text>
            <Text style={styles.welcomeSubtitle}>
                Your AI-powered learning companion.{'\n'}
                Understand any concept in seconds.
            </Text>

            <View style={styles.featureList}>
                {[
                    { icon: 'sparkles', text: 'AI-Powered Explanations' },
                    { icon: 'document-text', text: 'Smart Note Taking' },
                    { icon: 'school', text: 'Exam-Specific Practice' },
                    { icon: 'globe', text: 'Global Curriculum Support' },
                ].map((feature, index) => (
                    <View key={index} style={styles.featureItem}>
                        <View style={styles.featureIconBg}>
                            <Ionicons name={feature.icon as any} size={20} color="#000000" />
                        </View>
                        <Text style={styles.featureText}>{feature.text}</Text>
                    </View>
                ))}
            </View>

            <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => animateTransition('signup')}
                activeOpacity={0.8}
            >
                <View style={styles.buttonContent}>
                    <Text style={styles.primaryButtonText}>Create Account</Text>
                    <Ionicons name="arrow-forward" size={20} color="#fff" />
                </View>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => { setLoginError(''); animateTransition('login'); }}
                activeOpacity={0.7}
            >
                <Text style={styles.secondaryButtonText}>Already have an account? <Text style={{ fontWeight: '700' }}>Sign In</Text></Text>
            </TouchableOpacity>
        </View>
    );

    const renderLogin = () => (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={styles.stepContainer} keyboardShouldPersistTaps="handled">
                <View style={styles.stepHeader}>
                    <Text style={styles.stepEmoji}>🔑</Text>
                    <Text style={styles.stepTitle}>Welcome back</Text>
                    <Text style={styles.stepSubtitle}>Sign in to continue your learning journey</Text>
                </View>

                {loginError ? (
                    <View style={styles.errorBanner}>
                        <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
                        <Text style={styles.errorText}>{loginError}</Text>
                    </View>
                ) : null}

                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Email Address</Text>
                    <View style={styles.inputWrapper}>
                        <Ionicons name="mail-outline" size={20} color="#6B7280" />
                        <TextInput
                            style={styles.textInput}
                            placeholder="you@example.com"
                            placeholderTextColor="#9CA3AF"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoFocus
                        />
                    </View>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Password</Text>
                    <View style={styles.inputWrapper}>
                        <Ionicons name="lock-closed-outline" size={20} color="#6B7280" />
                        <TextInput
                            style={styles.textInput}
                            placeholder="Your password"
                            placeholderTextColor="#9CA3AF"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!showPassword}
                            autoCapitalize="none"
                        />
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#6B7280" />
                        </TouchableOpacity>
                    </View>
                </View>

                <TouchableOpacity
                    style={[styles.primaryButton, (!email || password.length < 6 || isSubmitting) && styles.buttonDisabled]}
                    onPress={handleLogin}
                    disabled={!email || password.length < 6 || isSubmitting}
                    activeOpacity={0.8}
                >
                    <View style={[styles.buttonContent, (!email || password.length < 6) && { backgroundColor: '#E5E7EB' }]}>
                        <Text style={styles.primaryButtonText}>{isSubmitting ? 'Signing in…' : 'Sign In'}</Text>
                        {!isSubmitting && <Ionicons name="arrow-forward" size={20} color="#fff" />}
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => animateTransition('signup')}
                >
                    <Text style={styles.secondaryButtonText}>No account? <Text style={{ fontWeight: '700' }}>Create one</Text></Text>
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );

    const renderSignup = () => (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={styles.stepContainer} keyboardShouldPersistTaps="handled">
                <View style={styles.stepHeader}>
                    <Text style={styles.stepEmoji}>👋</Text>
                    <Text style={styles.stepTitle}>Tell us about yourself</Text>
                    <Text style={styles.stepSubtitle}>We'll personalize your learning experience</Text>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Your Name</Text>
                    <View style={styles.inputWrapper}>
                        <Ionicons name="person-outline" size={20} color="#6B7280" />
                        <TextInput
                            style={styles.textInput}
                            placeholder="Enter your name"
                            placeholderTextColor="#9CA3AF"
                            value={name}
                            onChangeText={setName}
                            autoCapitalize="words"
                        />
                    </View>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Email Address</Text>
                    <View style={styles.inputWrapper}>
                        <Ionicons name="mail-outline" size={20} color="#6B7280" />
                        <TextInput
                            style={styles.textInput}
                            placeholder="you@example.com"
                            placeholderTextColor="#9CA3AF"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                    </View>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Password</Text>
                    <View style={styles.inputWrapper}>
                        <Ionicons name="lock-closed-outline" size={20} color="#6B7280" />
                        <TextInput
                            style={styles.textInput}
                            placeholder="Min. 6 characters"
                            placeholderTextColor="#9CA3AF"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                            autoCapitalize="none"
                        />
                    </View>
                </View>

                <TouchableOpacity
                    style={[styles.primaryButton, (!name || !email || password.length < 6) && styles.buttonDisabled]}
                    onPress={() => animateTransition('country')}
                    disabled={!name || !email || password.length < 6}
                    activeOpacity={0.8}
                >
                    <View style={[styles.buttonContent, (!name || !email || password.length < 6) && { backgroundColor: '#E5E7EB' }]}>
                        <Text style={styles.primaryButtonText}>Continue</Text>
                        <Ionicons name="arrow-forward" size={20} color="#fff" />
                    </View>
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );

    const renderCountrySelection = () => (
        <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
                <Text style={styles.stepEmoji}>🌍</Text>
                <Text style={styles.stepTitle}>Select your country</Text>
                <Text style={styles.stepSubtitle}>We'll show exam bodies relevant to you</Text>
            </View>

            <View style={[styles.inputWrapper, { marginBottom: 16 }]}>
                <Ionicons name="search-outline" size={20} color="#6B7280" />
                <TextInput
                    style={styles.textInput}
                    placeholder="Search countries..."
                    placeholderTextColor="#9CA3AF"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            <ScrollView style={styles.optionsList} showsVerticalScrollIndicator={false}>
                {filteredCountries.map((country) => (
                    <TouchableOpacity
                        key={country.code}
                        style={[
                            styles.optionCard,
                            selectedCountry?.code === country.code && styles.optionCardSelected,
                        ]}
                        onPress={() => {
                            setSelectedCountry(country);
                            setSelectedExamBody('');
                            setSelectedGrade('');
                            setSelectedSubject('');
                        }}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.countryFlag}>{country.flag}</Text>
                        <Text style={styles.optionText}>{country.name}</Text>
                        {selectedCountry?.code === country.code && (
                            <Ionicons name="checkmark-circle" size={22} color="#000000" />
                        )}
                    </TouchableOpacity>
                ))}
            </ScrollView>

            <TouchableOpacity
                style={[styles.primaryButton, !selectedCountry && styles.buttonDisabled]}
                onPress={() => {
                    setSearchQuery('');
                    animateTransition('examBody');
                }}
                disabled={!selectedCountry}
                activeOpacity={0.8}
            >
                <View style={[styles.buttonContent, !selectedCountry && { backgroundColor: '#E5E7EB' }]}>
                    <Text style={styles.primaryButtonText}>Continue</Text>
                    <Ionicons name="arrow-forward" size={20} color="#fff" />
                </View>
            </TouchableOpacity>
        </View>
    );

    const renderExamBodySelection = () => (
        <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
                <Text style={styles.stepEmoji}>🎓</Text>
                <Text style={styles.stepTitle}>Choose your exam body</Text>
                <Text style={styles.stepSubtitle}>
                    Available for {selectedCountry?.name}
                </Text>
            </View>

            <ScrollView style={styles.optionsList} showsVerticalScrollIndicator={false}>
                {availableExamBodies.map((eb) => {
                    const examBody = EXAM_BODIES[eb];
                    return (
                        <TouchableOpacity
                            key={eb}
                            style={[
                                styles.optionCard,
                                selectedExamBody === eb && styles.optionCardSelected,
                            ]}
                            onPress={() => {
                                setSelectedExamBody(eb);
                                setSelectedGrade('');
                                setSelectedSubject('');
                            }}
                            activeOpacity={0.7}
                        >
                            <View style={styles.examBodyInfo}>
                                <Text style={styles.optionText}>{examBody.name}</Text>
                                <Text style={styles.optionSubtext}>{examBody.fullName}</Text>
                            </View>
                            {selectedExamBody === eb && (
                                <Ionicons name="checkmark-circle" size={22} color="#000000" />
                            )}
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            <TouchableOpacity
                style={[styles.primaryButton, !selectedExamBody && styles.buttonDisabled]}
                onPress={() => animateTransition('grade')}
                disabled={!selectedExamBody}
                activeOpacity={0.8}
            >
                <View style={[styles.buttonContent, !selectedExamBody && { backgroundColor: '#E5E7EB' }]}>
                    <Text style={styles.primaryButtonText}>Continue</Text>
                    <Ionicons name="arrow-forward" size={20} color="#fff" />
                </View>
            </TouchableOpacity>
        </View>
    );

    const renderGradeSelection = () => (
        <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
                <Text style={styles.stepEmoji}>📚</Text>
                <Text style={styles.stepTitle}>Select your grade level</Text>
                <Text style={styles.stepSubtitle}>{EXAM_BODIES[selectedExamBody]?.fullName}</Text>
            </View>

            <ScrollView style={styles.optionsList} showsVerticalScrollIndicator={false}>
                {availableGrades.map((grade) => (
                    <TouchableOpacity
                        key={grade}
                        style={[
                            styles.optionCard,
                            selectedGrade === grade && styles.optionCardSelected,
                        ]}
                        onPress={() => setSelectedGrade(grade)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.gradeIconBg}>
                            <Ionicons name="school-outline" size={20} color="#000000" />
                        </View>
                        <Text style={styles.optionText}>{grade}</Text>
                        {selectedGrade === grade && (
                            <Ionicons name="checkmark-circle" size={22} color="#000000" />
                        )}
                    </TouchableOpacity>
                ))}
            </ScrollView>

            <TouchableOpacity
                style={[styles.primaryButton, !selectedGrade && styles.buttonDisabled]}
                onPress={() => animateTransition('subject')}
                disabled={!selectedGrade}
                activeOpacity={0.8}
            >
                <View style={[styles.buttonContent, !selectedGrade && { backgroundColor: '#E5E7EB' }]}>
                    <Text style={styles.primaryButtonText}>Continue</Text>
                    <Ionicons name="arrow-forward" size={20} color="#fff" />
                </View>
            </TouchableOpacity>
        </View>
    );

    const renderSubjectSelection = () => (
        <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
                <Text style={styles.stepEmoji}>🔬</Text>
                <Text style={styles.stepTitle}>Pick your primary subject</Text>
                <Text style={styles.stepSubtitle}>You can change this anytime later</Text>
            </View>

            <ScrollView style={styles.optionsList} showsVerticalScrollIndicator={false}>
                <View style={styles.subjectGrid}>
                    {availableSubjects.map((subject) => (
                        <TouchableOpacity
                            key={subject}
                            style={[
                                styles.subjectCard,
                                selectedSubject === subject && styles.subjectCardSelected,
                            ]}
                            onPress={() => setSelectedSubject(subject)}
                            activeOpacity={0.7}
                        >
                            <Text style={[
                                styles.subjectText,
                                selectedSubject === subject && styles.subjectTextSelected,
                            ]}>
                                {subject}
                            </Text>
                            {selectedSubject === subject && (
                                <Ionicons name="checkmark-circle" size={18} color="#000000" style={{ marginLeft: 4 }} />
                            )}
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>

            <TouchableOpacity
                style={[styles.primaryButton, (!selectedSubject || isSubmitting) && styles.buttonDisabled]}
                onPress={handleComplete}
                disabled={!selectedSubject || isSubmitting}
                activeOpacity={0.8}
            >
                <View style={[styles.buttonContent, (!selectedSubject || isSubmitting) ? { backgroundColor: '#E5E7EB' } : { backgroundColor: '#000000' }]}>
                    <Text style={styles.primaryButtonText}>{isSubmitting ? 'Creating account...' : 'Start Learning'}</Text>
                    {!isSubmitting && <Ionicons name="rocket" size={20} color="#fff" />}
                </View>
            </TouchableOpacity>
        </View>
    );

    const renderBackButton = () => {
        if (step === 'welcome') return null;

        const backMap: Record<OnboardingStep, OnboardingStep> = {
            welcome: 'welcome',
            signup: 'welcome',
            login: 'welcome',
            country: 'signup',
            examBody: 'country',
            grade: 'examBody',
            subject: 'grade',
        };

        return (
            <TouchableOpacity
                style={styles.backButton}
                onPress={() => animateTransition(backMap[step])}
                activeOpacity={0.7}
            >
                <Ionicons name="chevron-back" size={24} color="#000000" />
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" />
            <View style={styles.header}>
                {renderBackButton()}
                {renderProgressBar()}
            </View>

            <Animated.View
                style={[
                    styles.content,
                    { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
                ]}
            >
                {step === 'welcome' && renderWelcome()}
                {step === 'signup' && renderSignup()}
                {step === 'login' && renderLogin()}
                {step === 'country' && renderCountrySelection()}
                {step === 'examBody' && renderExamBodySelection()}
                {step === 'grade' && renderGradeSelection()}
                {step === 'subject' && renderSubjectSelection()}
            </Animated.View>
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
        paddingTop: Platform.OS === 'ios' ? 60 : 48,
        paddingHorizontal: 20,
        height: Platform.OS === 'ios' ? 120 : 100,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    progressContainer: {
        flex: 1,
        alignItems: 'center',
    },
    progressTrack: {
        width: '80%',
        height: 6,
        backgroundColor: '#F3F4F6',
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#000000',
        borderRadius: 3,
    },
    progressText: {
        color: '#6B7280',
        fontSize: 12,
        marginTop: 6,
        fontWeight: '600',
    },
    content: {
        flex: 1,
    },
    welcomeContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        paddingBottom: 40,
    },
    logoContainer: {
        marginBottom: 32,
    },
    logo: {
        width: 120,
        height: 120,
    },
    welcomeTitle: {
        fontSize: 32,
        fontWeight: '800',
        color: '#000000',
        textAlign: 'center',
        letterSpacing: -1,
    },
    welcomeSubtitle: {
        fontSize: 16,
        color: '#4B5563',
        textAlign: 'center',
        marginTop: 12,
        lineHeight: 24,
    },
    featureList: {
        width: '100%',
        marginTop: 40,
        marginBottom: 40,
        gap: 16,
    },
    featureItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    featureIconBg: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    featureText: {
        fontSize: 16,
        color: '#374151',
        fontWeight: '500',
    },
    primaryButton: {
        width: '100%',
        borderRadius: 16,
        overflow: 'hidden',
    },
    buttonContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        paddingHorizontal: 32,
        gap: 8,
        backgroundColor: '#000000',
    },
    primaryButtonText: {
        fontSize: 17,
        fontWeight: '700',
        color: '#fff',
    },
    buttonDisabled: {
        opacity: 0.5,
    },
    stepContainer: {
        flex: 1,
        paddingHorizontal: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    },
    stepHeader: {
        alignItems: 'center',
        marginBottom: 32,
    },
    stepEmoji: {
        fontSize: 48,
        marginBottom: 12,
    },
    stepTitle: {
        fontSize: 26,
        fontWeight: '700',
        color: '#000000',
        textAlign: 'center',
        letterSpacing: -0.5,
    },
    stepSubtitle: {
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
        marginTop: 8,
    },
    inputGroup: {
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 8,
        marginLeft: 4,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        paddingHorizontal: 16,
        gap: 12,
    },
    textInput: {
        flex: 1,
        height: 52,
        fontSize: 16,
        color: '#000000',
    },
    optionsList: {
        flex: 1,
        marginBottom: 16,
    },
    optionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1.5,
        borderColor: '#E5E7EB',
        gap: 14,
    },
    optionCardSelected: {
        borderColor: '#000000',
        backgroundColor: '#F9FAFB',
    },
    countryFlag: {
        fontSize: 28,
    },
    optionText: {
        flex: 1,
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    optionSubtext: {
        fontSize: 13,
        color: '#6B7280',
        marginTop: 2,
    },
    examBodyInfo: {
        flex: 1,
    },
    gradeIconBg: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    subjectGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    subjectCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    subjectCardSelected: {
        borderColor: '#000000',
        backgroundColor: '#F3F4F6',
    },
    subjectText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#374151',
    },
    subjectTextSelected: {
        color: '#000000',
        fontWeight: '700',
    },
    secondaryButton: {
        alignItems: 'center',
        paddingVertical: 12,
        marginTop: 8,
    },
    secondaryButtonText: {
        fontSize: 15,
        color: '#4B5563',
    },
    errorBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF2F2',
        borderWidth: 1,
        borderColor: '#FEE2E2',
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
        gap: 8,
    },
    errorText: {
        fontSize: 13,
        color: '#991B1B',
        flex: 1,
    },
});
