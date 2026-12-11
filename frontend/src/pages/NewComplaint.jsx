import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import useToast from "../hooks/useToast";
import { CATEGORIES } from "../utils/format";

function NewComplaint() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { notify } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const response = await api.post("/api/complaints", { title, description, category });
      notify("Complaint submitted. We will keep you updated.");
      navigate(`/employee/complaints/${response.data.id}`);
    } catch (err) {
      setError(errorMessage(err, "Unable to submit complaint."));
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>New complaint</h1>
          <p className="muted">Describe the issue and our team will pick it up.</p>
        </div>
      </div>

      <div className="two-col">
        <section className="card">
          <form onSubmit={handleSubmit} className="form">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              placeholder="Short summary of the problem"
              value={title}
              maxLength={150}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <span className="counter">{title.length}/150</span>

            <label htmlFor="category">Category</label>
            <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              placeholder="What happened? Include any details that help us fix it."
              value={description}
              maxLength={2000}
              rows={8}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
            <span className="counter">{description.length}/2000</span>

            {error && <p className="banner banner-error" role="alert">{error}</p>}

            <div className="form-actions">
              <Link to="/employee/complaints" className="btn btn-ghost">Cancel</Link>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? "Submitting…" : "Submit complaint"}
              </button>
            </div>
          </form>
        </section>

        <aside className="card tips">
          <h3>What happens next</h3>
          <ol>
            <li>Your complaint is logged and the support team is notified.</li>
            <li>An admin reviews it, sets its priority and assigns an owner.</li>
            <li>You receive a notification for every update and reply.</li>
          </ol>
          <p className="muted small">
            Target resolution times: Critical 4h · High 24h · Medium 72h · Low 120h.
          </p>
        </aside>
      </div>
    </>
  );
}

export default NewComplaint;
