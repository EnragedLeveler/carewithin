import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { pushScan } from "@/utils/api";
import { buildOffProductResult } from "@/utils/offResultBuilder";
import { fetchProductByBarcode } from "@/utils/openFoodFacts";
import { getProfile, saveScan } from "@/utils/storage";

const { width } = Dimensions.get("window");
const BOX = Math.min(width * 0.72, 300);

export default function ScanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);

  // Sweeping scan line (loop top → bottom → top inside the frame)
  const lineY = useRef(new Animated.Value(0)).current;
  // Subtle pulsing of the bracket corners
  const cornerPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  // Start animations
  useEffect(() => {
    const sweep = Animated.loop(
      Animated.sequence([
        Animated.timing(lineY, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(lineY, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(cornerPulse, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(cornerPulse, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    sweep.start();
    pulse.start();
    return () => {
      sweep.stop();
      pulse.stop();
    };
  }, [lineY, cornerPulse]);

  const lineTranslate = lineY.interpolate({
    inputRange: [0, 1],
    outputRange: [6, BOX - 14],
  });
  const cornerOpacity = cornerPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 1],
  });

  const handleScan = async ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    setLoading(true);

    try {
      const product = await fetchProductByBarcode(data);

      if (!product) {
        alert("Product not found in our database");
        setScanned(false);
        setLoading(false);
        return;
      }

      const profile = await getProfile();
      const { navigate, savePayload } = buildOffProductResult(
        product,
        data,
        profile.allergies,
      );

      try {
        const saved = await saveScan(savePayload);
        pushScan(saved).catch(() => {});
      } catch {
        console.log("Error saving history");
      }

      router.push(navigate);
    } catch {
      alert("Error fetching product");
    }

    setTimeout(() => {
      setScanned(false);
      setLoading(false);
    }, 2000);
  };

  if (!permission) {
    return <View style={styles.permWrap} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permWrap}>
        <Ionicons name="camera-outline" size={56} color="#0f9d8a" />
        <Text style={styles.permTitle}>Camera permission needed</Text>
        <Text style={styles.permSub}>
          We use the camera only to scan barcodes — no images are stored.
        </Text>
        <Pressable style={styles.permBtn} onPress={() => requestPermission()}>
          <Text style={styles.permBtnText}>Allow Camera</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"],
        }}
        onBarcodeScanned={handleScan}
      />

      {/* Dim mask everywhere except the scan window */}
      <View style={styles.maskTop} />
      <View style={styles.maskBottom} />
      <View style={styles.maskLeft} />
      <View style={styles.maskRight} />

      {/* Header */}
      <View style={[styles.headerBar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.headerBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={20} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Scan Barcode</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Scan window */}
      <View style={styles.center} pointerEvents="none">
        <View style={styles.scanBox}>
          {/* Corner brackets */}
          <Animated.View
            style={[styles.corner, styles.cornerTL, { opacity: cornerOpacity }]}
          />
          <Animated.View
            style={[styles.corner, styles.cornerTR, { opacity: cornerOpacity }]}
          />
          <Animated.View
            style={[styles.corner, styles.cornerBL, { opacity: cornerOpacity }]}
          />
          <Animated.View
            style={[styles.corner, styles.cornerBR, { opacity: cornerOpacity }]}
          />

          {/* Sweeping scan line */}
          <Animated.View
            style={[
              styles.scanLine,
              {
                transform: [{ translateY: lineTranslate }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.scanLineGlow,
              {
                transform: [{ translateY: lineTranslate }],
              },
            ]}
          />
        </View>
      </View>

      {/* Hint */}
      <View style={[styles.hintWrap, { bottom: insets.bottom + 130 }]}>
        <View style={styles.hintPill}>
          <Ionicons name="barcode-outline" size={14} color="#fff" />
          <Text style={styles.hintText}>Align barcode within the frame</Text>
        </View>
        <Text style={styles.hintSub}>Hold steady · 4–8 inches away</Text>
      </View>

      {/* Loading overlay while we hit the API */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color="#0f9d8a" />
            <Text style={styles.loadingText}>Analyzing product…</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const MASK_BG = "rgba(0,0,0,0.55)";
const ACCENT = "#0f9d8a";
const HORIZ_PAD = (width - BOX) / 2;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  camera: { flex: 1 },

  permWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
    backgroundColor: "#f5f7f6",
  },
  permTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a1a",
    marginTop: 14,
  },
  permSub: {
    fontSize: 13,
    color: "#666",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 19,
  },
  permBtn: {
    marginTop: 22,
    backgroundColor: "#0f9d8a",
    paddingHorizontal: 26,
    paddingVertical: 12,
    borderRadius: 30,
  },
  permBtnText: {
    color: "#fff",
    fontWeight: "700",
  },

  // Dim mask outside scan window
  maskTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "50%",
    transform: [{ translateY: -BOX / 2 }],
    backgroundColor: MASK_BG,
  },
  maskBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "50%",
    transform: [{ translateY: BOX / 2 }],
    backgroundColor: MASK_BG,
  },
  maskLeft: {
    position: "absolute",
    top: "50%",
    left: 0,
    height: BOX,
    width: HORIZ_PAD,
    transform: [{ translateY: -BOX / 2 }],
    backgroundColor: MASK_BG,
  },
  maskRight: {
    position: "absolute",
    top: "50%",
    right: 0,
    height: BOX,
    width: HORIZ_PAD,
    transform: [{ translateY: -BOX / 2 }],
    backgroundColor: MASK_BG,
  },

  headerBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
    letterSpacing: 0.4,
  },

  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },

  scanBox: {
    width: BOX,
    height: BOX,
    borderRadius: 20,
    overflow: "hidden",
    position: "relative",
  },

  corner: {
    position: "absolute",
    width: 32,
    height: 32,
    borderColor: ACCENT,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 18,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 18,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 18,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 18,
  },

  scanLine: {
    position: "absolute",
    left: 14,
    right: 14,
    height: 2,
    backgroundColor: ACCENT,
    borderRadius: 1,
  },
  scanLineGlow: {
    position: "absolute",
    left: 14,
    right: 14,
    height: 26,
    backgroundColor: ACCENT,
    opacity: 0.18,
    borderRadius: 13,
    transform: [{ translateY: -12 }],
  },

  hintWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  hintPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  hintText: {
    color: "#fff",
    fontSize: 12.5,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  hintSub: {
    color: "#cfd6d3",
    fontSize: 11,
    marginTop: 6,
  },

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingCard: {
    backgroundColor: "#fff",
    paddingHorizontal: 28,
    paddingVertical: 22,
    borderRadius: 18,
    alignItems: "center",
    gap: 10,
    minWidth: 200,
  },
  loadingText: {
    fontWeight: "600",
    color: "#1a1a1a",
    fontSize: 13,
  },
});
