import React, { useEffect, useState } from "react";
import {
  MessageCircle, Eye, EyeOff, Sparkles, LayoutDashboard,
  MessageSquareText, Brain, Upload, LogOut, Search,
  TrendingUp, ThumbsUp, ThumbsDown, Minus, RefreshCw,
  BarChart3, Send, FileSpreadsheet, LoaderCircle
} from "lucide-react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [page, setPage] = useState("signup");
  const [user, setUser] = useState(() => readStorage("teaspill_user", null));
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const [activeTab, setActiveTab] = useState("dashboard");
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const [reviewText, setReviewText] = useState("");
  const [reviewResult, setReviewResult] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [csvResult, setCsvResult] = useState(null);

  async function fetchDashboard() {
    setLoading(true);
    setApiError("");

    try {
      const response = await fetch(`${API_BASE}/api/dashboard`);
      if (!response.ok) throw new Error("Could not load dashboard data.");
      const data = await response.json();
      setDashboard(data);
    } catch (error) {
      setApiError(
        "Unable to connect to TeaSpill backend. Please make sure your FastAPI server is running at " +
        API_BASE
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) fetchDashboard();
  }, [user]);

  const accounts = readStorage("teaspill_accounts", []);

  function handleSignup(e) {
    e.preventDefault();
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      return;
    }

    if (accounts.some((account) => account.email === cleanEmail)) {
      setMessage("An account with this email already exists. Please log in.");
      return;
    }

    const newUser = { name: name.trim(), email: cleanEmail, password };

    localStorage.setItem(
      "teaspill_accounts",
      JSON.stringify([...accounts, newUser])
    );
    localStorage.setItem("teaspill_user", JSON.stringify(newUser));
    setUser(newUser);
  }

  function handleLogin(e) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    const account = accounts.find(
      (item) => item.email === cleanEmail && item.password === password
    );

    if (!account) {
      setMessage("Incorrect email or password. Please try again.");
      return;
    }

    localStorage.setItem("teaspill_user", JSON.stringify(account));
    setUser(account);
    setMessage("");
  }

  function logout() {
    localStorage.removeItem("teaspill_user");
    setUser(null);
    setDashboard(null);
    setActiveTab("dashboard");
    setEmail("");
    setPassword("");
    setPage("login");
  }

  async function analyzeReview(e) {
    e.preventDefault();
    setReviewResult(null);
    setApiError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ review: reviewText })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Analysis failed.");
      setReviewResult(data);
    } catch (error) {
      setApiError(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function decodeTea(e) {
    e.preventDefault();
    setAiResult(null);
    setApiError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/ai/tea-decoder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ review: reviewText })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "AI analysis failed.");
      setAiResult(data);
    } catch (error) {
      setApiError(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function uploadCSV(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvResult(null);
    setApiError("");
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_BASE}/api/analyze-csv`, {
        method: "POST",
        body: formData
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "CSV upload failed.");
      setCsvResult(data);
    } catch (error) {
      setApiError(error.message);
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  }

  if (!user) {
    return (
      <div className="auth-page">
        <section className="auth-left">
          <div className="brand">
            <div className="logo-icon"><MessageCircle size={25} /></div>
            <span>TeaSpill<span className="brand-dot">.</span></span>
          </div>

          <div className="hero-content">
            <span className="eyebrow">THE INTELLIGENCE BEHIND EVERY REVIEW</span>
            <h1>Every review<br />has a story.<br /><span>Let's spill it.</span></h1>
            <p>
              Turn customer opinions into meaningful insights.
              Discover sentiment, uncover patterns and understand
              what people really think.
            </p>
            <div className="hero-tag">
              <Sparkles size={17} />
              Sip insights. Spot trends. Make smarter decisions.
            </div>
          </div>

          <div className="left-footer">
            Customer intelligence, with a little personality.
          </div>
        </section>

        <section className="auth-right">
          <div className="auth-box">
            <div className="mobile-brand">TeaSpill<span>.</span></div>

            <div className="form-heading">
              <span className="form-kicker">
                {page === "signup" ? "GET STARTED" : "WELCOME BACK"}
              </span>
              <h2>{page === "signup" ? "Create your account" : "Welcome back!"}</h2>
              <p>
                {page === "signup"
                  ? "Your customer insights journey starts here."
                  : "Log in to continue to TeaSpill."}
              </p>
            </div>

            <form onSubmit={page === "signup" ? handleSignup : handleLogin}>
              {page === "signup" && (
                <label>
                  Full name
                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </label>
              )}

              <label>
                Email address
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>

              <label>
                Password
                <div className="password-wrap">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </label>

              {message && <p className="error-message">{message}</p>}

              <button className="primary-btn" type="submit">
                {page === "signup" ? "Create account" : "Log in"}
              </button>
            </form>

            <div className="switch-auth">
              {page === "signup"
                ? "Already have an account?"
                : "Don't have an account?"}
              <button
                type="button"
                onClick={() => {
                  setPage(page === "signup" ? "login" : "signup");
                  setMessage("");
                }}
              >
                {page === "signup" ? "Log in" : "Sign up"}
              </button>
            </div>

            <p className="terms">
              By continuing, you agree to use TeaSpill responsibly.
            </p>
          </div>
        </section>
      </div>
    );
  }

  const stats = dashboard || {};
  const counts = stats.sentiment_counts || {};
  const reviews = stats.reviews || [];
  const topics = Object.entries(stats.topic_counts || {});
  const positive = counts.Positive || 0;
  const negative = counts.Negative || 0;
  const neutral = counts.Neutral || 0;
  const total = stats.total_reviews || 0;

  function sentimentClass(value) {
    return String(value || "neutral").toLowerCase();
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand sidebar-brand">
          <div className="logo-icon"><MessageCircle size={24} /></div>
          <span>TeaSpill<span className="brand-dot">.</span></span>
        </div>

        <p className="nav-label">WORKSPACE</p>

        <button
          className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`}
          onClick={() => setActiveTab("dashboard")}
        >
          <LayoutDashboard size={19} /> Dashboard
        </button>

        <button
          className={`nav-item ${activeTab === "reviews" ? "active" : ""}`}
          onClick={() => setActiveTab("reviews")}
        >
          <MessageSquareText size={19} /> Customer reviews
        </button>

        <button
          className={`nav-item ${activeTab === "analyzer" ? "active" : ""}`}
          onClick={() => setActiveTab("analyzer")}
        >
          <Search size={19} /> Review analyzer
        </button>

        <button
          className={`nav-item ${activeTab === "decoder" ? "active" : ""}`}
          onClick={() => setActiveTab("decoder")}
        >
          <Brain size={19} /> AI Tea Decoder
          <span className="nav-new">AI</span>
        </button>

        <div className="sidebar-bottom">
          <div className="user-mini">
            <div className="avatar">{user.name?.charAt(0)?.toUpperCase() || "T"}</div>
            <div className="user-info">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={logout}>
            <LogOut size={18} /> Log out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="topbar-kicker">CUSTOMER INTELLIGENCE PLATFORM</span>
            <h2>
              {activeTab === "dashboard" && "Overview"}
              {activeTab === "reviews" && "Customer Reviews"}
              {activeTab === "analyzer" && "Review Analyzer"}
              {activeTab === "decoder" && "The Tea Decoder"}
            </h2>
          </div>
          <button className="refresh-btn" onClick={fetchDashboard}>
            <RefreshCw size={16} /> Refresh data
          </button>
        </header>

        {apiError && (
          <div className="api-error">
            <strong>Connection notice</strong>
            <p>{apiError}</p>
            <button onClick={fetchDashboard}>Try again</button>
          </div>
        )}

        {loading && (
          <div className="loading-line">
            <LoaderCircle className="spin" size={18} /> Processing...
          </div>
        )}

        {activeTab === "dashboard" && (
          <>
            <section className="welcome-banner">
              <div>
                <span>YOUR BRAND, DECODED</span>
                <h1>Here's what customers are saying, {user.name?.split(" ")[0]}.</h1>
                <p>Turn customer feedback into your next smart business move.</p>
              </div>
              <div className="banner-icon"><Sparkles size={48} /></div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon purple"><MessageSquareText /></div>
                <span>Total reviews</span>
                <strong>{loading && !dashboard ? "—" : total}</strong>
                <small>Reviews analysed</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon green"><ThumbsUp /></div>
                <span>Positive reviews</span>
                <strong>{positive}</strong>
                <small>{stats.positive_percentage ?? 0}% of total reviews</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon red"><ThumbsDown /></div>
                <span>Negative reviews</span>
                <strong>{negative}</strong>
                <small>Areas needing attention</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon blue"><TrendingUp /></div>
                <span>Sentiment score</span>
                <strong>{stats.sentiment_score ?? 0}</strong>
                <small>Average sentiment index</small>
              </div>
            </section>

            <section className="dashboard-grid">
              <div className="panel sentiment-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Sentiment breakdown</h3>
                    <p>How customers feel about the brand</p>
                  </div>
                  <BarChart3 size={21} />
                </div>

                {[
                  { label: "Positive", value: positive, color: "#32a879" },
                  { label: "Neutral", value: neutral, color: "#e4a63e" },
                  { label: "Negative", value: negative, color: "#df6680" }
                ].map((item) => (
                  <div className="bar-row" key={item.label}>
                    <div className="bar-label">
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${total ? (item.value / total) * 100 : 0}%`,
                          background: item.color
                        }}
                      />
                    </div>
                  </div>
                ))}

                <div className="sentiment-legend">
                  <span><i className="dot green-dot" /> Positive</span>
                  <span><i className="dot yellow-dot" /> Neutral</span>
                  <span><i className="dot red-dot" /> Negative</span>
                </div>
              </div>

              <div className="panel topics-panel">
                <div className="panel-heading">
                  <div>
                    <h3>What people talk about</h3>
                    <p>Review topics and discussion areas</p>
                  </div>
                  <MessageCircle size={21} />
                </div>

                {topics.length ? topics.map(([topic, value]) => (
                  <div className="topic-row" key={topic}>
                    <span>{topic}</span>
                    <strong>{value}</strong>
                  </div>
                )) : <p className="empty-state">No topic data available yet.</p>}
              </div>
            </section>

            <section className="panel recent-panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent customer reviews</h3>
                  <p>A snapshot of customer feedback</p>
                </div>
                <button className="text-btn" onClick={() => setActiveTab("reviews")}>
                  View all
                </button>
              </div>
              <ReviewList reviews={reviews.slice(0, 5)} />
            </section>
          </>
        )}

        {activeTab === "reviews" && (
          <section className="panel page-panel">
            <div className="panel-heading">
              <div>
                <h3>Customer feedback library</h3>
                <p>Explore the reviews and their sentiment classifications.</p>
              </div>
              <FileSpreadsheet size={24} />
            </div>
            <ReviewList reviews={reviews} />
            <div className="csv-upload">
              <Upload size={22} />
              <div>
                <strong>Analyse your own review data</strong>
                <p>Upload a CSV file containing a column named review.</p>
              </div>
              <label className="upload-btn">
                Upload CSV
                <input type="file" accept=".csv" onChange={uploadCSV} hidden />
              </label>
            </div>

            {csvResult && (
              <div className="result-card">
                <h3>CSV analysis complete!</h3>
                <p>{csvResult.total_reviews} reviews analysed.</p>
                <p>Positive: {csvResult.sentiment_counts?.Positive || 0} ·
                  Neutral: {csvResult.sentiment_counts?.Neutral || 0} ·
                  Negative: {csvResult.sentiment_counts?.Negative || 0}</p>
              </div>
            )}
          </section>
        )}

        {activeTab === "analyzer" && (
          <section className="panel tool-panel">
            <div className="tool-intro">
              <div className="tool-icon"><Search size={27} /></div>
              <span className="form-kicker">INSTANT SENTIMENT CHECK</span>
              <h3>What is the sentiment behind this review?</h3>
              <p>Paste a customer review and TeaSpill will classify its sentiment.</p>
            </div>

            <form onSubmit={analyzeReview}>
              <textarea
                className="review-input"
                placeholder="Paste a customer review here..."
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                required
              />
              <button className="primary-btn tool-submit" disabled={loading}>
                <Search size={17} /> Analyse review
              </button>
            </form>

            {reviewResult && (
              <div className="result-card">
                <span className="form-kicker">ANALYSIS RESULT</span>
                <h3 className={sentimentClass(reviewResult.sentiment)}>
                  {reviewResult.sentiment}
                </h3>
                <p>{reviewResult.review}</p>
                <strong>Sentiment score: {reviewResult.score}</strong>
              </div>
            )}
          </section>
        )}

        {activeTab === "decoder" && (
          <section className="panel tool-panel decoder-panel">
            <div className="tool-intro">
              <div className="tool-icon"><Sparkles size={27} /></div>
              <span className="form-kicker">POWERED BY OPENROUTER AI</span>
              <h3>Let's decode the actual tea.</h3>
              <p>Go beyond sentiment. Discover customer emotions, hidden issues and actionable business recommendations.</p>
            </div>

            <form onSubmit={decodeTea}>
              <textarea
                className="review-input"
                placeholder="Paste a customer review for a deeper AI analysis..."
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                required
              />
              <button className="primary-btn tool-submit" disabled={loading}>
                <Sparkles size={17} /> Decode this review
              </button>
            </form>

            {aiResult && (
              <div className="result-card ai-result">
                <span className="form-kicker">YOUR TEASPILL AI REPORT</span>
                <h3>Here's the actual tea ☕</h3>
                <div className="ai-analysis">
                  <FormattedAIReport text={aiResult.analysis} />
                </div>
                <small>Model: {aiResult.model_used}</small>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
function ReviewList({ reviews }) {
  if (!reviews.length) {
    return <p className="empty-state">No reviews available.</p>;
  }

  return (
    <div className="review-list">
      {reviews.map((review, index) => (
        <div className="review-row" key={`${review.review}-${index}`}>
          <div className="review-symbol">
            {review.sentiment === "Positive" ? <ThumbsUp size={18} /> :
              review.sentiment === "Negative" ? <ThumbsDown size={18} /> :
              <Minus size={18} />}
          </div>
          <div className="review-details">
            <p>{review.review}</p>
            <span>{review.source || "Unknown source"} · {review.topic || "Unspecified topic"}</span>
          </div>
          <span className={`sentiment-pill ${String(review.sentiment || "neutral").toLowerCase()}`}>
            {review.sentiment}
          </span>
        </div>
      ))}
    </div>
  );
}

function FormattedAIReport({ text }) {
  if (!text) return null;

  const formatInline = (value) => {
    const parts = value.split(/(\*\*.*?\*\*|__.*?__|\*[^*]+\*)/g);

    return parts.map((part, index) => {
      if (
        (part.startsWith("**") && part.endsWith("**")) ||
        (part.startsWith("__") && part.endsWith("__"))
      ) {
        return <strong key={index}>{part.slice(2, -2)}</strong>;
      }

      if (part.startsWith("*") && part.endsWith("*")) {
        return <em key={index}>{part.slice(1, -1)}</em>;
      }

      return part;
    });
  };

  return (
    <div className="formatted-report">
      {String(text).split("\n").map((line, index) => {
        const trimmed = line.trim();

        if (!trimmed || /^[-*_]{3,}$/.test(trimmed)) return null;

        if (trimmed.startsWith("#")) {
          return (
            <h4 key={index}>
              {formatInline(trimmed.replace(/^#{1,6}\s*/, ""))}
            </h4>
          );
        }

        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div className="report-bullet" key={index}>
              <span>•</span>
              <div>{formatInline(trimmed.replace(/^[-*•]\s+/, ""))}</div>
            </div>
          );
        }

        if (/^\d+[.)]\s+/.test(trimmed)) {
          return (
            <div className="report-number" key={index}>
              {formatInline(trimmed)}
            </div>
          );
        }

        return <p key={index}>{formatInline(trimmed)}</p>;
      })}
    </div>
  );
}