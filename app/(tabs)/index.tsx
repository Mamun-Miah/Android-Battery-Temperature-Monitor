import * as Battery from "expo-battery";
import React, { useEffect, useState } from "react";
import {
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { getBatteryTemperature } from "../../utils/BatteryTemp";

// ── helpers ───────────────────────────────────────────────────
const getTempMeta = (t) => {
  if (t === null) return { color: "#888", label: "No Data" };
  if (t < 30) return { color: "#34D399", label: "Cool ✓" };
  if (t < 37) return { color: "#FBBF24", label: "Warm" };
  if (t < 45) return { color: "#F97316", label: "Hot!" };
  return { color: "#EF4444", label: "🔥 Critical" };
};

const getLevelColor = (l) => {
  if (l > 0.5) return "#34D399";
  if (l > 0.2) return "#FBBF24";
  return "#EF4444";
};

const getStateLabel = (state) => {
  switch (state) {
    case Battery.BatteryState.CHARGING:
      return "⚡ Charging";
    case Battery.BatteryState.FULL:
      return "🔋 Full";
    case Battery.BatteryState.UNPLUGGED:
      return "🔋 Discharging";
    default:
      return "❓ Unknown";
  }
};

// ── status bar pill ───────────────────────────────────────────
const StatusPill = ({ level, temp }) => {
  const meta = getTempMeta(temp);
  const lvlClr = getLevelColor(level ?? 1);

  return (
    <View style={pill.wrapper} pointerEvents="none">
      <View style={pill.pill}>
        <Text style={[pill.temp, { color: meta.color }]}>
          {temp !== null ? `${temp.toFixed(1)}°C` : "N/A"}
        </Text>
        <View style={pill.divider} />
        <Text style={[pill.level, { color: lvlClr }]}>
          {level !== null ? `${Math.round(level * 100)}%` : "—"}
        </Text>
      </View>
    </View>
  );
};

// ── card ──────────────────────────────────────────────────────
const Card = ({ label, value, color }) => (
  <View style={card.box}>
    <Text style={card.label}>{label}</Text>
    <Text style={[card.value, color && { color }]}>{value ?? "—"}</Text>
  </View>
);

// ── main ──────────────────────────────────────────────────────
export default function App() {
  const [level, setLevel] = useState(null);
  const [state, setState] = useState(null);
  const [temp, setTemp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastSync, setLastSync] = useState(null);

  const fetchAll = async () => {
    try {
      const [lvl, st, temp] = await Promise.all([
        Battery.getBatteryLevelAsync(),
        Battery.getBatteryStateAsync(),
        getBatteryTemperature(),
      ]);
      setLevel(lvl);
      setState(st);
      setTemp(temp);
      setLastSync(new Date().toLocaleTimeString());
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();

    // live listeners
    const lvlSub = Battery.addBatteryLevelListener(({ batteryLevel }) => {
      setLevel(batteryLevel);
    });
    const stSub = Battery.addBatteryStateListener(({ batteryState }) => {
      setState(batteryState);
    });

    // refresh every 10s
    const timer = setInterval(fetchAll, 10000);

    return () => {
      lvlSub.remove();
      stSub.remove();
      clearInterval(timer);
    };
  }, []);

  const meta = getTempMeta(temp);
  const lvlClr = getLevelColor(level ?? 1);
  const fillPct = Math.min(((temp ?? 0) / 60) * 100, 100);
  const lvlPct = Math.round((level ?? 0) * 100);

  return (
    <View style={s.root}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />
      <StatusPill level={level} temp={temp} />

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        {/* header */}
        <View style={s.header}>
          <View>
            <Text style={s.title}>Battery</Text>
            <Text style={s.title}>Monitor</Text>
          </View>
          <TouchableOpacity style={s.refreshBtn} onPress={fetchAll}>
            <Text style={s.refreshTxt}>↻ Refresh</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <Text style={s.loading}>Loading battery info...</Text>
        ) : (
          <>
            {/* hero temperature */}
            <View style={s.hero}>
              <Text style={s.heroSub}>TEMPERATURE</Text>
              <Text style={[s.heroTemp, { color: meta.color }]}>
                {temp !== null ? `${temp.toFixed(1)}°C` : "N/A"}
              </Text>
              <Text style={[s.heroLabel, { color: meta.color }]}>
                {meta.label}
              </Text>

              {/* temp gauge */}
              <View style={s.gaugeTrack}>
                <View
                  style={[
                    s.gaugeFill,
                    { width: `${fillPct}%`, backgroundColor: meta.color },
                  ]}
                />
              </View>
              <View style={s.gaugeMarkers}>
                {["0°", "15°", "30°", "45°", "60°"].map((m) => (
                  <Text key={m} style={s.markerTxt}>
                    {m}
                  </Text>
                ))}
              </View>

              {temp === null && (
                <Text style={s.tempNote}>
                  ⚠ Temperature requires a real device build
                </Text>
              )}
            </View>

            {/* stat grid */}
            <View style={s.grid}>
              <Card label="Battery Level" value={`${lvlPct}%`} color={lvlClr} />
              <Card label="Status" value={getStateLabel(state)} />
            </View>

            {/* charge bar */}
            <View style={s.section}>
              <View style={s.sectionHeader}>
                <Text style={s.sectionTitle}>Charge Level</Text>
                <Text style={[s.sectionValue, { color: lvlClr }]}>
                  {lvlPct}%
                </Text>
              </View>
              <View style={s.levelTrack}>
                <View
                  style={[
                    s.levelFill,
                    { width: `${lvlPct}%`, backgroundColor: lvlClr },
                  ]}
                />
              </View>
            </View>

            {/* low battery warning */}
            {lvlPct <= 20 && (
              <View style={s.warning}>
                <Text style={s.warningTxt}>
                  🔴 Low Battery! Please charge your device.
                </Text>
              </View>
            )}

            {/* last synced */}
            {lastSync && <Text style={s.sync}>Last updated: {lastSync}</Text>}
          </>
        )}
      </ScrollView>
    </View>
  );
}

// ── styles ────────────────────────────────────────────────────
const BG = "#0D0D14";
const CARD = "#161622";
const LINE = "#22223a";

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight ?? 44) + 16 : 60,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 32,
  },
  title: { fontSize: 32, fontWeight: "900", color: "#fff", lineHeight: 36 },
  refreshBtn: {
    backgroundColor: CARD,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: LINE,
    marginTop: 4,
  },
  refreshTxt: { color: "#aaa", fontSize: 13, fontWeight: "600" },
  loading: { color: "#888", textAlign: "center", marginTop: 80, fontSize: 16 },

  hero: {
    backgroundColor: CARD,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: LINE,
  },
  heroSub: {
    color: "#555",
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: "700",
    marginBottom: 8,
  },
  heroTemp: { fontSize: 80, fontWeight: "900", letterSpacing: -2 },
  heroLabel: { fontSize: 16, fontWeight: "700", marginBottom: 24 },

  gaugeTrack: {
    width: "100%",
    height: 8,
    backgroundColor: LINE,
    borderRadius: 4,
    overflow: "hidden",
  },
  gaugeFill: { height: "100%", borderRadius: 4 },
  gaugeMarkers: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 8,
  },
  markerTxt: { color: "#444", fontSize: 11 },
  tempNote: {
    color: "#666",
    fontSize: 12,
    marginTop: 16,
    textAlign: "center",
    fontStyle: "italic",
  },

  grid: { flexDirection: "row", gap: 12, marginBottom: 16 },

  section: {
    backgroundColor: CARD,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: LINE,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    color: "#888",
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  sectionValue: { fontSize: 20, fontWeight: "800" },
  levelTrack: {
    height: 10,
    backgroundColor: LINE,
    borderRadius: 5,
    overflow: "hidden",
  },
  levelFill: { height: "100%", borderRadius: 5 },

  warning: {
    backgroundColor: "#2d1010",
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#5a1a1a",
  },
  warningTxt: { color: "#EF4444", fontWeight: "600", textAlign: "center" },

  sync: { color: "#444", fontSize: 12, textAlign: "center", marginTop: 8 },
});

const card = StyleSheet.create({
  box: {
    flex: 1,
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: LINE,
  },
  label: {
    color: "#666",
    fontSize: 11,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  value: { color: "#fff", fontSize: 16, fontWeight: "700" },
});

const pill = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: 0,
    right: 0,
    zIndex: 999,
    paddingTop: (StatusBar.currentHeight ?? 44) + 2,
    paddingRight: 12,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.65)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  temp: { fontSize: 12, fontWeight: "700" },
  divider: {
    width: 1,
    height: 10,
    backgroundColor: "#444",
    marginHorizontal: 6,
  },
  level: { fontSize: 12, fontWeight: "600" },
});
