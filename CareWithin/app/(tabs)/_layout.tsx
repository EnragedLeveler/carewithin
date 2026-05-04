import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useEffect, useRef } from 'react';
import type { GestureResponderEvent } from 'react-native';
import {
  Animated,
  Easing,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Animated wrapper for the regular tab icons. Springs from 1 → 1.18 when focused
// and lifts a few pixels for a subtle "raised" feel.
function AnimatedTabIcon({
  name,
  color,
  focused,
}: {
  name: keyof typeof Ionicons.glyphMap;
  color: string;
  focused: boolean;
}) {
  const scale = useRef(new Animated.Value(focused ? 1.18 : 1)).current;
  const translateY = useRef(new Animated.Value(focused ? -3 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: focused ? 1.18 : 1,
        useNativeDriver: true,
        friction: 6,
        tension: 80,
      }),
      Animated.spring(translateY, {
        toValue: focused ? -3 : 0,
        useNativeDriver: true,
        friction: 6,
        tension: 80,
      }),
    ]).start();
  }, [focused, scale, translateY]);

  return (
    <Animated.View
      style={{
        transform: [{ scale }, { translateY }],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={name} size={22} color={color} />
      {focused && <View style={[styles.dot, { backgroundColor: color }]} />}
    </Animated.View>
  );
}

// Animated middle scan button. Continuous gentle pulse when focused, scales down
// on press, and adds a stronger "kick" pulse on long-press.
function AnimatedScanButton({
  onPress,
  onLongPress,
  selected,
}: {
  onPress?: (e: GestureResponderEvent) => void;
  onLongPress?: (e: GestureResponderEvent) => void;
  selected: boolean;
}) {
  const pressScale = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const longPressKick = useRef(new Animated.Value(1)).current;

  // Continuous breathing pulse when this tab is the active one.
  useEffect(() => {
    if (!selected) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [selected, pulse]);

  const pulseScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });
  const pulseGlowOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 0.95],
  });
  const pulseGlowScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.35],
  });

  const handlePressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.92,
      useNativeDriver: true,
      friction: 5,
      tension: 100,
    }).start();
  };
  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 5,
      tension: 100,
    }).start();
  };
  const handleLongPress = (e: GestureResponderEvent) => {
    Animated.sequence([
      Animated.timing(longPressKick, {
        toValue: 1.18,
        duration: 130,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(longPressKick, {
        toValue: 1,
        friction: 4,
        tension: 90,
        useNativeDriver: true,
      }),
    ]).start();
    onLongPress?.(e);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onLongPress={handleLongPress}
      delayLongPress={300}
      style={styles.scanButtonWrapper}
    >
      {/* Outer breathing glow */}
      <Animated.View
        style={[
          styles.scanGlow,
          {
            opacity: pulseGlowOpacity,
            transform: [{ scale: pulseGlowScale }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.scanButton,
          {
            transform: [
              { scale: pressScale },
              { scale: pulseScale },
              { scale: longPressKick },
            ],
          },
        ]}
      >
        <Ionicons name="scan" size={32} color="#fff" />
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: '#0f9d8a',
        tabBarInactiveTintColor: '#9aa6a3',
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: {
          ...styles.tabBar,
          marginBottom: insets.bottom + 10,
        },
        tabBarItemStyle: {
          paddingTop: 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name="home" color={color} focused={focused} />
          ),
        }}
      />

      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name="time" color={color} focused={focused} />
          ),
        }}
      />

      <Tabs.Screen
        name="scan"
        options={{
          tabBarLabel: '',
          tabBarButton: (props) => (
            <AnimatedScanButton
              onPress={props.onPress ?? undefined}
              onLongPress={props.onLongPress ?? undefined}
              selected={props.accessibilityState?.selected ?? false}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name="person" color={color} focused={focused} />
          ),
        }}
      />

      <Tabs.Screen
        name="wellness"
        options={{
          title: 'Wellness',
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name="pulse" color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    height: 78,
    borderRadius: 22,
    marginHorizontal: 14,
    paddingBottom: 10,
    paddingTop: 0,
    backgroundColor: '#fff',
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    borderTopWidth: 0,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
    marginTop: 2,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 4,
  },
  scanButtonWrapper: {
    top: -22,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
  },
  scanButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#0f9d8a',
    justifyContent: 'center',
    alignItems: 'center',

    // Glow effect (iOS)
    shadowColor: '#0f9d8a',
    shadowOpacity: 0.55,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },

    // Glow effect (Android)
    elevation: 14,
  },
  scanGlow: {
    position: 'absolute',
    top: 0,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#0f9d8a',
    opacity: 0.55,
  },
});
