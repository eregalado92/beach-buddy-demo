// App.js — Beach Buddy demo with pull-to-refresh + optional bottom refresh
import React, { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import {
  StyleSheet,
  Text,
  View,
  Image,
  Alert,
  ScrollView,
  Button,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { Audio } from "expo-av";
import { Accelerometer } from "expo-sensors";

// helper for mock numbers
function randomIn(min, max, decimals = 0) {
  const n = Math.random() * (max - min) + min;
  return Number(n.toFixed(decimals));
}

export default function App() {
  // ===== state =====
  const [tilt, setTilt] = useState({ x: 0, y: 0, z: 0 });
  const [sound, setSound] = useState(null);
  const [lastAction, setLastAction] = useState("None");

  const [conditions, setConditions] = useState({
    spot: "Palm Beach, FL",
    seaTempF: 82,
    windMph: 9,
    swellFt: 2.5,
    uvIndex: 6,
    advisory: "None",
  });

  // pull-to-refresh state
  const [refreshing, setRefreshing] = useState(false);

  // accelerometer
  useEffect(() => {
    Accelerometer.setUpdateInterval(300);
    const sub = Accelerometer.addListener((d) => setTilt(d));
    return () => sub && sub.remove();
  }, []);

  // sound
  async function playBeep(volume = 1.0) {
    try {
      if (sound) {
        await sound.unloadAsync();
        setSound(null);
      }
      const { sound: s } = await Audio.Sound.createAsync(
        require("./assets/beep.mp3")
      );
      setSound(s);
      await s.setVolumeAsync(volume);
      await s.playAsync();
      setLastAction(`Played beep @ volume ${volume}`);
    } catch (e) {
      Alert.alert("Sound error", String(e));
    }
  }

  const onCreateAlert = (threshold) => {
    setLastAction(`Created “UV < ${threshold}” alert`);
    Alert.alert("Alert saved", `We'll notify when UV < ${threshold}`);
  };

  // mock fetch
  const refreshMock = () => {
    const next = {
      spot: "Palm Beach, FL",
      seaTempF: randomIn(78, 86, 0),
      windMph: randomIn(0, 20, 0),
      swellFt: randomIn(0.5, 6, 1),
      uvIndex: randomIn(1, 11, 0),
      advisory: Math.random() < 0.3 ? "Moderate rip current risk" : "None",
    };
    setConditions(next);
    setLastAction("Refreshed mock conditions");
  };

  // pull-down handler
  const onRefresh = async () => {
    setRefreshing(true);
    // simulate network latency
    await new Promise((r) => setTimeout(r, 400));
    refreshMock();
    setRefreshing(false);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#1976D2"      // iOS spinner color
          colors={["#1976D2"]}      // Android spinner colors
        />
      }
    >
      <Text style={styles.title}>Beach Buddy (Demo)</Text>
      <Text style={styles.subtitle}>Android-first (Expo React Native)</Text>

      <Image
        source={require("./assets/icon.png")}
        style={styles.logo}
        resizeMode="contain"
      />

      {/* CONDITIONS CARD */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>
            Conditions — {conditions.spot}
          </Text>
          {/* (removed header refresh button) */}
        </View>

        <View style={styles.rowBetween}>
          <View style={styles.kv}>
            <Text style={styles.k}>Sea Temp</Text>
            <Text style={styles.v}>{conditions.seaTempF} °F</Text>
          </View>
          <View style={styles.kv}>
            <Text style={styles.k}>Wind</Text>
            <Text style={styles.v}>{conditions.windMph} mph</Text>
          </View>
        </View>

        <View style={[styles.rowBetween, { marginTop: 8 }]}>
          <View style={styles.kv}>
            <Text style={styles.k}>Swell</Text>
            <Text style={styles.v}>{conditions.swellFt} ft</Text>
          </View>
          <View style={styles.kv}>
            <Text style={styles.k}>UV</Text>
            <Text style={styles.v}>{conditions.uvIndex}</Text>
          </View>
        </View>

        <View style={{ marginTop: 8 }}>
          <Text style={styles.k}>Advisory</Text>
          <Text
            style={[styles.v, conditions.advisory !== "None" && { color: "#D32F2F" }]}
          >
            {conditions.advisory}
          </Text>
        </View>
      </View>

      {/* Canvas via SVG */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Sea State (Canvas)</Text>
        <Svg width="100%" height="120">
          <Rect x="0" y="0" width="100%" height="120" fill="#E6F4FF" />
          <Path
            d="M 0 80 Q 60 40, 120 80 T 240 80 T 360 80 T 480 80"
            stroke="#1E88E5"
            strokeWidth="4"
            fill="none"
          />
        </Svg>
        <Text style={styles.muted}>Vector “wave” drawn with react-native-svg</Text>
      </View>

      {/* Sensor values */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Device Tilt (Accelerometer)</Text>
        <Text style={styles.code}>
          x: {tilt.x.toFixed(2)}  y: {tilt.y.toFixed(2)}  z: {tilt.z.toFixed(2)}
        </Text>
        <Text style={styles.muted}>Sensor is invisible; we show values here.</Text>
      </View>

      {/* Buttons */}
      <View style={styles.row}>
        <Button title="Play Beep" onPress={() => playBeep(1.0)} />
        <View style={{ width: 12 }} />
        <Button title="Quiet Beep" onPress={() => playBeep(0.3)} />
      </View>

      <View style={styles.row}>
        <Button title="Create UV < 7 Alert" onPress={() => onCreateAlert(7)} />
        <View style={{ width: 12 }} />
        <Button
          title="Create Wind < 10 Alert"
          onPress={() => setLastAction('Created “Wind < 10” alert')}
        />
      </View>

      {/* Last Action */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Last Action</Text>
        <Text style={styles.code}>{lastAction}</Text>
      </View>

      {/* Bottom centered refresh button (optional) */}
      <View style={styles.footer}>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshBtn}>
          <Text style={styles.refreshTxt}>Refresh</Text>
        </TouchableOpacity>
      </View>

      <StatusBar style="auto" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 56, paddingBottom: 56, paddingHorizontal: 20, backgroundColor: "#fff" },
  title: { fontSize: 28, fontWeight: "800", marginBottom: 4 },
  subtitle: { color: "#666", marginBottom: 12, fontSize: 16 },
  logo: { width: "100%", height: 80, marginBottom: 12 },

  card: {
    backgroundColor: "#fafafa",
    borderColor: "#e0e0e0",
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8
  },
  cardTitle: { fontSize: 20, fontWeight: "700" },

  row: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  rowBetween: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },

  kv: { width: "48%", paddingVertical: 4 },
  k: { fontSize: 12, color: "#666" },
  v: { fontSize: 24, fontWeight: "800" },

  muted: { color: "#666", marginTop: 6 },
  code: { fontFamily: "monospace", marginTop: 4, fontSize: 16 },

  // shared refresh button style (used in footer)
  refreshBtn: {
    backgroundColor: "#1976D2",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10
  },
  refreshTxt: { color: "white", fontWeight: "700" },

  footer: {
    marginTop: 8,
    alignItems: "center",
  },
});
