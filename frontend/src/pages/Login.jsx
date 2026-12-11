import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import AuthShell from "./AuthShell";
import { basePath, session } from "../utils/format";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const existing = session();
  if (existing.token && existing.role) {
    return <Navigate to={basePath(existing.role)} replace />;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const response = await api.post("/api/auth/login", { email, password });
      const data = response.data;

      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("name", data.name);
      localStorage.setItem("email", data.email);
      localStorage.setItem("id", String(data.id));

      navigate(basePath(data.role));
    } catch (err) {
      setError(errorMessage(err, "Login failed. Check your details."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to manage your complaints.">
      {location.state?.message && (
        <p className="banner banner-success">{location.state.message}</p>
      )}

      <form onSubmit={handleLogin} className="form">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          placeholder="you@company.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && <p className="banner banner-error" role="alert">{error}</p>}

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="auth-alt">
        New employee? <Link to="/register">Create an account</Link>
      </p>
      <p className="auth-alt">
        Administrator? <Link to="/admin-register">Admin registration</Link>
      </p>
    </AuthShell>
  );
}

export default Login;
