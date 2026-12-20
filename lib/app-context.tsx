import { createContext, useContext, useState, type ReactNode } from "react";

interface AppContextValue {
  isLoaded: boolean;
  isSignedIn: boolean;
  setIsSignedIn: (value: boolean) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

/**
 * Placeholder root app provider (mirrors react_native-recurrly/lib/subscriptions-context.tsx).
 * Real auth/session and data state will be wired in Phase 3.
 */
export function AppProvider({ children }: { children: ReactNode }) {
  const [isSignedIn, setIsSignedIn] = useState(false);

  return (
    <AppContext.Provider
      value={{
        isLoaded: true,
        isSignedIn,
        setIsSignedIn,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
