import { ScrollView, StyleSheet, Text, View } from "react-native";

// Family / Admin view — pay karne wala beta/beti admin hai.
// Admin plan choose karta hai, parent add/edit karta hai, app on/off karta hai.
export default function FamilyView() {
  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.title}>Maa aaj achhi hain 😊</Text>
      <Text style={styles.sub}>Kamla Devi · Lucknow · Kinara Plus · App + call</Text>
      {[
        ["😊 Mood", "Khush / shaant"],
        ["💊 Dawai", "Subah ki li ✓"],
        ["📱 App", "On — Tovia se 2 baar baat"],
        ["📞 Agli call", "Aaj shaam 7:00"],
      ].map(([k, v]) => (
        <View key={k} style={styles.row}>
          <Text style={styles.key}>{k}</Text>
          <Text style={styles.value}>{v}</Text>
        </View>
      ))}
      <Text style={styles.note}>
        Admin controls: plan badlein, parent edit karein, app on/off karein.
        Basic plan par app band rehta hai, sirf normal phone call chalti hai.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 24, gap: 14, backgroundColor: "#fff7ed", flexGrow: 1 },
  title: { fontSize: 28, fontWeight: "700", color: "#431407" },
  sub: { fontSize: 16, color: "#7c2d12" },
  row: { flexDirection: "row", justifyContent: "space-between", backgroundColor: "#fff", borderRadius: 14, padding: 16 },
  key: { fontSize: 17, color: "#431407" },
  value: { fontSize: 17, fontWeight: "600", color: "#431407" },
  note: { fontSize: 15, color: "#9a3412" },
});
