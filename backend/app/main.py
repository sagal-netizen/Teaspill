
import os
import io
import uuid
import sqlite3
from pathlib import Path

import pandas as pd
import requests

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")

DATABASE_PATH = BASE_DIR / "teaspill.db"
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(
    title="TeaSpill AI API",
    description="Customer feedback and product intelligence platform",
    version="2.1.0"
)

# Allow both deployed websites and local development.
frontend_origins = {
    "http://localhost:5173",
    "http://localhost:5174",
    "https://teaspill-customer.onrender.com",
    "https://teaspill-admin.onrender.com",
}

extra_origins = os.getenv("FRONTEND_ORIGIN", "")
for origin in extra_origins.split(","):
    if origin.strip():
        frontend_origins.add(origin.strip().rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(frontend_origins),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount(
    "/uploads",
    StaticFiles(directory=str(UPLOAD_DIR)),
    name="uploads"
)

analyzer = SentimentIntensityAnalyzer()


# --------------------------------------------------
# DATABASE
# --------------------------------------------------

def get_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS reviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_name TEXT NOT NULL,
                rating INTEGER NOT NULL,
                mood TEXT NOT NULL,
                award TEXT,
                review TEXT NOT NULL,
                customer_name TEXT,
                customer_email TEXT,
                photo_url TEXT,
                source TEXT DEFAULT 'Customer Website',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)


initialize_database()


# --------------------------------------------------
# SAMPLE REVIEWS FOR ADMIN ANALYTICS
# --------------------------------------------------

SAMPLE_REVIEWS = [
    {"review": "The delivery was super fast and the quality is amazing!", "source": "Instagram", "topic": "Product"},
    {"review": "Customer support never replied. Extremely disappointing.", "source": "Website", "topic": "Support"},
    {"review": "Love the packaging! It felt so premium.", "source": "Instagram", "topic": "Packaging"},
    {"review": "The price is too high for what you actually get.", "source": "Website", "topic": "Pricing"},
    {"review": "Honestly obsessed. Already ordered a second time.", "source": "Instagram", "topic": "Product"},
    {"review": "The product arrived damaged and nobody helped me.", "source": "Website", "topic": "Delivery"},
    {"review": "Good quality but the delivery took forever.", "source": "Google", "topic": "Delivery"},
    {"review": "The new collection is literally everything!", "source": "Instagram", "topic": "Product"},
    {"review": "Not worth the hype. The photos looked much better.", "source": "Google", "topic": "Product"},
    {"review": "Amazing experience from ordering to delivery.", "source": "Website", "topic": "Service"},
    {"review": "The return policy is confusing and frustrating.", "source": "Website", "topic": "Policy"},
    {"review": "I recommend this brand to everyone. So good!", "source": "Instagram", "topic": "Product"},
    {"review": "Their customer service is rude and unhelpful.", "source": "Google", "topic": "Support"},
    {"review": "Affordable, stylish and genuinely good quality.", "source": "Instagram", "topic": "Pricing"},
    {"review": "My order was delayed again. This is ridiculous.", "source": "Website", "topic": "Delivery"},
    {"review": "The packaging was beautiful and the quality exceeded expectations.", "source": "Google", "topic": "Packaging"},
    {"review": "Average product, nothing particularly special.", "source": "Website", "topic": "Product"},
    {"review": "Quick response from support. They solved my issue.", "source": "Google", "topic": "Support"},
    {"review": "The website is confusing and checkout keeps failing.", "source": "Website", "topic": "Website"},
    {"review": "Absolutely love this brand. Worth every penny!", "source": "Instagram", "topic": "Product"},
]


# --------------------------------------------------
# SENTIMENT ANALYSIS
# --------------------------------------------------

class ReviewInput(BaseModel):
    review: str


def classify_review(review):
    score = analyzer.polarity_scores(review)["compound"]

    if score >= 0.05:
        sentiment = "Positive"
    elif score <= -0.05:
        sentiment = "Negative"
    else:
        sentiment = "Neutral"

    return {
        "score": round(score, 3),
        "sentiment": sentiment
    }


def analyse_reviews(rows):
    results = []

    for row in rows:
        review = str(row.get("review", "")).strip()

        if not review:
            continue

        results.append({
            **row,
            "review": review,
            "source": str(row.get("source", "Unknown")),
            "topic": str(row.get("topic", "Unspecified")),
            **classify_review(review)
        })

    return results


def get_submitted_reviews():
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT * FROM reviews ORDER BY id DESC"
        ).fetchall()

    return [dict(row) for row in rows]


def get_all_reviews():
    submitted = get_submitted_reviews()

    for item in submitted:
        item["topic"] = item["product_name"]

    return analyse_reviews(SAMPLE_REVIEWS + submitted)


def public_review_data(row):
    photo_url = row.get("photo_url")

    if photo_url and photo_url.startswith("/"):
        photo_url = (
            "https://teaspill-backend.onrender.com" + photo_url
        )

    return {
        "id": row["id"],
        "product_name": row["product_name"],
        "rating": row["rating"],
        "mood": row["mood"],
        "award": row["award"] or "",
        "review": row["review"],
        "customer_name": row["customer_name"] or "",
        "photo_url": photo_url,
        "created_at": str(row["created_at"]),
    }


# --------------------------------------------------
# DASHBOARD ANALYTICS
# --------------------------------------------------

def build_dashboard(reviews):
    counts = {
        "Positive": 0,
        "Neutral": 0,
        "Negative": 0
    }

    topics = {}

    for item in reviews:
        counts[item["sentiment"]] += 1
        topic = item.get("topic", "Unspecified")
        topics[topic] = topics.get(topic, 0) + 1

    total = len(reviews)

    average = (
        sum(item["score"] for item in reviews) / total
        if total else 0
    )

    return {
        "total_reviews": total,
        "sentiment_score": round(average * 100, 1),
        "positive_percentage": round(
            counts["Positive"] / total * 100, 1
        ) if total else 0,
        "sentiment_counts": counts,
        "topic_counts": topics,
        "reviews": reviews
    }


# --------------------------------------------------
# BASIC ROUTES
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to TeaSpill AI!",
        "status": "running",
        "documentation": "/docs"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "TeaSpill AI API"
    }


# Public website receives actual customer submissions only.
@app.get("/api/reviews")
def get_reviews():
    rows = get_submitted_reviews()

    return {
        "reviews": [public_review_data(row) for row in rows]
    }


# Admin dashboard receives sample analytics and customer submissions.
@app.get("/api/dashboard")
def get_dashboard():
    return build_dashboard(get_all_reviews())


# --------------------------------------------------
# CUSTOMER REVIEW SUBMISSION
# --------------------------------------------------

@app.post("/api/reviews/submit")
async def submit_customer_review(
    product_name: str = Form(...),
    rating: int = Form(...),
    mood: str = Form(...),
    award: str = Form(""),
    review: str = Form(...),
    customer_name: str = Form(""),
    customer_email: str = Form(""),
    photo: UploadFile = File(None)
):
    product_name = product_name.strip()
    review = review.strip()
    mood = mood.strip()

    if not product_name:
        raise HTTPException(400, "Product name is required.")

    if not 1 <= rating <= 5:
        raise HTTPException(400, "Rating must be between 1 and 5.")

    if not mood:
        raise HTTPException(400, "Please select your mood.")

    if len(review) < 5:
        raise HTTPException(
            400,
            "Please write a little more about your experience."
        )

    photo_url = None

    if photo and photo.filename:
        allowed_types = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ]

        if photo.content_type not in allowed_types:
            raise HTTPException(
                400,
                "Please upload a JPG, PNG or WEBP image."
            )

        contents = await photo.read()

        if len(contents) > 5 * 1024 * 1024:
            raise HTTPException(
                400,
                "Image size must be less than 5 MB."
            )

        extension = Path(photo.filename).suffix.lower()

        if extension not in [".jpg", ".jpeg", ".png", ".webp"]:
            raise HTTPException(400, "Invalid image extension.")

        filename = f"{uuid.uuid4().hex}{extension}"
        destination = UPLOAD_DIR / filename
        destination.write_bytes(contents)

        photo_url = f"/uploads/{filename}"

    with get_connection() as connection:
        cursor = connection.execute("""
            INSERT INTO reviews (
                product_name,
                rating,
                mood,
                award,
                review,
                customer_name,
                customer_email,
                photo_url,
                source
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            product_name,
            rating,
            mood,
            award,
            review,
            customer_name.strip(),
            customer_email.strip(),
            photo_url,
            "Customer Website"
        ))

        review_id = cursor.lastrowid

    return {
        "success": True,
        "message": "Your tea has been spilled!",
        "review_id": review_id,
        "photo_url": photo_url,
        "sentiment": classify_review(review)["sentiment"]
    }


# --------------------------------------------------
# INDIVIDUAL REVIEW ANALYSIS
# --------------------------------------------------

@app.post("/api/analyze")
def analyze_single_review(payload: ReviewInput):
    if not payload.review.strip():
        raise HTTPException(400, "Please enter a customer review.")

    return {
        "review": payload.review,
        **classify_review(payload.review)
    }


# --------------------------------------------------
# CSV UPLOAD
# --------------------------------------------------

@app.post("/api/analyze-csv")
async def analyze_csv(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(400, "Please upload a CSV file.")

    try:
        contents = await file.read()
        df = pd.read_csv(io.BytesIO(contents))

        if "review" not in df.columns:
            raise HTTPException(
                400,
                "CSV must contain a column named review."
            )

        rows = df.fillna("").to_dict(orient="records")
        reviews = analyse_reviews(rows)

        return build_dashboard(reviews)

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            400,
            "Unable to process this CSV file."
        )


# --------------------------------------------------
# OPENROUTER AI - TEA DECODER
# --------------------------------------------------

@app.post("/api/ai/tea-decoder")
def tea_decoder(payload: ReviewInput):
    api_key = os.getenv("OPENROUTER_API_KEY")

    if not api_key:
        raise HTTPException(
            500,
            "OpenRouter API key is not configured."
        )

    review = payload.review.strip()

    if not review:
        raise HTTPException(400, "Please enter a customer review.")

    prompt = f"""
You are TeaSpill AI, an intelligent brand reputation analyst.

Analyse this customer review:

{review}

Provide:
1. Customer sentiment
2. Customer emotion
3. The actual tea
4. Main issue or appreciation
5. Business impact
6. Three actionable recommendations
7. Final verdict

Use an engaging, slightly Gen Z tone while keeping business
analysis professional. Do not invent information.
"""

    try:
        response = requests.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "X-Title": "TeaSpill AI"
            },
            json={
                "model": "openrouter/free",
                "messages": [
                    {
                        "role": "system",
                        "content": "You are TeaSpill AI, a customer intelligence assistant."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                "temperature": 0.7
            },
            timeout=90
        )

        response.raise_for_status()
        result = response.json()
        analysis = result["choices"][0]["message"]["content"]

        if not analysis:
            raise ValueError("Empty AI response")

        return {
            "success": True,
            "review": review,
            "analysis": analysis,
            "model_used": result.get(
                "model",
                "OpenRouter free model"
            )
        }

    except requests.exceptions.Timeout:
        raise HTTPException(
            504,
            "The AI request timed out. Please try again."
        )

    except requests.exceptions.HTTPError:
        raise HTTPException(
            502,
            "OpenRouter rejected the request. Check API key, rate limits and model availability."
        )

    except requests.exceptions.RequestException:
        raise HTTPException(
            502,
            "Unable to connect to OpenRouter."
        )

    except (KeyError, IndexError, TypeError, ValueError):
        raise HTTPException(
            502,
            "The AI provider returned an unexpected response."
        )
