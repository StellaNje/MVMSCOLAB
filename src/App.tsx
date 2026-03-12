import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import { AnimatePresence } from "framer-motion";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import PageTransition from "./components/PageTransition";
import MvmsLayout from "@/components/MvmsLayout";
import AuthLayout from "@/components/AuthLayout";
import Dashboard from "./pages/Dashboard";
import PreRegistration from "./pages/PreRegistration";
import GateControl from "./pages/GateControl";
import VisitorManagement from "./pages/VisitorManagement";
import VisitorDetail from "./pages/VisitorDetail";
import Notifications from "./pages/Notifications";
import Reports from "./pages/Reports";
import UserManagement from "./pages/UserManagement";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import RegisterPage from "./pages/RegisterPage";
import SetupPasswordPage from "./pages/SetupPasswordPage";
import Blacklist from "./pages/Blacklist";
import Contractors from "./pages/Contractors";
import ContractorDetail from "./pages/ContractorDetail";
import QrRegister from "./pages/QrRegister";
import QrManagement from "./pages/QrManagement";
import Configuration from "./pages/Configuration";

function AnimatedRoute({ component: Component }: { component: React.ComponentType }) {
  return (
    <PageTransition>
      <Component />
    </PageTransition>
  );
}

function Router() {
  const [location] = useLocation();

  const isAuthRoute = location === "/login" || location === "/register" || location.startsWith("/setup");

  const content = (
    <AnimatePresence mode="wait">
      <Switch key={location}>
        <Route path="/">{() => <AnimatedRoute component={Dashboard} />}</Route>
        <Route path="/login">{() => <AnimatedRoute component={Login} />}</Route>
        <Route path="/register">{() => <AnimatedRoute component={RegisterPage} />}</Route>
        <Route path="/setup">{() => <AnimatedRoute component={SetupPasswordPage} />}</Route>
        <Route path="/pre-registration">{() => <AnimatedRoute component={PreRegistration} />}</Route>
        <Route path="/gate-control">{() => <AnimatedRoute component={GateControl} />}</Route>
        <Route path="/visitors">{() => <AnimatedRoute component={VisitorManagement} />}</Route>
        <Route path="/visitors/:id">{() => <AnimatedRoute component={VisitorDetail} />}</Route>
        <Route path="/notifications">{() => <AnimatedRoute component={Notifications} />}</Route>
        <Route path="/reports">{() => <AnimatedRoute component={Reports} />}</Route>
        <Route path="/users">{() => <AnimatedRoute component={UserManagement} />}</Route>
        <Route path="/blacklist">{() => <AnimatedRoute component={Blacklist} />}</Route>
        <Route path="/config">{() => <AnimatedRoute component={Configuration} />}</Route>
        <Route path="/contractors">{() => <AnimatedRoute component={Contractors} />}</Route>
        <Route path="/contractors/:id">{() => <AnimatedRoute component={ContractorDetail} />}</Route>
        <Route path="/qr-register">{() => <AnimatedRoute component={QrRegister} />}</Route>
        <Route path="/qr-management">{() => <AnimatedRoute component={QrManagement} />}</Route>
        <Route path="/profile">{() => <AnimatedRoute component={Profile} />}</Route>
        <Route path="/404">{() => <AnimatedRoute component={NotFound} />}</Route>
        <Route>{() => <AnimatedRoute component={NotFound} />}</Route>
      </Switch>
    </AnimatePresence>
  );

  return isAuthRoute ? <AuthLayout>{content}</AuthLayout> : <MvmsLayout>{content}</MvmsLayout>;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
