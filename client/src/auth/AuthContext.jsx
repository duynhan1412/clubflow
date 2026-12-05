import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createApiClient } from '../api/client.js';

const TOKEN_KEY = 'clubflow.token';

export const ROLE_HOMES = {
  Executive: '/executive',
  Applicant: '/applicant',
  Interviewer: '/interviewer',
};

const AuthContext = createContext(null);

function readStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function storeToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage can be unavailable (private mode); the in-memory token still works for this tab.
  }
}

export function AuthProvider({ children }) {
  const tokenRef = useRef(readStoredToken());
  const [state, setState] = useState(() => ({
    status: tokenRef.current ? 'checking' : 'signedOut',
    user: null,
    sessionError: null,
  }));
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  // `expired` marks a session the API refused (401), so the sign-in page can say why.
  const clearSession = useCallback((expired = false) => {
    tokenRef.current = null;
    storeToken(null);
    setState({ status: 'signedOut', user: null, sessionError: null, expired });
  }, []);

  const api = useMemo(
    () =>
      createApiClient({
        getToken: () => tokenRef.current,
        onUnauthorized: () => clearSession(true),
      }),
    [clearSession],
  );
  // Sign-in never carries a stale token, so a refused sign-in cannot end another session.
  const publicApi = useMemo(() => createApiClient({}), []);

  useEffect(() => {
    if (!tokenRef.current) return undefined;
    let active = true;
    setState((current) => ({
      ...current,
      status: 'checking',
      sessionError: null,
    }));
    api.get('/api/session').then(
      (response) => {
        if (active)
          setState({
            status: 'signedIn',
            user: response.user,
            sessionError: null,
          });
      },
      (error) => {
        if (!active) return;
        // 401 already cleared the session through onUnauthorized; keep the token for other failures.
        if (error.status !== 401)
          setState({ status: 'checking', user: null, sessionError: error });
      },
    );
    return () => {
      active = false;
    };
  }, [api, restoreAttempt]);

  const retrySession = useCallback(
    () => setRestoreAttempt((value) => value + 1),
    [],
  );

  const signIn = useCallback(
    async (email, password) => {
      const response = await publicApi.post('/api/session', {
        email,
        password,
      });
      tokenRef.current = response.token;
      storeToken(response.token);
      setState({ status: 'signedIn', user: response.user, sessionError: null });
      return response.user;
    },
    [publicApi],
  );

  const signOut = useCallback(async () => {
    try {
      if (tokenRef.current) await api.delete('/api/session');
    } catch {
      // The client discards its session even when the mock is unavailable.
    } finally {
      clearSession(false);
    }
  }, [api, clearSession]);

  const value = useMemo(
    () => ({ ...state, signIn, signOut, retrySession, api }),
    [state, signIn, signOut, retrySession, api],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

export function useApi() {
  return useAuth().api;
}
