import "@/global.css";
import { useEffect } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Newsreader_400Regular } from "@expo-google-fonts/newsreader/400Regular";
import { Newsreader_400Regular_Italic } from "@expo-google-fonts/newsreader/400Regular_Italic";
import { Newsreader_500Medium } from "@expo-google-fonts/newsreader/500Medium";
import { Newsreader_600SemiBold } from "@expo-google-fonts/newsreader/600SemiBold";
import { Newsreader_700Bold } from "@expo-google-fonts/newsreader/700Bold";
import { LibreFranklin_300Light } from "@expo-google-fonts/libre-franklin/300Light";
import { LibreFranklin_400Regular } from "@expo-google-fonts/libre-franklin/400Regular";
import { LibreFranklin_500Medium } from "@expo-google-fonts/libre-franklin/500Medium";
import { LibreFranklin_600SemiBold } from "@expo-google-fonts/libre-franklin/600SemiBold";
import { LibreFranklin_700Bold } from "@expo-google-fonts/libre-franklin/700Bold";
import { colors } from "@/constants/theme";
import { AppProvider, useApp } from "@/lib/app-context";

SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = {
  initialRouteName: "onboarding",
};

function RootNavigator({ fontsReady }: { fontsReady: boolean }) {
  const { isLoaded, isSignedIn } = useApp();

  useEffect(() => {
    if (fontsReady && isLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsReady, isLoaded]);

  if (!fontsReady || !isLoaded) {
    return null;
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors["paper-bg"] },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Protected guard={Boolean(isSignedIn)}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="readdiary/[username]" />
          <Stack.Screen name="shareddiary/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={!isSignedIn}>
          {/* First-time Get Started screen shown first */}
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Newsreader_400Regular,
    Newsreader_400Regular_Italic,
    Newsreader_500Medium,
    Newsreader_600SemiBold,
    Newsreader_700Bold,
    LibreFranklin_300Light,
    LibreFranklin_400Regular,
    LibreFranklin_500Medium,
    LibreFranklin_600SemiBold,
    LibreFranklin_700Bold,
  });

  return (
    <AppProvider>
      <RootNavigator fontsReady={Boolean(fontsLoaded || fontError)} />
    </AppProvider>
  );
}
