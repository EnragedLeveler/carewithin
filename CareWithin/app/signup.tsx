import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { signup } from "@/utils/api";
import { getDeviceId } from "@/utils/deviceId";
import {
  parseAllergies,
  saveProfile,
  setSignupComplete,
  type Profile,
} from "@/utils/storage";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [allergyInput, setAllergyInput] = useState("");
  const [busy, setBusy] = useState(false);

  const allergies = parseAllergies(allergyInput);

  const onSubmit = async () => {
    const n = name.trim();
    const e = email.trim().toLowerCase();
    if (!n) {
      Alert.alert("Name required", "Please enter your name.");
      return;
    }
    if (!EMAIL_RE.test(e)) {
      Alert.alert("Invalid email", "Enter a valid email to create your account.");
      return;
    }
    if (password.length > 0 || confirm.length > 0) {
      if (password.length < 6) {
        Alert.alert("Password", "Use at least 6 characters, or leave password blank.");
        return;
      }
      if (password !== confirm) {
        Alert.alert("Password", "Password and confirmation do not match.");
        return;
      }
    }

    setBusy(true);
    try {
      const deviceId = await getDeviceId();
      const payload = {
        deviceId,
        name: n,
        email: e,
        allergies,
        password: password.length >= 6 ? password : undefined,
      };
      const result = await signup(payload);
      if (!result.ok) {
        Alert.alert("Sign up failed", result.message);
        setBusy(false);
        return;
      }

      const profile: Profile = {
        name: n,
        email: e,
        allergies,
      };
      await saveProfile(profile);
      await setSignupComplete();
      router.replace("/(tabs)");
    } catch (err) {
      Alert.alert("Error", (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: insets.top + 24,
            paddingBottom: 32 + insets.bottom,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.logoWrap}>
            <Ionicons name="leaf" size={32} color="#fff" />
          </View>
          <Text style={styles.title}>Create your CareWithin account</Text>
          <Text style={styles.sub}>
            Your details are saved to MongoDB on your backend. Password is
            optional; if set, it is stored hashed on the server only.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Full name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Shivam Mehra"
            placeholderTextColor="#aaa"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="you@example.com"
            placeholderTextColor="#aaa"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>Password (optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Leave blank to skip"
            placeholderTextColor="#aaa"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <Text style={styles.label}>Confirm password</Text>
          <TextInput
            style={styles.input}
            placeholder="Repeat password"
            placeholderTextColor="#aaa"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
          />

          <Text style={styles.label}>Allergies (optional)</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="e.g. peanuts, soy"
            placeholderTextColor="#aaa"
            value={allergyInput}
            onChangeText={setAllergyInput}
            multiline
            autoCapitalize="none"
          />
        </View>

        <Pressable
          style={[styles.primary, busy && { opacity: 0.65 }]}
          onPress={onSubmit}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="person-add" size={18} color="#fff" />
              <Text style={styles.primaryText}>Sign up & continue</Text>
            </>
          )}
        </Pressable>

        <Pressable
          style={styles.secondary}
          onPress={() => {
            void setSignupComplete().then(() => router.replace("/(tabs)"));
          }}
        >
          <Text style={styles.secondaryText}>Skip for now (local only)</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#f5f7f6" },
  scroll: { paddingHorizontal: 22 },
  hero: { marginBottom: 20 },
  logoWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#0f9d8a",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#0f1f1c",
    letterSpacing: -0.3,
  },
  sub: {
    marginTop: 8,
    fontSize: 13,
    color: "#6a7a76",
    lineHeight: 19,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666",
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e3e8e6",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#1a1a1a",
    backgroundColor: "#fafbfa",
  },
  multiline: { minHeight: 72, textAlignVertical: "top" },
  primary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#0f9d8a",
    paddingVertical: 16,
    borderRadius: 14,
  },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  secondary: { paddingVertical: 16, alignItems: "center" },
  secondaryText: { color: "#777", fontSize: 14, fontWeight: "600" },
});
