import { AuthShell } from "@/components/AuthShell";
import { colors } from "@/constants/theme";
import { useApp } from "@/lib/app-context";
import { authClient } from "@/lib/auth-client";
import { isValidEmail } from "@/lib/auth-validation";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

/**
 * Page 2 of 3: Open Diary (Log In) screen.
 * Visual design mirrors `app responsive/LogIn.jpg` and
 * `diamedia-next-web-v2/src/components/OpenDiaryView.tsx`.
 * Uses Better Auth Email OTP (code sent to registered email) and Password/Username login.
 */
export default function OpenDiaryScreen() {
  const router = useRouter();
  const { setCurrentUser } = useApp();

  // Default to Email OTP per user requirement; toggle to Password/Key login anytime
  const [isOtpMode, setIsOtpMode] = useState(true);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const clearFeedback = () => {
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleSendOtp = async () => {
    clearFeedback();
    const cleanEmail = identifier.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setErrorMessage("Please enter your registered email address to receive the code.");
      return;
    }

    setIsSendingOtp(true);
    const res = await authClient.sendSignInOtp(cleanEmail);
    setIsSendingOtp(false);

    if (!res.ok) {
      setErrorMessage(res.error || "Failed to dispatch verification code.");
      return;
    }

    setOtpSent(true);
    setCooldown(60);
    setInfoMessage(`Code sent to ${cleanEmail}`);
  };

  const handleVerifyOtp = async () => {
    clearFeedback();
    const cleanEmail = identifier.trim().toLowerCase();
    const cleanOtp = otpCode.trim();

    if (!isValidEmail(cleanEmail)) {
      setErrorMessage("Please enter your registered email address.");
      return;
    }
    if (cleanOtp.length < 6) {
      setErrorMessage("Please enter the 6-digit Code.");
      return;
    }

    setIsLoading(true);
    const res = await authClient.signInWithEmailOtp(cleanEmail, cleanOtp);
    setIsLoading(false);

    if (!res.ok || !res.data?.user) {
      setErrorMessage(res.error || "Invalid or expired code.");
      return;
    }

    setCurrentUser(res.data.user);
    router.replace("/(tabs)/your-diary");
  };

  const handlePasswordSubmit = async () => {
    clearFeedback();
    const cleanId = identifier.trim();
    if (!cleanId) {
      setErrorMessage("Please enter your email or diary username.");
      return;
    }
    if (!password) {
      setErrorMessage("Please enter your secret diary key.");
      return;
    }

    setIsLoading(true);
    const res = cleanId.includes("@")
      ? await authClient.signInWithEmail(cleanId, password, rememberMe)
      : await authClient.signInWithUsername(cleanId, password, rememberMe);
    setIsLoading(false);

    if (!res.ok || !res.data?.user) {
      setErrorMessage(
        res.error || "Incorrect credentials. Please verify your email and key."
      );
      return;
    }

    setCurrentUser(res.data.user);
    router.replace("/(tabs)/your-diary");
  };

  const handleGooglePress = () => {
    clearFeedback();
    setInfoMessage(
      "Google sign-in requires the @better-auth/expo server plugin to be deployed on diamedia.in. Please use Email Code or Secret Key for now."
    );
  };

  return (
    <AuthShell
      eyebrow="WELCOME BACK."
      title="Open Your Diary"
      subtitle="Continue writing today's thoughts & memories"
      onBack={() => router.replace("/onboarding")}
      showLogoMark
    >
      <View className="flex-1 justify-between">
        <View>
          {/* Sheet Heading */}
          <View className="items-center mb-6">
            <Text className="font-headline-bold text-[28px] text-ink-text tracking-tight">
              Log In
            </Text>
            <Text className="font-body text-xs text-on-surface-variant text-center mt-1.5 leading-4">
              {isOtpMode
                ? otpSent
                  ? "Enter the 6-digit Code sent to your inbox"
                  : "We'll send a one-time Code to your email"
                : "Enter your diary credentials to unlock your pages"}
            </Text>
          </View>

          {/* Error / Info Alerts */}
          {errorMessage ? (
            <View className="mb-4 p-3 rounded-xl bg-error-container border border-on-error-container/20">
              <Text className="font-body text-xs text-on-error-container leading-4">
                {errorMessage}
              </Text>
            </View>
          ) : null}

          {infoMessage ? (
            <View className="mb-4 p-3 rounded-xl bg-primary-fixed/40 border border-primary-fixed-dim">
              <Text className="font-body text-xs text-on-primary-fixed leading-4">
                {infoMessage}
              </Text>
            </View>
          ) : null}

          {/* Form Body */}
          {isOtpMode ? (
            <View className="gap-4">
              {/* Registered Email */}
              <View>
                <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
                  Registered Email
                </Text>
                <View className="flex-row items-center bg-white border border-ui-frame rounded-2xl pl-4 pr-2">
                  <View className="mr-2.5">
                    <SymbolView
                      name={{ ios: "envelope", android: "mail", web: "mail" }}
                      size={18}
                      tintColor="#7A736A"
                    />
                  </View>
                  <TextInput
                    value={identifier}
                    onChangeText={(text) => {
                      setIdentifier(text);
                      if (otpSent) setOtpSent(false);
                    }}
                    placeholder="Enter registered email"
                    placeholderTextColor="#9A948D"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    className="flex-1 py-4 font-body text-sm text-ink-text"
                  />
                  {otpSent ? (
                    <Pressable
                      onPress={handleSendOtp}
                      disabled={isSendingOtp || cooldown > 0}
                      className={`px-3 py-2 rounded-xl ${isSendingOtp || cooldown > 0
                        ? "bg-leather-accent/60"
                        : "bg-leather-accent active:opacity-85"
                        }`}
                    >
                      <Text className="font-body-semibold text-[11px] text-white">
                        {isSendingOtp
                          ? "Sending..."
                          : cooldown > 0
                            ? `${cooldown}s`
                            : "Resend"}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              {otpSent ? (
                <View>
                  <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
                    6-Digit Code
                  </Text>
                  <TextInput
                    value={otpCode}
                    onChangeText={(text) =>
                      setOtpCode(text.replace(/[^0-9]/g, "").slice(0, 6))
                    }
                    placeholder="• • • • • •"
                    placeholderTextColor="#9A948D"
                    keyboardType="number-pad"
                    maxLength={6}
                    className="w-full px-4 py-4 text-center tracking-[8px] font-headline-bold text-xl bg-white border border-ui-frame rounded-2xl text-ink-text"
                  />
                </View>
              ) : null}

              <Pressable
                onPress={otpSent ? handleVerifyOtp : handleSendOtp}
                disabled={isLoading || isSendingOtp}
                className={`w-full mt-1 py-4 rounded-2xl bg-active-charcoal items-center justify-center flex-row gap-2 ${isLoading || isSendingOtp ? "opacity-70" : "active:opacity-90"
                  }`}
              >
                {isLoading || isSendingOtp ? (
                  <ActivityIndicator size="small" color={colors["paper-bg"]} />
                ) : null}
                <Text className="font-body-semibold text-sm text-paper-bg tracking-wide">
                  {otpSent
                    ? isLoading
                      ? "Unlocking..."
                      : "Unlock Diary"
                    : isSendingOtp
                      ? "Sending Code..."
                      : "Send Verification Code"}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setIsOtpMode(false);
                  clearFeedback();
                }}
                className="self-center py-1"
              >
                <Text className="font-body-semibold text-xs text-leather-accent">
                  Use password / secret key instead
                </Text>
              </Pressable>
            </View>
          ) : (
            <View className="gap-4">
              {/* Email or Username (matches LogIn.jpg) */}
              <View>
                <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
                  Email or Username
                </Text>
                <View className="flex-row items-center bg-white border border-ui-frame rounded-2xl px-4">
                  <View className="mr-2.5">
                    <SymbolView
                      name={{ ios: "envelope", android: "mail", web: "mail" }}
                      size={18}
                      tintColor="#7A736A"
                    />
                  </View>
                  <TextInput
                    value={identifier}
                    onChangeText={setIdentifier}
                    placeholder="Enter your email or username"
                    placeholderTextColor="#9A948D"
                    autoCapitalize="none"
                    autoCorrect={false}
                    className="flex-1 py-4 font-body text-sm text-ink-text"
                  />
                </View>
              </View>

              {/* Password / Secret Key (matches LogIn.jpg) */}
              <View>
                <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
                  Password / Secret Key
                </Text>
                <View className="flex-row items-center bg-white border border-ui-frame rounded-2xl px-4">
                  <View className="mr-2.5">
                    <SymbolView
                      name={{ ios: "lock", android: "lock", web: "lock" }}
                      size={18}
                      tintColor="#7A736A"
                    />
                  </View>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter your secret key"
                    placeholderTextColor="#9A948D"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    className="flex-1 py-4 font-body text-sm text-ink-text"
                  />
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    className="pl-2 py-2"
                    hitSlop={8}
                    accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                  >
                    <SymbolView
                      name={{
                        ios: showPassword ? "eye.slash" : "eye",
                        android: showPassword ? "visibility_off" : "visibility",
                        web: showPassword ? "visibility_off" : "visibility",
                      }}
                      size={18}
                      tintColor="#7A736A"
                    />
                  </Pressable>
                </View>

                <View className="flex-row justify-between items-center mt-2.5 px-1">
                  <Pressable
                    onPress={() => setRememberMe((prev) => !prev)}
                    className="flex-row items-center gap-2"
                  >
                    <View
                      className={`w-4 h-4 rounded items-center justify-center border ${rememberMe
                        ? "bg-leather-accent border-leather-accent"
                        : "bg-white border-ui-frame"
                        }`}
                    >
                      {rememberMe ? (
                        <SymbolView
                          name={{ ios: "checkmark", android: "check", web: "check" }}
                          size={11}
                          tintColor="#FFFFFF"
                        />
                      ) : null}
                    </View>
                    <Text className="font-body text-xs text-on-surface-variant">
                      Remember me
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setIsOtpMode(true);
                      clearFeedback();
                    }}
                  >
                    <Text className="font-body-semibold text-xs text-leather-accent">
                      Use email code?
                    </Text>
                  </Pressable>
                </View>
              </View>

              <Pressable
                onPress={handlePasswordSubmit}
                disabled={isLoading}
                className={`w-full mt-1 py-4 rounded-2xl bg-active-charcoal items-center justify-center flex-row gap-2 ${isLoading ? "opacity-70" : "active:opacity-90"
                  }`}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color={colors["paper-bg"]} />
                ) : null}
                <Text className="font-body-semibold text-sm text-paper-bg tracking-wide">
                  {isLoading ? "Opening Diary..." : "Log In"}
                </Text>
              </Pressable>
            </View>
          )}

          {/* OR Divider */}
          <View className="my-6 flex-row items-center gap-3">
            <View className="h-px flex-1 bg-ui-frame" />
            <Text className="font-body-medium text-[11px] uppercase tracking-wider text-outline">
              OR
            </Text>
            <View className="h-px flex-1 bg-ui-frame" />
          </View>

          {/* Google Button (matches LogIn.jpg) */}
          <Pressable
            onPress={handleGooglePress}
            className="w-full py-3.5 rounded-2xl bg-white border border-ui-frame flex-row items-center justify-center gap-2.5 active:opacity-80"
          >
            <Image
              source={require("@/assets/logo/google-g.svg")}
              style={{ width: 18, height: 18 }}
              contentFit="contain"
              accessibilityLabel="Google logo"
            />
            <Text className="font-body-semibold text-sm text-ink-text">
              Continue with Google
            </Text>
          </Pressable>
        </View>

        {/* Sign Up Footer pinned cleanly to the bottom */}
        <View className="mt-8 flex-row items-center justify-center gap-1">
          <Text className="font-body text-s text-on-surface-variant">
            Don&apos;t have an account?
          </Text>
          <Pressable onPress={() => router.push("/(auth)/new-diary")}>
            <Text className="font-body-bold text-s text-primary">Sign up</Text>
          </Pressable>
        </View>
      </View>
    </AuthShell>
  );
}
