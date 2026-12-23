import React, { Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { PublicLayout } from "./components/PublicLayout";
import { AppLayout } from "./components/AppLayout";
import { trackEvent } from "./lib/track";

// Eager public & auth pages (small)
import LandingPage from "./pages/public/LandingPage";
import PricingPage from "./pages/public/PricingPage";
import TermsPage from "./pages/public/TermsPage";
import PrivacyPage from "./pages/public/PrivacyPage";
import LegalPage from "./pages/public/LegalPage";
import LoginPage from "./pages/auth/LoginPage";
import SignupPage from "./pages/auth/SignupPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";

// Lazy-loaded app & heavy routes
const DashboardPage = React.lazy(() => import("./pages/app/DashboardPage"));
const TradesPage = React.lazy(() => import("./pages/app/TradesPage"));
const TradeFormPage = React.lazy(() => import("./pages/app/TradeFormPage"));
const JournalsPage = React.lazy(() => import("./pages/app/JournalsPage"));
const TemplatesPage = React.lazy(() => import("./pages/app/TemplatesPage"));
const ImportPage = React.lazy(() => import("./pages/app/ImportPage"));
const ReportsPage = React.lazy(() => import("./pages/app/ReportsPage"));
const AccountPage = React.lazy(() => import("./pages/app/AccountPage"));
const HelpPage = React.lazy(() => import("./pages/app/HelpPage"));
const AdminPage = React.lazy(() => import("./pages/app/AdminPage"));

function PageTracker() {
  const location = useLocation();
  useEffect(() => {
    trackEvent("pageview", location.pathname);
  }, [location.pathname]);
  return null;
}

function Loader() {
  return (
    <div className="container center-card">
      <p className="muted">Chargement…</p>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <PageTracker />
          <Suspense fallback={<Loader />}>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/tarifs" element={<PricingPage />} />
                <Route path="/cgu" element={<TermsPage />} />
                <Route path="/confidentialite" element={<PrivacyPage />} />
                <Route path="/mentions-legales" element={<LegalPage />} />
                <Route path="/connexion" element={<LoginPage />} />
                <Route path="/inscription" element={<SignupPage />} />
                <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
                <Route path="/reinitialiser" element={<ResetPasswordPage />} />
              </Route>

              <Route element={<AppLayout />}>
                <Route path="/app" element={<DashboardPage />} />
                <Route path="/app/trades" element={<TradesPage />} />
                <Route path="/app/trades/nouveau" element={<TradeFormPage />} />
                <Route path="/app/trades/:id" element={<TradeFormPage />} />
                <Route path="/app/journaux" element={<JournalsPage />} />
                <Route path="/app/modeles" element={<TemplatesPage />} />
                <Route path="/app/import" element={<ImportPage />} />
                <Route path="/app/rapports" element={<ReportsPage />} />
                <Route path="/app/compte" element={<AccountPage />} />
                <Route path="/app/aide" element={<HelpPage />} />
                <Route path="/admin" element={<AdminPage />} />
              </Route>

              <Route path="*" element={<PublicLayout />}>
                <Route path="*" element={<LandingPage />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
