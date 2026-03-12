/**
 * Real useAuth hook — connected to the MVMS backend via tRPC.
 * Manages JWT tokens, session state, and role-based access.
 */
import { useEffect, useState, useCallback, createContext, useContext } from "react";
import { trpc } from "@/lib/trpc";

interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: "admin" | "officer" | "gate_personnel";
    rank?: string;
    serviceNumber?: string;
    unit?: string;
    phone?: string;
}

interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

// ─── Token Storage (localStorage for air-gapped env) ────────────────────────
function getStoredTokens(): AuthTokens | null {
    try {
        const access = localStorage.getItem("mvms_access_token");
        const refresh = localStorage.getItem("mvms_refresh_token");
        if (access && refresh) return { accessToken: access, refreshToken: refresh };
        return null;
    } catch {
        return null;
    }
}

function storeTokens(tokens: AuthTokens) {
    localStorage.setItem("mvms_access_token", tokens.accessToken);
    localStorage.setItem("mvms_refresh_token", tokens.refreshToken);
}

function clearStoredTokens() {
    localStorage.removeItem("mvms_access_token");
    localStorage.removeItem("mvms_refresh_token");
}

// ─── Global accessor for tRPC link header ───────────────────────────────────
export function getAccessToken(): string | null {
    return localStorage.getItem("mvms_access_token");
}

// ─── Hook ───────────────────────────────────────────────────────────────────
export function useAuth() {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    // tRPC queries/mutations
    const meQuery = trpc.auth.me.useQuery(undefined, {
        enabled: !!getStoredTokens(),
        retry: false,
        refetchOnWindowFocus: false,
    });

    const loginMutation = trpc.auth.login.useMutation();
    const logoutMutation = trpc.auth.logout.useMutation();
    const refreshMutation = trpc.auth.refresh.useMutation();

    // Sync user state from meQuery
    useEffect(() => {
        if (meQuery.isSuccess && meQuery.data) {
            const u = meQuery.data as any;
            setUser({
                id: u.id,
                name: u.name,
                email: u.email ?? "",
                role: u.role,
                rank: u.rank ?? undefined,
                serviceNumber: u.serviceNumber ?? undefined,
                unit: u.unit ?? undefined,
                phone: u.phone ?? undefined,
            });
            setIsAuthenticated(true);
            setLoading(false);
        } else if (meQuery.isError || (!getStoredTokens() && !meQuery.isFetching)) {
            setUser(null);
            setIsAuthenticated(false);
            setLoading(false);
        }
    }, [meQuery.isSuccess, meQuery.isError, meQuery.data, meQuery.isFetching]);

    // Login
    const login = useCallback(async (serviceNumber: string, password: string) => {
        const result = await loginMutation.mutateAsync({ serviceNumber, password });
        storeTokens({
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
        });
        // Refetch user profile
        await meQuery.refetch();
        return result;
    }, [loginMutation, meQuery]);

    // Logout
    const logout = useCallback(async () => {
        try {
            await logoutMutation.mutateAsync();
        } catch {
            // Even if network fails, clear local state
        }
        clearStoredTokens();
        setUser(null);
        setIsAuthenticated(false);
        window.location.href = "/login";
    }, [logoutMutation]);

    // Refresh token
    const refresh = useCallback(async () => {
        const tokens = getStoredTokens();
        if (!tokens) return;
        try {
            const result = await refreshMutation.mutateAsync({
                refreshToken: tokens.refreshToken,
            });
            storeTokens({
                accessToken: result.accessToken,
                refreshToken: result.refreshToken,
            });
        } catch {
            clearStoredTokens();
            setUser(null);
            setIsAuthenticated(false);
        }
    }, [refreshMutation]);

    return {
        user,
        loading,
        isLoading: loading,
        isAuthenticated,
        login,
        logout,
        refresh,
        loginError: loginMutation.error?.message,
        loginLoading: loginMutation.isPending,
    };
}
