import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface SideDrawerProps {
  visible: boolean;
  onClose: () => void;
}

const { width: SCREEN_W } = Dimensions.get("window");
const DRAWER_W = Math.min(SCREEN_W * 0.78, 340);

export default function SideDrawer({ visible, onClose }: SideDrawerProps) {
  const insets = useSafeAreaInsets();
  const translateX = useRef(new Animated.Value(DRAWER_W)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      translateX.setValue(DRAWER_W);
      backdropOpacity.setValue(0);
    }
  }, [visible, translateX, backdropOpacity]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: DRAWER_W,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.fill}>
        {/* Backdrop */}
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: backdropOpacity }]}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill}>
            <Pressable style={styles.fill} onPress={handleClose} />
          </BlurView>
        </Animated.View>

        {/* Drawer */}
        <Animated.View
          style={[
            styles.drawer,
            {
              paddingTop: insets.top + 18,
              paddingBottom: insets.bottom + 24,
              transform: [{ translateX }],
            },
          ]}
        >
          {/* Brand */}
          <View style={styles.brandRow}>
            <Image
              source={require("@/assets/images/logo.png")}
              style={styles.logo}
              contentFit="contain"
            />
            <View>
              <Text style={styles.brand}>CareWithin</Text>
              <Text style={styles.brandTag}>v1.0 · about</Text>
            </View>
            <Pressable
              onPress={handleClose}
              style={styles.closeBtn}
              hitSlop={10}
            >
              <Ionicons name="close" size={20} color="#0f9d8a" />
            </Pressable>
          </View>

          <View style={styles.divider} />

          {/* Credits */}
          <View style={styles.creditsWrap}>
            <Text style={styles.madeWith}>
              Made with{" "}
              <Text style={{ color: "#e74c3c" }}>❤️</Text>{" "}
              by Shivam
            </Text>

            <Text style={styles.subline}>MCA (FYIP) · 6th Semester</Text>

            {/* GNDU card */}
            <View style={styles.gnduCard}>
              <View style={styles.gnduGlow} />
              <View style={styles.gnduInner}>
                <Ionicons name="school" size={16} color="#0f9d8a" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.gnduLabel}>STUDENT AT</Text>
                  <Text style={styles.gnduName}>G.N.D.U</Text>
                  <Text style={styles.gnduFull}>
                    Guru Nanak Dev University
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={{ flex: 1 }} />

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Built to help you eat smarter, one scan at a time.
            </Text>
            <View style={styles.footerRow}>
              <Ionicons name="leaf" size={12} color="#0f9d8a" />
              <Text style={styles.footerSign}>CareWithin · 2026</Text>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: DRAWER_W,
    backgroundColor: "#ffffff",
    paddingHorizontal: 22,
    borderTopLeftRadius: 28,
    borderBottomLeftRadius: 28,
    elevation: 18,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: -6, height: 0 },
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logo: {
    width: 44,
    height: 44,
  },
  brand: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f9d8a",
    letterSpacing: 0.3,
  },
  brandTag: {
    fontSize: 11,
    color: "#888",
    marginTop: 1,
  },
  closeBtn: {
    marginLeft: "auto",
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#eaf6f4",
    justifyContent: "center",
    alignItems: "center",
  },
  divider: {
    height: 1,
    backgroundColor: "#eef0ef",
    marginVertical: 22,
  },
  creditsWrap: {
    alignItems: "center",
    paddingHorizontal: 4,
  },
  madeWith: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1a1a1a",
    textAlign: "center",
    letterSpacing: 0.2,
  },
  subline: {
    marginTop: 10,
    fontSize: 12.5,
    color: "#777",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    fontWeight: "600",
  },
  gnduCard: {
    width: "100%",
    marginTop: 22,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: "#0f9d8a",
    position: "relative",
  },
  gnduGlow: {
    position: "absolute",
    top: -18,
    left: -18,
    right: -18,
    bottom: -18,
    backgroundColor: "#0f9d8a",
    opacity: 0.05,
  },
  gnduInner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
  },
  gnduLabel: {
    fontSize: 9.5,
    color: "#0f9d8a",
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  gnduName: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0f9d8a",
    letterSpacing: 1.2,
    marginTop: 2,
  },
  gnduFull: {
    fontSize: 11,
    color: "#666",
    marginTop: 2,
    fontStyle: "italic",
  },
  footer: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#eef0ef",
  },
  footerText: {
    fontSize: 11,
    color: "#888",
    lineHeight: 16,
  },
  footerRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  footerSign: {
    fontSize: 11,
    color: "#0f9d8a",
    fontWeight: "600",
  },
});
