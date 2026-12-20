import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

/**
 * Page 1 of 3: First-time Get Started splash screen.
 * Matches `app responsive/splash screen.jpg`.
 */
export default function OnboardingScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-paper-bg" edges={["top", "bottom"]}>
      <StatusBar style="dark" />
      <View className="flex-1 justify-between px-6 pb-8">
        {/* Top spacer for balanced vertical centering */}
        <View className="h-12" />

        {/* Centered editorial headline */}
        <View className="items-center px-2">
          <Text className="font-headline-bold text-[34px] text-[#1A1A1A] text-center leading-tight tracking-tight">
            Store Your Memories
          </Text>
          <Text className="font-headline-italic text-[28px] text-primary text-center mt-1 leading-tight">
            Via Dia.
          </Text>
        </View>

        {/* Bottom pill Get Started button */}
        <Pressable
          onPress={() => router.replace("/(auth)/open-diary")}
          className="w-full rounded-full bg-[#1A1A1A] py-4 items-center justify-center active:opacity-85"
        >
          <Text className="font-body-semibold text-base text-white tracking-wide">
            Get Started
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
