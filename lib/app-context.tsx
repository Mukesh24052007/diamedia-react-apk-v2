import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  authClient,
  getStoredUser,
  saveStoredUser,
  type AuthUser,
} from "./auth-client";

interface AppContextValue {
  isLoaded: boolean;
  isSignedIn: boolean;
  currentUser: AuthUser | null;
  setCurrentUser: (user: AuthUser | null) => void;
  refreshSession: () => Promise<AuthUser | null>;
  signOutUser: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

/**
 * Root app & session provider.
 * Loads cached user from SecureStore and verifies session against Better Auth.
 */
export function AppProvider({ children }: { children: ReactNode }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentUser, setCurrentUserState] = useState<AuthUser | null>(null);

  const refreshSession = useCallback(async (): Promise<AuthUser | null> => {
    const session = await authClient.getSession();
    if (session.ok) {
      const nextUser = session.data?.user ?? null;
      setCurrentUserState(nextUser);
      await saveStoredUser(nextUser);
      return nextUser;
    }
    return null;
  }, []);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      const cached = await getStoredUser();
      if (active && cached) {
        setCurrentUserState(cached);
      }

      const session = await authClient.getSession();
      if (active && session.ok) {
        const nextUser = session.data?.user ?? null;
        setCurrentUserState(nextUser);
        await saveStoredUser(nextUser);
      }

      if (active) {
        setIsLoaded(true);
      }
    }

    hydrateSession().catch(() => {
      if (active) setIsLoaded(true);
    });

    return () => {
      active = false;
    };
  }, []);

  const setCurrentUser = useCallback((user: AuthUser | null) => {
    setCurrentUserState(user);
    void saveStoredUser(user);
  }, []);

  const signOutUser = useCallback(async () => {
    await authClient.signOut();
    setCurrentUserState(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        isLoaded,
        isSignedIn: Boolean(currentUser),
        currentUser,
        setCurrentUser,
        refreshSession,
        signOutUser,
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
