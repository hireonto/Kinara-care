import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { askTovia, demoReminders, speakReminder } from "../lib/tovia";

// Parent home screen — buzurgon ke liye: bada text, ek bada Tovia button,
// reminder list, laal emergency button. Koi menu, koi login jhanjhat nahi
// (admin family member setup karta hai, Plus/Care plan mein app included).
export default function ParentHome() {
  const [answer, setAnswer] = useState<string>("");
  const [talking, setTalking] = useState(false);

  async function talkToTovia() {
    setTalking(true);
    // Production: LiveKit voice session yahan khulega.
    const reply = await askTovia("meri dawai kaun si hai");
    setAnswer(reply);
    setTalking(false);
  }

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.hello}>Namaste Maa ji 🙏</Text>
      <Text style={styles.sub}>Main Tovia hoon. Baat karne ke liye bada button dabaiye.</Text>

      <Pressable style={styles.talk} onPress={talkToTovia} accessibilityLabel="Tovia se baat karein">
        <Text style={styles.talkText}>{talking ? "🎙️ Sun rahi hoon…" : "🎙️ Tovia se baat karein"}</Text>
      </Pressable>
      {answer ? <Text style={styles.answer}>{answer}</Text> : null}

      <Text style={styles.heading}>Aaj ke reminder</Text>
      {demoReminders.map((r) => (
        <Pressable key={r.id} style={styles.reminder} onPress={() => speakReminder(r)}>
          <Text style={styles.reminderText}>💊 {r.label}</Text>
          <Text style={styles.reminderTime}>{r.time} · sunne ke liye dabaiye 🔊</Text>
        </Pressable>
      ))}

      <Pressable style={styles.emergency} accessibilityLabel="Emergency madad">
        <Text style={styles.emergencyText}>🚨 Madad chahiye</Text>
        <Text style={styles.emergencySub}>Dabate hi family ko turant khabar jayegi</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 24, gap: 16, backgroundColor: "#fff7ed", flexGrow: 1 },
  hello: { fontSize: 32, fontWeight: "700", color: "#431407" },
  sub: { fontSize: 19, color: "#7c2d12" },
  talk: { backgroundColor: "#ea580c", borderRadius: 28, paddingVertical: 36, alignItems: "center" },
  talkText: { color: "#fff", fontSize: 26, fontWeight: "700" },
  answer: { fontSize: 20, backgroundColor: "#fff", borderRadius: 16, padding: 16, color: "#431407" },
  heading: { fontSize: 22, fontWeight: "700", color: "#431407", marginTop: 8 },
  reminder: { backgroundColor: "#fff", borderRadius: 16, padding: 18 },
  reminderText: { fontSize: 20, color: "#431407" },
  reminderTime: { fontSize: 16, color: "#9a3412", marginTop: 4 },
  emergency: { backgroundColor: "#dc2626", borderRadius: 28, paddingVertical: 28, alignItems: "center", marginTop: 12 },
  emergencyText: { color: "#fff", fontSize: 28, fontWeight: "800" },
  emergencySub: { color: "#fee2e2", fontSize: 16, marginTop: 4 },
});
