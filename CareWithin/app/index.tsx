import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';

import { getSignupComplete } from '@/utils/storage';

export default function Index() {
  const router = useRouter();

  // Three orchestrated animations: opacity for fade in/out, scale for a soft
  // pop on the logo, and a slight upward translate on the title for polish.
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;
  const titleY = useRef(new Animated.Value(12)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.timing(titleY, {
        toValue: 0,
        duration: 800,
        delay: 150,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(taglineOpacity, {
        toValue: 1,
        duration: 600,
        delay: 500,
        useNativeDriver: true,
      }),
    ]).start();

    const fadeOutTimer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 550,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(async () => {
        const done = await getSignupComplete();
        router.replace(done ? '/(tabs)' : '/signup');
      });
    }, 2200);

    return () => clearTimeout(fadeOutTimer);
  }, [opacity, scale, titleY, taglineOpacity, router]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.center, { opacity, transform: [{ scale }] }]}>
        <Image
          source={require('@/assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Animated.Text
          style={[styles.title, { transform: [{ translateY: titleY }] }]}
        >
          CareWithin
        </Animated.Text>
        <Animated.Text style={[styles.tagline, { opacity: taglineOpacity }]}>
          Know what you eat. Eat what you know.
        </Animated.Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
  },
  logo: {
    width: 160,
    height: 160,
    marginBottom: 24,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: '#0f9d8a',
    letterSpacing: 0.5,
  },
  tagline: {
    marginTop: 10,
    color: '#7aa9a0',
    fontSize: 13,
    letterSpacing: 0.3,
  },
});
