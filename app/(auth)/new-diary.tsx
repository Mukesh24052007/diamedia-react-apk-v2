import { AuthShell } from "@/components/AuthShell";
import { colors } from "@/constants/theme";
import { useApp } from "@/lib/app-context";
import { authClient } from "@/lib/auth-client";
import {
  generateSecretKey,
  isValidDob,
  isValidEmail,
  isValidUsername,
} from "@/lib/auth-validation";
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

type StepNumber = 1 | 2 | 3 | 4 | 5;
type UsernameStatus = "idle" | "checking" | "available" | "taken" | "invalid";
type PersonaOption = "boy" | "girl";

const STEP_TITLES: Record<StepNumber, string> = {
  1: "Sign Up",
  2: "Diary Username",
  3: "Secret Cipher Key",
  4: "Date of Birth",
  5: "Select Persona",
};

const STEP_DESCRIPTIONS: Record<StepNumber, string> = {
  1: "Step 1 of 5 • Enter your email & verify code",
  2: "Step 2 of 5 • Choose your unique diary handle",
  3: "Step 3 of 5 • Set or generate your secret key",
  4: "Step 4 of 5 • Date of birth for milestone chapters",
  5: "Step 5 of 5 • Select your personal diary persona",
};

/**
 * Page 3 of 3: New Diary (Sign Up) 5-step screen.
 * Visual design mirrors `app responsive/SignUp.jpg` and
 * `diamedia-next-web-v2/src/components/NewDiaryView.tsx`.
 */
export default function NewDiaryScreen() {
  const router = useRouter();
  const { setCurrentUser } = useApp();

  const [step, setStep] = useState<StepNumber>(1);

  // Step 1: Email & OTP
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Step 2: Username
  const [username, setUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>("idle");
  const [usernameMessage, setUsernameMessage] = useState("");

  // Step 3: Secret Key
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Step 4: DOB
  const [dob, setDob] = useState("");

  // Step 5: Persona & Name
  const [persona, setPersona] = useState<PersonaOption>("boy");
  const [fullName, setFullName] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    const raw = username.trim().replace(/^@/, "");
    if (!raw || !isValidUsername(raw)) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      const res = await authClient.checkUsername(raw);
      if (cancelled) return;
      if (res.ok && res.data?.available) {
        setUsernameStatus("available");
        setUsernameMessage(`@${raw} is available for your chronicle!`);
      } else if (res.ok && res.data && !res.data.available) {
        setUsernameStatus("taken");
        setUsernameMessage(res.data.message || `@${raw} is already claimed.`);
      } else {
        setUsernameStatus("idle");
        setUsernameMessage("Could not verify username availability.");
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username]);

  const clearFeedback = () => {
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleSendOtp = async () => {
    clearFeedback();
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setErrorMessage("Please enter a valid email address to receive your verification code.");
      return;
    }

    setIsLoading(true);
    const res = await authClient.sendRegisterOtp(cleanEmail);
    setIsLoading(false);

    if (!res.ok) {
      setErrorMessage(res.error || "Failed to dispatch verification email.");
      return;
    }

    setOtpSent(true);
    setCooldown(60);
    setInfoMessage(
      res.data?.message || `Verification code sent to ${cleanEmail}`
    );
  };

  const handleVerifyOtp = async () => {
    clearFeedback();
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otpCode.trim();

    if (cleanOtp.length < 6) {
      setErrorMessage("Please enter the complete 6-digit verification code.");
      return;
    }

    setIsLoading(true);
    const res = await authClient.verifyRegisterOtp(cleanEmail, cleanOtp);
    setIsLoading(false);

    if (!res.ok) {
      setErrorMessage(res.error || "Invalid or expired code.");
      return;
    }

    setIsEmailVerified(true);
    setStep(2);
  };

  const handleProceedUsername = () => {
    clearFeedback();
    if (usernameStatus !== "available") {
      setErrorMessage("Please choose an available diary username.");
      return;
    }
    setStep(3);
  };

  const handleGenerateKey = (type: "poetic" | "cryptic") => {
    const key = generateSecretKey(type);
    setPassword(key);
    setConfirmPassword(key);
    setShowPassword(true);
    setInfoMessage("Secret key generated. Keep it safe!");
  };

  const handleProceedKey = () => {
    clearFeedback();
    if (password.length < 6) {
      setErrorMessage("Secret key must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Secret keys do not match.");
      return;
    }
    setStep(4);
  };

  const handleProceedDob = () => {
    clearFeedback();
    if (!isValidDob(dob)) {
      setErrorMessage("Please enter a valid date of birth (YYYY-MM-DD).");
      return;
    }
    setStep(5);
  };

  const handleFinalSubmit = async () => {
    clearFeedback();
    if (!agreeTerms) {
      setErrorMessage("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    setIsLoading(true);
    const res = await authClient.signUpWithEmail({
      email,
      password,
      name: fullName,
      username,
      dob: dob.trim(),
      persona,
    });
    setIsLoading(false);

    if (!res.ok || !res.data?.user) {
      setErrorMessage(res.error || "Could not craft diary. Please try again.");
      return;
    }

    setCurrentUser(res.data.user);
    router.replace("/(tabs)/your-diary");
  };

  const handleGooglePress = () => {
    clearFeedback();
    setInfoMessage(
      "Google sign-up requires the @better-auth/expo server plugin to be deployed on diamedia.in. Please use email & verification code for now."
    );
  };

  return (
    <AuthShell
      eyebrow="HELLO."
      title="Create Your Account"
      subtitle="Every big thing starts small"
      onBack={() => {
        clearFeedback();
        if (step > 1) {
          setStep((prev) => (prev - 1) as StepNumber);
        } else {
          router.replace("/(auth)/open-diary");
        }
      }}
    >
      {/* Header + Step pill (matches SignUp.jpg & NewDiaryStepProgress.tsx) */}
      <View className="mb-5">
        <View className="flex-row items-center justify-between">
          <Text className="font-headline-bold text-[26px] text-ink-text tracking-tight">
            {STEP_TITLES[step]}
          </Text>
          <View className="px-3 py-1 rounded-full bg-leather-accent/10 border border-leather-accent/25">
            <Text className="font-body-semibold text-[11px] text-leather-accent">
              Step {step}/5
            </Text>
          </View>
        </View>

        {/* 5-segment progress bar */}
        <View className="mt-3 flex-row gap-1.5">
          {([1, 2, 3, 4, 5] as StepNumber[]).map((s) => (
            <View
              key={s}
              className={`h-1.5 flex-1 rounded-full ${s <= step ? "bg-leather-accent" : "bg-ui-frame"
                }`}
            />
          ))}
        </View>

        <Text className="font-body-medium text-[11px] text-on-surface-variant mt-2">
          {STEP_DESCRIPTIONS[step]}
        </Text>
      </View>

      {/* Alerts */}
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

      {/* Step 1: Email + OTP (matches SignUp.jpg) */}
      {step === 1 ? (
        <View className="gap-3.5">
          <View>
            <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
              Email address
            </Text>
            <View className="flex-row items-center bg-white border border-ui-frame rounded-2xl px-3.5">
              <View className="mr-2.5">
                <SymbolView
                  name={{ ios: "envelope", android: "mail", web: "mail" }}
                  size={18}
                  tintColor="#7A736A"
                />
              </View>
              <TextInput
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (otpSent) setOtpSent(false);
                  setIsEmailVerified(false);
                }}
                placeholder="Enter your email"
                placeholderTextColor="#9A948D"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                className="flex-1 py-3.5 font-body text-sm text-ink-text"
              />
            </View>
          </View>

          {isEmailVerified ? (
            <Pressable
              onPress={() => setStep(2)}
              className="w-full py-4 rounded-2xl bg-active-charcoal items-center active:opacity-90"
            >
              <Text className="font-body-semibold text-sm text-paper-bg">
                Continue →
              </Text>
            </Pressable>
          ) : !otpSent ? (
            <Pressable
              onPress={handleSendOtp}
              disabled={isLoading}
              className={`w-full py-4 rounded-2xl bg-active-charcoal items-center justify-center flex-row gap-2 ${isLoading ? "opacity-70" : "active:opacity-90"
                }`}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={colors["paper-bg"]} />
              ) : null}
              <Text className="font-body-semibold text-sm text-paper-bg tracking-wide">
                {isLoading ? "Sending Code..." : "Send Verification Code"}
              </Text>
            </Pressable>
          ) : (
            <View className="gap-3.5">
              <View>
                <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
                  6-Digit Verification Code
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
                  className="w-full px-4 py-3.5 text-center tracking-[8px] font-headline-bold text-xl bg-white border border-ui-frame rounded-2xl text-ink-text"
                />
              </View>

              <Pressable
                onPress={handleVerifyOtp}
                disabled={isLoading}
                className={`w-full py-4 rounded-2xl bg-active-charcoal items-center justify-center flex-row gap-2 ${isLoading ? "opacity-70" : "active:opacity-90"
                  }`}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color={colors["paper-bg"]} />
                ) : null}
                <Text className="font-body-semibold text-sm text-paper-bg tracking-wide">
                  {isLoading ? "Verifying..." : "Verify & Continue"}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSendOtp}
                disabled={cooldown > 0 || isLoading}
                className="items-center py-1"
              >
                <Text
                  className="font-body-medium text-xs"
                  style={{
                    color: cooldown > 0 ? colors.outline : colors["leather-accent"],
                  }}
                >
                  {cooldown > 0
                    ? `Resend code in ${cooldown}s`
                    : "Resend verification code"}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : null}

      {/* Step 2: Username */}
      {step === 2 ? (
        <View className="gap-3.5">
          <View>
            <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
              Unique Diary Handle
            </Text>
            <View className="flex-row items-center bg-white border border-ui-frame rounded-2xl px-3.5">
              <Text className="font-headline-semibold text-base text-leather-accent mr-1">
                @
              </Text>
              <TextInput
                value={username}
                onChangeText={(text) => {
                  const clean = text.replace(/^@/, "");
                  setUsername(clean);
                  const raw = clean.trim();
                  if (!raw) {
                    setUsernameStatus("idle");
                    setUsernameMessage("");
                  } else if (!isValidUsername(raw)) {
                    setUsernameStatus("invalid");
                    setUsernameMessage(
                      raw.length < 3
                        ? "Handle must be at least 3 characters."
                        : "Only letters, numbers, and underscores allowed."
                    );
                  } else {
                    setUsernameStatus("checking");
                    setUsernameMessage("");
                  }
                }}
                placeholder="yourhandle"
                placeholderTextColor="#9A948D"
                autoCapitalize="none"
                autoCorrect={false}
                className="flex-1 py-3.5 font-body text-sm text-ink-text"
              />
              {usernameStatus === "checking" ? (
                <ActivityIndicator size="small" color={colors["leather-accent"]} />
              ) : null}
            </View>
            {usernameMessage ? (
              <Text
                className="font-body-medium text-xs mt-1 ml-1"
                style={{
                  color:
                    usernameStatus === "available"
                      ? colors.primary
                      : usernameStatus === "taken" || usernameStatus === "invalid"
                        ? colors.error
                        : colors.outline,
                }}
              >
                {usernameMessage}
              </Text>
            ) : null}
          </View>

          <Pressable
            onPress={handleProceedUsername}
            disabled={usernameStatus !== "available"}
            className={`w-full py-4 rounded-2xl bg-active-charcoal items-center ${usernameStatus === "available" ? "active:opacity-90" : "opacity-45"
              }`}
          >
            <Text className="font-body-semibold text-sm text-paper-bg">
              Continue →
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Step 3: Secret Cipher Key */}
      {step === 3 ? (
        <View className="gap-3.5">
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => handleGenerateKey("poetic")}
              className="flex-1 py-2.5 rounded-xl bg-white border border-ui-frame items-center active:opacity-80"
            >
              <Text className="font-body-semibold text-xs text-primary">
                Poetic Key
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleGenerateKey("cryptic")}
              className="flex-1 py-2.5 rounded-xl bg-white border border-ui-frame items-center active:opacity-80"
            >
              <Text className="font-body-semibold text-xs text-on-surface-variant">
                Cryptic Key
              </Text>
            </Pressable>
          </View>

          <View>
            <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
              Secret Key
            </Text>
            <View className="flex-row items-center bg-white border border-ui-frame rounded-2xl px-3.5">
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="At least 6 characters"
                placeholderTextColor="#9A948D"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                className="flex-1 py-3.5 font-body text-sm text-ink-text"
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
          </View>

          <View>
            <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
              Confirm Secret Key
            </Text>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter your secret key"
              placeholderTextColor="#9A948D"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              className="w-full px-4 py-3.5 bg-white border border-ui-frame rounded-2xl font-body text-sm text-ink-text"
            />
          </View>

          <Pressable
            onPress={handleProceedKey}
            className="w-full py-4 rounded-2xl bg-active-charcoal items-center active:opacity-90"
          >
            <Text className="font-body-semibold text-sm text-paper-bg">
              Continue →
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Step 4: Date of Birth */}
      {step === 4 ? (
        <View className="gap-3.5">
          <View>
            <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
              Date of Birth (YYYY-MM-DD)
            </Text>
            <TextInput
              value={dob}
              onChangeText={setDob}
              placeholder="2002-05-14"
              placeholderTextColor="#9A948D"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              className="w-full px-4 py-3.5 bg-white border border-ui-frame rounded-2xl font-body text-sm text-ink-text"
            />
          </View>

          <Pressable
            onPress={handleProceedDob}
            className="w-full py-4 rounded-2xl bg-active-charcoal items-center active:opacity-90"
          >
            <Text className="font-body-semibold text-sm text-paper-bg">
              Continue →
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Step 5: Persona */}
      {step === 5 ? (
        <View className="gap-3.5">
          <View>
            <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
              Display Name (optional)
            </Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder={username || "Your name"}
              placeholderTextColor="#9A948D"
              className="w-full px-4 py-3.5 bg-white border border-ui-frame rounded-2xl font-body text-sm text-ink-text"
            />
          </View>

          <View>
            <Text className="font-body-semibold text-xs text-on-surface-variant mb-1.5 ml-1">
              Select Persona
            </Text>
            <View className="flex-row gap-3">
              {(["boy", "girl"] as PersonaOption[]).map((option) => (
                <Pressable
                  key={option}
                  onPress={() => setPersona(option)}
                  className={`flex-1 py-3.5 rounded-2xl border items-center ${persona === option
                    ? "border-leather-accent bg-leather-accent/10"
                    : "border-ui-frame bg-white"
                    }`}
                >
                  <Text
                    className={`font-headline-semibold text-base capitalize ${persona === option ? "text-primary" : "text-on-surface-variant"
                      }`}
                  >
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <Pressable
            onPress={() => setAgreeTerms((prev) => !prev)}
            className="flex-row items-center gap-2.5 py-1 px-1"
          >
            <View
              className={`w-4 h-4 rounded border items-center justify-center ${agreeTerms
                ? "bg-leather-accent border-leather-accent"
                : "bg-white border-ui-frame"
                }`}
            >
              {agreeTerms ? (
                <SymbolView
                  name={{ ios: "checkmark", android: "check", web: "check" }}
                  size={11}
                  tintColor="#FFFFFF"
                />
              ) : null}
            </View>
            <Text className="flex-1 font-body text-xs text-on-surface-variant leading-4">
              I agree to the Terms of Service and Privacy Policy.
            </Text>
          </Pressable>

          <Pressable
            onPress={handleFinalSubmit}
            disabled={isLoading}
            className={`w-full py-4 rounded-2xl bg-active-charcoal items-center justify-center flex-row gap-2 ${isLoading ? "opacity-70" : "active:opacity-90"
              }`}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={colors["paper-bg"]} />
            ) : null}
            <Text className="font-body-semibold text-sm text-paper-bg tracking-wide">
              {isLoading ? "Crafting Diary..." : "Create My Diary"}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* OR Divider + Google (shown on Step 1 matching SignUp.jpg) */}
      {step === 1 ? (
        <>
          <View className="my-5 flex-row items-center gap-3">
            <View className="h-px flex-1 bg-ui-frame" />
            <Text className="font-body-medium text-[11px] uppercase tracking-wider text-outline">
              OR
            </Text>
            <View className="h-px flex-1 bg-ui-frame" />
          </View>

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
        </>
      ) : null}

      {/* Privacy Policy & Terms of Service */}
      <Text className="mt-5 px-2 text-center font-body text-xs text-on-surface-variant leading-5">
        Signing up for a Diamedia account means you agree to the{" "}
        <Text className="font-body-medium text-ink-text underline">
          Privacy Policy
        </Text>{" "}
        and{" "}
        <Text className="font-body-medium text-ink-text underline">
          Terms of Service
        </Text>
        .
      </Text>

      {/* Footer link back to login (matches SignUp.jpg) */}
      <View className="mt-4 flex-row items-center justify-center gap-1">
        <Text className="font-body text-s text-on-surface-variant">
          Have an account?
        </Text>
        <Pressable onPress={() => router.replace("/(auth)/open-diary")}>
          <Text className="font-body-bold text-s text-primary">Log in</Text>
        </Pressable>
      </View>
    </AuthShell>
  );
}
