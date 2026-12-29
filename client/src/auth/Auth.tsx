import { ClerkProvider, SignIn, SignUp, useAuth } from '@clerk/react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import type { ReactNode } from 'react';
import App from '../App';

function signedInDestination(search: string) {
    const redirect = new URLSearchParams(search).get('redirect_url');
    if (!redirect) return '/';
    try {
        const target = new URL(redirect, window.location.origin);
        if (target.origin !== window.location.origin || /^\/sign-(in|up)(\/|$)/.test(target.pathname)) return '/';
        return `${target.pathname}${target.search}${target.hash}`;
    } catch {
        return '/';
    }
}

function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-background px-4 py-12 text-foreground font-casual">
            <div className="text-center">
                <p className="font-professional text-3xl font-medium text-primary">Meridian</p>
                <p className="mt-2 text-sm text-muted">Your space for knowledge and research.</p>
            </div>
            {children}
        </main>
    );
}

function AuthRoutes() {
    const { isLoaded, isSignedIn, userId, sessionId } = useAuth();
    const location = useLocation();

    if (!isLoaded) {
        return <AuthLayout><p role="status">Loading your account…</p></AuthLayout>;
    }

    // Mount account-specific state only after authentication. A different session
    // gets a fresh App instance, including when switching accounts without reload.
    if (isSignedIn) {
        if (/^\/sign-(in|up)(\/|$)/.test(location.pathname)) {
            return <Navigate to={signedInDestination(location.search)} replace />;
        }
        return <App key={`${userId}:${sessionId}`} />;
    }

    const returnTo = `${location.pathname}${location.search}${location.hash}`;

    return (
        <Routes>
            <Route path="/sign-in/*" element={
                <AuthLayout>
                    <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" fallbackRedirectUrl="/"
                        fallback={<p role="status">Loading sign in…</p>} />
                </AuthLayout>
            } />
            <Route path="/sign-up/*" element={
                <AuthLayout>
                    <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl="/"
                        fallback={<p role="status">Loading sign up…</p>} />
                </AuthLayout>
            } />
            <Route path="*" element={<Navigate to={`/sign-in?redirect_url=${encodeURIComponent(returnTo)}`} replace />} />
        </Routes>
    );
}

export default function Auth() {
    const navigate = useNavigate();
    const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim();

    if (!publishableKey || publishableKey === 'YOUR_CLERK_PUBLISHABLE_KEY') {
        return (
            <AuthLayout>
                <div className="max-w-md rounded-xl border border-border bg-surface p-6 text-center">
                    <h1 className="text-lg font-semibold">Login setup required</h1>
                    <p className="mt-2 text-sm text-muted">
                        Set VITE_CLERK_PUBLISHABLE_KEY in client/.env.local to your Clerk application's publishable key, then restart the development server.
                    </p>
                </div>
            </AuthLayout>
        );
    }

    return (
        <ClerkProvider publishableKey={publishableKey}
            signInUrl="/sign-in" signUpUrl="/sign-up" afterSignOutUrl="/sign-in"
            routerPush={to => navigate(to)} routerReplace={to => navigate(to, { replace: true })}
            appearance={{ variables: { colorPrimary: '#1E3A8A', fontFamily: '"Work Sans Variable", sans-serif', borderRadius: '0.75rem' } }}>
            <AuthRoutes />
        </ClerkProvider>
    );
}
