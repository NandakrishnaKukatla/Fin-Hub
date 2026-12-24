import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate } from "react-router-dom";
import Login from "./components/Login/index.jsx";
import Home from "./components/Home/index.jsx";
import SignUp from "./components/SignUp/index.jsx";
import Navbar from "./components/Nav-Bar/index.jsx";
import Expenses from "./components/Expenses/index.jsx";
import Market from "./components/Market/index.jsx";
import { GoogleOAuthProvider } from '@react-oauth/google';
import {
  LOGOUT_EVENT_KEY,
  clearAuthToken,
  getAuthToken,
  verifySession,
} from "./utils/auth.js";

const ProtectedRoute = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState(() => (getAuthToken() ? "checking" : "unauthenticated"));

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const checkAuth = async () => {
      const result = await verifySession(controller.signal);
      if (!active || result.aborted) return;
      setStatus(result.valid ? "authenticated" : "unauthenticated");
    };

    checkAuth();

    const handleStorage = (event) => {
      if (event.key === LOGOUT_EVENT_KEY) {
        clearAuthToken();
        setStatus("unauthenticated");
        navigate("/login", { replace: true });
      }
    };

    const handlePageShow = (event) => {
      if (event.persisted && !getAuthToken()) {
        setStatus("unauthenticated");
        navigate("/login", { replace: true });
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      active = false;
      controller.abort();
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [navigate]);

  if (status === "checking") {
    return null;
  }

  if (status !== "authenticated") {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

const Layout = () => (
  <>
    <Navbar />
    <Outlet />
  </>
);

function App() {
  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || "your_google_client_id"}>
      <BrowserRouter>
        <Routes>
          <Route element={<ProtectedRoute />}>
            {/* Everything inside this Layout route will share the Navbar */}
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/home" element={<Home />} />
              <Route path="/expenses" element={<Expenses />} />
              <Route path="/market" element={<Market />} />
            </Route>
          </Route>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </GoogleOAuthProvider>
  );
}

export default App;