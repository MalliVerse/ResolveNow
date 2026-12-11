import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import AuthShell from "./AuthShell";

function AdminRegister() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      await api.post("/api/auth/admin/register", { name, email, password, secretKey });
      navigate("/", { state: { message: "Admin registration successful! Please sign in." } });
    } catch (err) {
      setError(errorMessage(err, "Admin registration failed. Please check your details."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Administrator registration" subtitle="Create your ResolveNow administrator account.">
      <form onSubmit={handleRegister} className="form">
        <label htmlFor="name">Full name</label>
        <input
          id="name"
          type="text"
          placeholder="Enter your name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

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
          placeholder="Minimum 6 characters"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />

        <label htmlFor="secret">Admin secret key</label>
        <input
          id="secret"
          type="password"
          placeholder="Enter admin secret key"
          autoComplete="off"
          value={secretKey}
          onChange={(e) => setSecretKey(e.target.value)}
          required
        />

        {error && <p className="banner banner-error" role="alert">{error}</p>}

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Registering…" : "Register as admin"}
        </button>
      </form>

      <p className="auth-alt">
        Already registered? <Link to="/">Sign in</Link>
      </p>
    </AuthShell>
  );
}

export default AdminRegister;
