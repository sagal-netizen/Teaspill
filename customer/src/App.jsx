
import React, { useEffect, useMemo, useState } from "react";
import {
  Camera, Coffee, Heart, Send, Sparkles, Star, X,
  Search, RefreshCw, MessageCircle
} from "lucide-react";
import "./App.css";

// LIVE RENDER BACKEND
const API = "https://teaspill-backend.onrender.com";

const moods = [
  { emoji: "😍", label: "Obsessed" },
  { emoji: "🥰", label: "Love it" },
  { emoji: "🙂", label: "It's okay" },
  { emoji: "😐", label: "Mixed feelings" },
  { emoji: "😤", label: "Disappointed" }
];

const awards = [
  { emoji: "💅", name: "Main Character", desc: "Everybody notices it" },
  { emoji: "💎", name: "Hidden Gem", desc: "Underrated brilliance" },
  { emoji: "🔥", name: "Worth the Hype", desc: "Lives up to expectations" },
  { emoji: "🫶", name: "Comfort Purchase", desc: "I'd buy it again" },
  { emoji: "🤡", name: "Plot Twist", desc: "Not what I expected" },
  { emoji: "👑", name: "Take My Money", desc: "Instant repurchase energy" }
];

function normalizeReviews(data) {
  const list = Array.isArray(data)
    ? data
    : data?.reviews || data?.data || [];

  return list.filter(item => item.product_name || item.review);
}

function getErrorMessage(data, fallback) {
  return data?.detail || data?.message || fallback;
}

// --------------------------------------------------
// PUBLIC COMMUNITY REVIEW WALL
// --------------------------------------------------

function ReviewWall() {
  const [reviews, setReviews] = useState([]);
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("All");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReviews() {
    try {
      const response = await fetch(`${API}/api/reviews`);

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      setReviews(normalizeReviews(data));
      setError("");
    } catch (err) {
      console.error("TeaSpill review feed error:", err);
      setError("We couldn't load reviews right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReviews();
    const timer = setInterval(loadReviews, 15000);
    return () => clearInterval(timer);
  }, []);

  const filtered = useMemo(() => {
    let result = reviews.filter(item => {
      const product = item.product_name || "";
      const review = item.review || "";

      const matchesSearch =
        `${product} ${review}`.toLowerCase().includes(search.toLowerCase());

      const matchesRating =
        ratingFilter === "All" ||
        Number(item.rating) === Number(ratingFilter);

      return matchesSearch && matchesRating;
    });

    result.sort((a, b) => {
      if (sort === "highest") {
        return Number(b.rating || 0) - Number(a.rating || 0);
      }

      if (sort === "lowest") {
        return Number(a.rating || 0) - Number(b.rating || 0);
      }

      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });

    return result;
  }, [reviews, search, ratingFilter, sort]);

  function photoUrl(path) {
    if (!path) return "";
    return path.startsWith("http") ? path : `${API}${path}`;
  }

  return (
    <section className="community-section" id="community">
      <div className="community-heading">
        <p className="eyebrow">THE COMMUNITY HAS SPOKEN</p>
        <h2>The tea is <span>out.</span></h2>
        <p>Don't just take our word for it. See what everyone else is saying.</p>
      </div>

      <div className="community-toolbar">
        <div className="review-search">
          <Search size={17} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search products or reviews..."
          />
        </div>

        <select
          value={ratingFilter}
          onChange={e => setRatingFilter(e.target.value)}
        >
          <option value="All">All ratings</option>
          <option value="5">5 stars</option>
          <option value="4">4 stars</option>
          <option value="3">3 stars</option>
          <option value="2">2 stars</option>
          <option value="1">1 star</option>
        </select>

        <select value={sort} onChange={e => setSort(e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="highest">Highest rated</option>
          <option value="lowest">Lowest rated</option>
        </select>

        <button
          className="refresh-button"
          onClick={loadReviews}
          title="Refresh reviews"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      <div className="community-count">
        <MessageCircle size={15} />
        {filtered.length} community reviews
        <span className="auto-update-dot" />
        Live updates
      </div>

      {loading ? (
        <div className="review-empty">Gathering the tea... ☕</div>
      ) : error ? (
        <div className="review-empty">
          {error}
          <button onClick={loadReviews}>Try again</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="review-empty">
          <span>☕</span>
          <h3>No reviews found yet.</h3>
          <p>Try another search, or be the first to spill the tea!</p>
        </div>
      ) : (
        <div className="public-review-grid">
          {filtered.map((item, index) => {
            const product = item.product_name || "Product review";
            const rating = Math.max(
              0,
              Math.min(5, Number(item.rating || 0))
            );

            const mood = moods.find(m => m.label === item.mood);
            const award = awards.find(a => a.name === item.award);
            const image = photoUrl(item.photo_url || item.photo);

            const date = item.created_at
              ? new Date(item.created_at).toLocaleDateString()
              : "";

            return (
              <article
                className="public-review-card"
                key={item.id || index}
              >
                <div className="public-card-top">
                  <span className="product-tag">{product}</span>
                  <span className="public-date">{date}</span>
                </div>

                <div
                  className="public-stars"
                  aria-label={`${rating} out of 5 stars`}
                >
                  {"★".repeat(rating)}
                  <span>{"★".repeat(5 - rating)}</span>
                </div>

                <p className="public-review-text">{item.review}</p>

                {image && (
                  <img
                    className="public-review-photo"
                    src={image}
                    alt="Customer review upload"
                  />
                )}

                <div className="public-review-tags">
                  {mood && <span>{mood.emoji} {mood.label}</span>}
                  {award && <span>{award.emoji} {award.name}</span>}
                </div>

                <div className="public-review-footer">
                  <span className="customer-avatar">✦</span>
                  <span>
                    {item.customer_name?.trim() || "TeaSpill customer"}
                  </span>
                  <span className="verified-label">COMMUNITY REVIEW</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

// --------------------------------------------------
// CUSTOMER WEBSITE
// --------------------------------------------------

export default function App() {
  const [product, setProduct] = useState("");
  const [rating, setRating] = useState(0);
  const [mood, setMood] = useState("");
  const [award, setAward] = useState("");
  const [review, setReview] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  function choosePhoto(file) {
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError("That photo is too big. Please choose one under 5 MB.");
      return;
    }

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      setError("Please choose a JPG, PNG or WEBP photo.");
      return;
    }

    setError("");
    setPhoto(file);

    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
  }

  async function submitReview(e) {
    e.preventDefault();
    setError("");

    if (
      !product.trim() ||
      !rating ||
      !mood ||
      review.trim().length < 5
    ) {
      setError(
        "Please complete the product, rating, mood and review fields."
      );
      return;
    }

    const data = new FormData();
    data.append("product_name", product.trim());
    data.append("rating", String(rating));
    data.append("mood", mood);
    data.append("award", award);
    data.append("review", review.trim());
    data.append("customer_name", name.trim());
    data.append("customer_email", email.trim());

    if (photo) data.append("photo", photo);

    setLoading(true);

    try {
      const response = await fetch(`${API}/api/reviews/submit`, {
        method: "POST",
        body: data
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, "Review submission failed.")
        );
      }

      if (!result.success) {
        throw new Error("The server did not confirm your review.");
      }

      setSuccess(true);
    } catch (err) {
      console.error("TeaSpill submission error:", err);

      setError(
        err.message ||
        "Could not connect to TeaSpill. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setProduct("");
    setRating(0);
    setMood("");
    setAward("");
    setReview("");
    setName("");
    setEmail("");
    setPhoto(null);

    if (preview) URL.revokeObjectURL(preview);
    setPreview("");

    setSuccess(false);
    setError("");
  }

  if (success) {
    return (
      <main className="success-page">
        <div className="success-card">
          <div className="success-icon">☕</div>
          <p className="eyebrow">THE INTERNET THANKS YOU</p>
          <h1>Your tea has<br /><span>been spilled.</span></h1>
          <p className="success-copy">
            Your review is officially part of this product's story.
            Keep it honest, keep it real.
          </p>
          <button className="submit-button" onClick={resetForm}>
            Spill more tea <Sparkles size={18} />
          </button>
          <a className="success-community-link" href="#community">
            Explore community reviews ↓
          </a>
        </div>
      </main>
    );
  }

  return (
    <div className="site-shell">
      <nav className="navbar">
        <a className="brand" href="#">
          <span className="brand-icon"><Coffee size={21} /></span>
          tea<span>spill</span><i>.</i>
        </a>

        <div className="nav-note">REAL PEOPLE. REAL REVIEWS. NO FILTER.</div>

        <div className="nav-actions">
          <a className="nav-link" href="#community">Explore reviews</a>
          <a className="nav-link" href="#review-form">Spill the tea ↗</a>
        </div>
      </nav>

      <main>
        <section className="hero">
          <div className="hero-decoration decor-one">✳</div>
          <div className="hero-decoration decor-two">✦</div>

          <div className="hero-content">
            <div className="hero-pill">
              <span className="live-dot" /> THE REVIEW CLUB IS OPEN
            </div>

            <h1>
              Don't just review it.<br />
              Give it a <span>reputation.</span>
            </h1>

            <p className="hero-copy">
              The good, the bad, the unexpectedly amazing.
              Tell the world what you really think.
            </p>

            <a href="#review-form" className="hero-button">
              I'm ready to spill <span>↓</span>
            </a>

            <div className="hero-social-proof">
              <span className="avatar-stack">
                <i>☺</i><i>✿</i><i>★</i>
              </span>
              <span>Every opinion adds to the story.</span>
            </div>
          </div>

          <div className="hero-sticker">
            <span>YOUR</span>
            <strong>OPINION</strong>
            <span>HAS A VOICE ✦</span>
          </div>

          <div className="hero-bottom-line">
            HONESTY LOOKS GOOD ON YOU.
          </div>
        </section>

        <section className="intro-strip">
          <span>✳ NO FAKE HYPE</span>
          <span>✳ NO BORING REVIEWS</span>
          <span>✳ JUST THE REAL TEA</span>
        </section>

        <ReviewWall />

        <section className="form-section" id="review-form">
          <div className="form-heading">
            <p className="eyebrow">YOUR MOMENT. YOUR VERDICT.</p>
            <h2>Okay, let's hear it.</h2>
            <p>It takes less than two minutes. Promise.</p>
          </div>

          <form className="review-card" onSubmit={submitReview}>
            <div className="form-topline">
              <span>THE TEASPILL REVIEW FORM</span>
              <span>01 — 06</span>
            </div>

            <div className="field-group">
              <label htmlFor="product">
                01. What are we talking about? <b>*</b>
              </label>
              <input
                id="product"
                value={product}
                onChange={e => setProduct(e.target.value)}
                placeholder="Enter the product name..."
                required
              />
            </div>

            <div className="field-group">
              <label>02. Give it a rating <b>*</b></label>
              <div className="stars">
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    type="button"
                    key={n}
                    className={`star-button ${rating >= n ? "selected" : ""}`}
                    onClick={() => setRating(n)}
                    aria-label={`${n} stars`}
                  >
                    <Star
                      size={34}
                      fill={rating >= n ? "currentColor" : "none"}
                    />
                  </button>
                ))}

                <span className="rating-caption">
                  {rating
                    ? [
                        "",
                        "Not it",
                        "Could be better",
                        "It's alright",
                        "Pretty great",
                        "Absolutely iconic"
                      ][rating]
                    : "Tap to rate"}
                </span>
              </div>
            </div>

            <div className="field-group">
              <label>03. What's the vibe? <b>*</b></label>
              <div className="mood-grid">
                {moods.map(item => (
                  <button
                    type="button"
                    key={item.label}
                    onClick={() => setMood(item.label)}
                    className={`mood-option ${mood === item.label ? "active" : ""}`}
                  >
                    <span>{item.emoji}</span>
                    <small>{item.label}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <label>
                04. Give it a personality award
                <span className="optional">OPTIONAL</span>
              </label>
              <p className="field-hint">
                Every product has a personality. Which one is this?
              </p>

              <div className="award-grid">
                {awards.map(item => (
                  <button
                    type="button"
                    key={item.name}
                    onClick={() =>
                      setAward(award === item.name ? "" : item.name)
                    }
                    className={`award-option ${award === item.name ? "active" : ""}`}
                  >
                    <span className="award-emoji">{item.emoji}</span>
                    <span className="award-text">
                      <strong>{item.name}</strong>
                      <small>{item.desc}</small>
                    </span>
                    <span className="award-check">
                      {award === item.name ? "✓" : "+"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="review">
                05. Spill the actual tea <b>*</b>
              </label>
              <p className="field-hint">
                What should everyone know before buying this?
              </p>
              <textarea
                id="review"
                value={review}
                onChange={e => setReview(e.target.value)}
                placeholder="Be honest. We can take it..."
                rows={5}
                minLength={5}
                required
              />
              <div className="character-count">
                {review.length} characters
              </div>
            </div>

            <div className="field-group">
              <label>
                06. Got receipts? Show us.
                <span className="optional">OPTIONAL</span>
              </label>

              <label className="upload-box" htmlFor="photo-upload">
                {preview ? (
                  <div className="preview-wrap">
                    <img src={preview} alt="Review preview" />
                    <span>Photo added — click to change</span>
                  </div>
                ) : (
                  <>
                    <span className="upload-icon">
                      <Camera size={23} />
                    </span>
                    <strong>Drop a photo or click to upload</strong>
                    <small>JPG, PNG or WEBP · Max 5 MB</small>
                  </>
                )}
              </label>

              <input
                id="photo-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={e => choosePhoto(e.target.files?.[0])}
              />

              {photo && (
                <button
                  type="button"
                  className="remove-photo"
                  onClick={() => {
                    setPhoto(null);
                    if (preview) URL.revokeObjectURL(preview);
                    setPreview("");
                  }}
                >
                  <X size={14} /> Remove photo
                </button>
              )}
            </div>

            <div className="optional-details">
              <div className="optional-heading">
                <Heart size={17} /> A little about you
                <span>OPTIONAL</span>
              </div>

              <div className="details-grid">
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your name (optional)"
                />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Email (optional)"
                />
              </div>

              <p>Your details won't appear in the public review.</p>
            </div>

            {error && <div className="error-message">{error}</div>}

            <button
              className="submit-button"
              type="submit"
              disabled={loading}
            >
              {loading ? "Sending your tea..." : "Submit my review"}
              {!loading && <Send size={17} />}
            </button>

            <p className="privacy-note">
              By submitting, you're sharing your honest experience.
              Let's keep it respectful.
            </p>
          </form>
        </section>

        <section className="closing-banner">
          <span>✳</span>
          <h2>Good tea deserves<br />to be shared.</h2>
          <p>
            Don't let a great find (or a terrible purchase) go unnoticed.
          </p>
          <a href="#review-form">Spill another one ↑</a>
        </section>
      </main>

      <footer className="footer">
        <a className="brand" href="#">
          <span className="brand-icon"><Coffee size={18} /></span>
          tea<span>spill</span><i>.</i>
        </a>
        <span>Don't just review it. Give it a reputation.</span>
        <span>© 2026 TeaSpill</span>
      </footer>
    </div>
  );
}
