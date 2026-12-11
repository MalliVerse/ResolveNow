import Icon from "../components/Icon";

const FEATURES = [
  "Track every complaint from submission to resolution",
  "Clear SLA targets with overdue alerts",
  "Assignments, comments and a full activity history",
];

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth">
      <section className="auth-brand">
        <div className="brand brand-light">
          <span className="brand-mark">
            <Icon name="check" size={18} />
          </span>
          <span>ResolveNow</span>
        </div>

        <div>
          <h1>Resolve issues faster, together.</h1>
          <p>
            One place for employees to raise complaints and for admins to
            resolve them on time.
          </p>
          <ul className="auth-features">
            {FEATURES.map((feature) => (
              <li key={feature}>
                <Icon name="check" size={16} />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <span className="auth-copy">© ResolveNow</span>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}
