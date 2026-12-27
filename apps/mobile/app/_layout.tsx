import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "Kinara Care 🌅" }} />
      <Stack.Screen name="family" options={{ title: "Family report" }} />
    </Stack>
  );
}
