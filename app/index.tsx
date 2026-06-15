import { Redirect } from 'expo-router';
import { useApp } from '../context/AppContext';
import { View, Image, StyleSheet } from 'react-native';

export default function IndexScreen() {
    const { onboardingDone, isLoading } = useApp();

    if (isLoading) {
        return (
            <View style={styles.container}>
                <Image
                    source={require('../assets/images/logo.png')}
                    style={styles.logo}
                    resizeMode="contain"
                />
            </View>
        );
    }

    if (onboardingDone) {
        return <Redirect href="/(tabs)" />;
    }

    return <Redirect href="/onboarding" />;
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    logo: {
        width: 120,
        height: 120,
    },
});
