import { Redirect } from "expo-router";
import { useApp } from "@/lib/app-context";

export default function Index() {
  const { isSignedIn } = useApp();

  return <Redirect href={isSignedIn ? "/(tabs)/your-diary" : "/onboarding"} />;
}
