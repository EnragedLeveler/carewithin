import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { upsertProfile } from "@/utils/api";
import { getDeviceId } from "@/utils/deviceId";
import {
  EMPTY_PROFILE,
  getProfile,
  parseAllergies,
  saveProfile,
  setSignupComplete,
  type Profile,
} from "@/utils/storage";

export default function ProfileScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [allergyInput, setAllergyInput] = useState("");
  const [deviceId, setLocalDeviceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"idle" | "synced" | "offline">(
    "idle",
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const [profile, id] = await Promise.all([getProfile(), getDeviceId()]);
        if (!active) return;
        setName(profile.name);
        setEmail(profile.email);
        setAllergyInput(profile.allergies.join(", "));
        setLocalDeviceId(id);
        setLoading(false);
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  const allergies = parseAllergies(allergyInput);
  const allergyCount = allergies.length;

  const isValidEmail = (value: string) =>
    value.length === 0 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const onSave = async () => {
    if (!isValidEmail(email)) {
      Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }

    setSaving(true);
    const profile: Profile = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      allergies,
    };

    try {
      await saveProfile(profile);
      if (profile.name.trim() && profile.email.trim()) {
        await setSignupComplete();
      }
      const remote = await upsertProfile(profile);
      setSyncStatus(remote ? "synced" : "offline");
      Alert.alert(
        "Saved",
        remote
          ? "Profile saved and synced to the cloud."
          : "Profile saved locally. Cloud sync will retry next time.",
      );
    } catch (err) {
      Alert.alert("Error", (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const onClear = () => {
    Alert.alert("Reset profile?", "This clears the form fields locally.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: () => {
          setName(EMPTY_PROFILE.name);
          setEmail(EMPTY_PROFILE.email);
          setAllergyInput("");
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color="#0f9d8a" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#f5f7f6" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={28} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Your Profile</Text>
            <Text style={styles.subtitle}>
              We use this to personalize warnings and keep your scan history
              safe.
            </Text>
          </View>
        </View>

        {/* Identity card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>IDENTITY</Text>

          <Text style={styles.fieldLabel}>Name</Text>
          <TextInput
            placeholder="e.g. Shivam Mehra"
            placeholderTextColor="#aaa"
            style={styles.input}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            returnKeyType="next"
          />

          <Text style={styles.fieldLabel}>Email</Text>
          <TextInput
            placeholder="you@example.com"
            placeholderTextColor="#aaa"
            style={[
              styles.input,
              !isValidEmail(email) && styles.inputError,
            ]}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {!isValidEmail(email) && (
            <Text style={styles.errorHint}>That doesn&apos;t look like a valid email.</Text>
          )}
        </View>

        {/* Allergies card */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>ALLERGIES</Text>
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>{allergyCount}</Text>
            </View>
          </View>

          <Text style={styles.fieldLabel}>
            Specific allergens (comma separated)
          </Text>
          <TextInput
            placeholder="e.g. peanuts, gluten, lactose, soy"
            placeholderTextColor="#aaa"
            style={[styles.input, styles.multiline]}
            value={allergyInput}
            onChangeText={setAllergyInput}
            multiline
            autoCapitalize="none"
          />
          <Text style={styles.hint}>
            Any scanned product that lists one of these in its ingredients will
            be flagged and the &quot;Mark as Consumed&quot; button will be locked.
          </Text>

          {allergyCount > 0 && (
            <View style={styles.chipRow}>
              {allergies.map((a) => (
                <View key={a} style={styles.chip}>
                  <Ionicons name="warning" size={12} color="#c0392b" />
                  <Text style={styles.chipText}>{a}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Actions */}
        <TouchableOpacity
          style={[styles.primaryBtn, saving && { opacity: 0.6 }]}
          onPress={onSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="cloud-upload" size={18} color="#fff" />
              <Text style={styles.primaryBtnText}>Save profile</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryBtn} onPress={onClear}>
          <Text style={styles.secondaryBtnText}>Reset form</Text>
        </TouchableOpacity>

        {/* Sync footer */}
        <View style={styles.metaCard}>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Last save</Text>
            <Text
              style={[
                styles.metaValue,
                syncStatus === "synced" && { color: "#0f9d8a" },
                syncStatus === "offline" && { color: "#e67e22" },
              ]}
            >
              {syncStatus === "synced"
                ? "Synced to cloud"
                : syncStatus === "offline"
                  ? "Local only (server unreachable)"
                  : "Not saved yet"}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Device ID</Text>
            <Text style={styles.metaValueMono} numberOfLines={1}>
              {deviceId.slice(0, 18)}…
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f7f6",
  },
  container: {
    padding: 20,
    paddingBottom: 140,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 20,
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#0f9d8a",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 12,
    color: "#777",
    marginTop: 2,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    color: "#0f9d8a",
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 12,
    color: "#777",
    marginTop: 6,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e3e8e6",
    backgroundColor: "#fafbfa",
    padding: 12,
    borderRadius: 10,
    fontSize: 14,
    color: "#222",
  },
  multiline: {
    minHeight: 70,
    textAlignVertical: "top",
  },
  inputError: {
    borderColor: "#e74c3c",
  },
  errorHint: {
    color: "#e74c3c",
    fontSize: 11,
    marginTop: 4,
  },
  hint: {
    fontSize: 11,
    color: "#888",
    marginTop: 8,
    lineHeight: 16,
  },
  countPill: {
    backgroundColor: "#fff4e0",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    marginBottom: 12,
  },
  countPillText: {
    color: "#e67e22",
    fontWeight: "700",
    fontSize: 12,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#fde4e1",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  chipText: {
    fontSize: 11,
    color: "#c0392b",
    fontWeight: "600",
  },
  primaryBtn: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#0f9d8a",
    paddingVertical: 14,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  secondaryBtn: {
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 6,
  },
  secondaryBtnText: {
    color: "#777",
    fontSize: 13,
  },
  metaCard: {
    marginTop: 18,
    backgroundColor: "#eef7f5",
    padding: 14,
    borderRadius: 12,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  metaLabel: {
    fontSize: 12,
    color: "#666",
  },
  metaValue: {
    fontSize: 12,
    color: "#444",
    fontWeight: "600",
  },
  metaValueMono: {
    fontSize: 11,
    color: "#666",
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace" }),
    maxWidth: "60%",
  },
});
