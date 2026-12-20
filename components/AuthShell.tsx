import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import {
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const BG_IMAGE_URI =
  "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=2560&q=90";

interface AuthShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  onBack?: () => void;
  showLogoMark?: boolean;
}

/**
 * Shared mobile auth layout mirroring diamedia-next-web-v2 (OpenDiaryView / NewDiaryView)
 * and the reference screenshots in `app responsive/`.
 */
export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
}: AuthShellProps) {
  return (
    <View className="flex-1 bg-[#1A1A1A]">
      <StatusBar style="light" />
      <ImageBackground
        source={{ uri: BG_IMAGE_URI }}
        resizeMode="cover"
        className="flex-1"
      >
        {/* Dark atmospheric scrim matching web gradient overlay */}
        <View
          className="flex-1"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.62)" }}
        >
          <SafeAreaView className="flex-1" edges={["top"]}>
            <KeyboardAvoidingView
              className="flex-1"
              behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
              <ScrollView
                className="flex-1"
                contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end" }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
              >
                {/* Hero Copy over Background Photo */}
                <View className="flex-1 items-center justify-center px-6 pt-12 pb-10 min-h-[210px]">
                  <Text className="font-body-semibold text-[11px] uppercase tracking-[3px] text-[#FCDEBA]">
                    {eyebrow}
                  </Text>
                  <Text className="font-headline-bold text-[36px] text-white text-center mt-2 leading-tight">
                    {title}
                  </Text>
                  <Text className="font-body text-[13px] text-white/85 text-center mt-2 max-w-[260px] leading-5">
                    {subtitle}
                  </Text>
                </View>

                {/* Bottom Cream Sheet */}
                <View
                  className="w-full rounded-t-[36px] bg-[#FAF6EE] border-t border-[#E8DFD3] px-6 pt-8 pb-10"
                  style={{ minHeight: "62%" }}
                >
                  {children}
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </View>
      </ImageBackground>
    </View>
  );
}
