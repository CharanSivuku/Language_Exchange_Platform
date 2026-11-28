import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { Toaster } from "react-hot-toast";

import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignUpPage from "./pages/SignUpPage.jsx";
import OnboardingPage from "./pages/OnboardingPage.jsx";
import ExplorePage from "./pages/ExplorePage.jsx";
import MessagesPage from "./pages/MessagesPage.jsx";
import NotificationsPage from "./pages/NotificationsPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";

import Layout from "./components/Layout.jsx";
import PageLoader from "./components/PageLoader.jsx";
import useAuthUser from "./hooks/useAuthUser.js";
import useSocket from "./hooks/useSocket.jsx";

// Chat and video pages pull in the large Stream SDKs, so they are loaded only when opened.
const ChatPage = lazy(() => import("./pages/ChatPage.jsx"));
const CallPage = lazy(() => import("./pages/CallPage.jsx"));
const RandomMatchPage = lazy(() => import("./pages/RandomMatchPage.jsx"));

const App = () => {
  const { isLoading, authUser } = useAuthUser();
  const isAuthenticated = Boolean(authUser);
  const isOnboarded = Boolean(authUser?.isOnboarded);

  // Socket stays connected on every page (including calls) so presence and invites keep working.
  useSocket(isOnboarded ? authUser._id : null);

  if (isLoading) return <PageLoader />;

  // Pages for logged-in, onboarded users.
  const protect = (element, { withLayout = true } = {}) => {
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    if (!isOnboarded) return <Navigate to="/onboarding" replace />;
    return withLayout ? <Layout>{element}</Layout> : element;
  };

  // Login / signup are only for logged-out users.
  const publicOnly = (element) =>
    isAuthenticated ? <Navigate to={isOnboarded ? "/" : "/onboarding"} replace /> : element;

  return (
    <>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={publicOnly(<LoginPage />)} />
          <Route path="/signup" element={publicOnly(<SignUpPage />)} />
          <Route
            path="/onboarding"
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : isOnboarded ? (
                <Navigate to="/" replace />
              ) : (
                <OnboardingPage />
              )
            }
          />

          <Route path="/" element={protect(<HomePage />)} />
          <Route path="/explore" element={protect(<ExplorePage />)} />
          <Route path="/messages" element={protect(<MessagesPage />)} />
          <Route path="/notifications" element={protect(<NotificationsPage />)} />
          <Route path="/match" element={protect(<RandomMatchPage />)} />
          <Route path="/profile" element={protect(<ProfilePage />)} />
          <Route path="/chat/:id" element={protect(<ChatPage />)} />
          <Route path="/call/:id" element={protect(<CallPage />, { withLayout: false })} />

          {/* Old links */}
          <Route path="/friends" element={<Navigate to="/messages" replace />} />
          <Route path="/random" element={<Navigate to="/match" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      <Toaster position="top-center" toastOptions={{ className: "!bg-base-200 !text-base-content text-sm" }} />
    </>
  );
};

export default App;
