"use client";

import { useState, useTransition } from "react";

const starterBrief = `Build an internal tool for software teams that turns a rough product brief into engineering-ready requirements and Jira issues.

The tool should:
- support web and platform feature requests
- generate goals, scope, risks, technical considerations, and acceptance criteria
- propose Epics, Stories, and Tasks
- allow a PM to review before pushing to Jira

Constraints:
- designed for software delivery teams
- easy to demo on Vercel
- simple connection flow for Atlassian Cloud trial instances`;

const defaultConnection = {
  siteName: "",
  email: "",
  apiToken: "",
  projectKey: "",
};

function SectionCard({ eyebrow, title, children }) {
  return (
    <section className="card">
      <div className="eyebrow">{eyebrow}</div>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function BulletList({ items }) {
  if (!items?.length) {
    return <p className="muted">No content yet.</p>;
  }

  return (
    <ul className="bullet-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function joinLines(items) {
  return (items || []).join("\n");
}

function splitLines(value) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function IssueEditor({ issue, index, selected, onToggle, onChange }) {
  return (
    <article className={`issue-card ${selected ? "selected" : ""}`}>
      <div className="issue-topbar">
        <label className="issue-select">
          <input checked={selected} onChange={onToggle} type="checkbox" />
          <span>{issue.issue_type}</span>
        </label>
        <span className="issue-index">Issue {index + 1}</span>
      </div>

      <label>
        <span>Summary</span>
        <input
          value={issue.summary}
          onChange={(event) => onChange("summary", event.target.value)}
        />
      </label>

      <label>
        <span>Description</span>
        <textarea
          className="issue-textarea"
          value={issue.description}
          onChange={(event) => onChange("description", event.target.value)}
        />
      </label>

      <div className="form-grid compact-grid">
        <label>
          <span>Issue type</span>
          <select
            value={issue.issue_type}
            onChange={(event) => onChange("issue_type", event.target.value)}
          >
            <option value="Epic">Epic</option>
            <option value="Story">Story</option>
            <option value="Task">Task</option>
          </select>
        </label>

        <label>
          <span>Labels</span>
          <input
            value={(issue.labels || []).join(", ")}
            onChange={(event) =>
              onChange(
                "labels",
                event.target.value
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean)
              )
            }
          />
        </label>
      </div>

      <label>
        <span>Acceptance criteria</span>
        <textarea
          className="criteria-textarea"
          value={joinLines(issue.acceptance_criteria)}
          onChange={(event) => onChange("acceptance_criteria", splitLines(event.target.value))}
        />
      </label>
    </article>
  );
}

function EmptyState() {
  return (
    <div className="empty-state">
      <p>Paste a software project brief, then generate a requirement pack and Jira issue plan.</p>
    </div>
  );
}

export default function HomePage() {
  const [brief, setBrief] = useState(starterBrief);
  const [connection, setConnection] = useState(defaultConnection);
  const [generated, setGenerated] = useState(null);
  const [selectedIssues, setSelectedIssues] = useState([]);
  const [error, setError] = useState("");
  const [syncResult, setSyncResult] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState(null);
  const [isGenerating, startGenerating] = useTransition();
  const [isSyncing, startSyncing] = useTransition();
  const [isTestingConnection, startTestingConnection] = useTransition();

  function updateConnection(field, value) {
    setConnection((current) => ({ ...current, [field]: value }));
  }

  function toggleIssue(summary) {
    setSelectedIssues((current) =>
      current.includes(summary)
        ? current.filter((item) => item !== summary)
        : [...current, summary]
    );
  }

  function updateIssue(index, field, value) {
    setGenerated((current) => {
      if (!current) {
        return current;
      }

      const issues = [...current.issues];
      const previousSummary = issues[index].summary;
      issues[index] = {
        ...issues[index],
        [field]: value,
      };

      if (field === "summary") {
        setSelectedIssues((currentSelected) =>
          currentSelected.map((item) => (item === previousSummary ? value : item))
        );
      }

      return {
        ...current,
        issues,
      };
    });
  }

  function selectedPayload() {
    if (!generated) {
      return [];
    }

    return generated.issues.filter((issue) => selectedIssues.includes(issue.summary));
  }

  function handleGenerate(event) {
    event.preventDefault();
    setError("");
    setSyncResult(null);

    startGenerating(async () => {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ brief }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setGenerated(null);
        setSelectedIssues([]);
        setError(payload.error || "Failed to generate requirements.");
        return;
      }

      setGenerated(payload.document);
      setSelectedIssues(payload.document.issues.map((issue) => issue.summary));
    });
  }

  function handleTestConnection() {
    setError("");
    setConnectionStatus(null);

    startTestingConnection(async () => {
      const response = await fetch("/api/jira/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ connection }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "Failed to verify Jira connection.");
        return;
      }

      setConnectionStatus(payload);
    });
  }

  function handleSync() {
    setError("");
    setSyncResult(null);

    startSyncing(async () => {
      const response = await fetch("/api/jira/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          connection,
          document: {
            ...generated,
            issues: selectedPayload(),
          },
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "Failed to sync issues to Jira.");
        return;
      }

      setSyncResult(payload);
    });
  }

  const selectedCount = selectedIssues.length;

  return (
    <main className="page-shell">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />

      <section className="hero">
        <div className="hero-copy">
          <div className="pill">Software Requirements Studio</div>
          <h1>Draft engineering-ready requirements and publish them to Jira.</h1>
          <p>
            Designed for software development projects, optimized for demos, and
            simple to connect to an Atlassian Cloud trial workspace.
          </p>
        </div>
        <div className="hero-stats">
          <div className="stat-card">
            <span>Output</span>
            <strong>Epics, stories, tasks</strong>
          </div>
          <div className="stat-card">
            <span>Review</span>
            <strong>Edit before sync</strong>
          </div>
          <div className="stat-card">
            <span>Deploy</span>
            <strong>Vercel-ready</strong>
          </div>
        </div>
      </section>

      <section className="workspace-grid">
        <SectionCard eyebrow="1. Project brief" title="Describe the software project">
          <form onSubmit={handleGenerate} className="stack">
            <textarea
              className="brief-input"
              value={brief}
              onChange={(event) => setBrief(event.target.value)}
            />
            <div className="actions">
              <button className="primary-button" disabled={isGenerating} type="submit">
                {isGenerating ? "Generating..." : "Generate requirement pack"}
              </button>
            </div>
          </form>
        </SectionCard>

        <SectionCard eyebrow="2. Atlassian setup" title="Connect your Jira trial">
          <div className="stack">
            <p className="muted">
              Enter your Atlassian Cloud site name, account email, API token, and
              project key. The site name is the subdomain before <code>.atlassian.net</code>.
            </p>
            <div className="form-grid">
              <label>
                <span>Site name</span>
                <input
                  placeholder="your-trial-site"
                  value={connection.siteName}
                  onChange={(event) => updateConnection("siteName", event.target.value)}
                />
              </label>
              <label>
                <span>Project key</span>
                <input
                  placeholder="DEMO"
                  value={connection.projectKey}
                  onChange={(event) => updateConnection("projectKey", event.target.value)}
                />
              </label>
              <label>
                <span>Email</span>
                <input
                  placeholder="you@example.com"
                  value={connection.email}
                  onChange={(event) => updateConnection("email", event.target.value)}
                />
              </label>
              <label>
                <span>API token</span>
                <input
                  placeholder="Atlassian API token"
                  type="password"
                  value={connection.apiToken}
                  onChange={(event) => updateConnection("apiToken", event.target.value)}
                />
              </label>
            </div>
            <div className="actions">
              <button
                className="secondary-button"
                disabled={isTestingConnection}
                onClick={handleTestConnection}
                type="button"
              >
                {isTestingConnection ? "Testing..." : "Test Jira connection"}
              </button>
              <p className="muted">
                Use an Atlassian API token from your account settings.
              </p>
            </div>
            {connectionStatus ? (
              <div className="inline-status">
                Connected to {connectionStatus.siteUrl} and found project {connectionStatus.projectKey}.
              </div>
            ) : null}
          </div>
        </SectionCard>
      </section>

      {error ? <div className="banner error-banner">{error}</div> : null}
      {syncResult ? (
        <div className="banner success-banner">
          Created {syncResult.created.length} Jira issue{syncResult.created.length === 1 ? "" : "s"}.
        </div>
      ) : null}

      {!generated ? (
        <EmptyState />
      ) : (
        <section className="results-grid">
          <SectionCard eyebrow="3. Requirement pack" title={generated.title}>
            <div className="stack">
              <p>{generated.summary}</p>
              <div className="two-column">
                <div>
                  <h3>Business goal</h3>
                  <p>{generated.business_goal}</p>
                </div>
                <div>
                  <h3>Users</h3>
                  <BulletList items={generated.users} />
                </div>
              </div>
              <div className="two-column">
                <div>
                  <h3>Scope</h3>
                  <BulletList items={generated.scope} />
                </div>
                <div>
                  <h3>Non-goals</h3>
                  <BulletList items={generated.non_goals} />
                </div>
              </div>
              <div className="two-column">
                <div>
                  <h3>Technical assumptions</h3>
                  <BulletList items={generated.assumptions} />
                </div>
                <div>
                  <h3>Delivery risks</h3>
                  <BulletList items={generated.risks} />
                </div>
              </div>
              <div>
                <h3>Acceptance criteria</h3>
                <BulletList items={generated.acceptance_criteria} />
              </div>
            </div>
          </SectionCard>

          <SectionCard eyebrow="4. Delivery plan" title="Review and edit Jira issues">
            <div className="stack">
              <div className="toolbar">
                <p className="muted">{selectedCount} issue{selectedCount === 1 ? "" : "s"} selected.</p>
                <button
                  className="primary-button"
                  disabled={isSyncing || !selectedCount}
                  onClick={handleSync}
                  type="button"
                >
                  {isSyncing ? "Syncing..." : "Create selected issues in Jira"}
                </button>
              </div>
              <div className="issues-grid">
                {generated.issues.map((issue, index) => (
                  <IssueEditor
                    issue={issue}
                    index={index}
                    key={`${issue.summary}-${index}`}
                    onChange={(field, value) => updateIssue(index, field, value)}
                    onToggle={() => toggleIssue(issue.summary)}
                    selected={selectedIssues.includes(issue.summary)}
                  />
                ))}
              </div>
            </div>
          </SectionCard>
        </section>
      )}
    </main>
  );
}
