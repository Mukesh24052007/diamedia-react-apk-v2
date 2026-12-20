import { Stack } from "expo-router";

export const unstable_settings = {
  initialRouteName: "open-diary",
};

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="open-diary" />
      <Stack.Screen name="new-diary" />
    </Stack>
  );
}
