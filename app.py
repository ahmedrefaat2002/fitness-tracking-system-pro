import os
import json
from urllib.parse import urlparse

from flask import Flask, jsonify, request, send_from_directory
from dotenv import load_dotenv

from database import get_db, init_db, seed_data
from nutrition import analyze_equipment_image, analyze_food_image


ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024


@app.after_request
def allow_local_frontend(response):
    origin = request.headers.get("Origin")
    if origin:
        parsed = urlparse(origin)
        if parsed.scheme in ("http", "https") and parsed.hostname in ("localhost", "127.0.0.1"):
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Headers"] = "Content-Type"
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
            response.headers["Vary"] = "Origin"
    return response

init_db()
seed_data()


@app.get("/")
def index():
    return send_from_directory(ROOT, "index.html")


@app.get("/<path:filename>")
def frontend_files(filename):
    if filename in ("style.css", "script.js"):
        return send_from_directory(ROOT, filename)
    return ("Not found", 404)


@app.get("/api/foods")
def get_foods():
    db = get_db()
    rows = db.execute("SELECT * FROM foods ORDER BY name").fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/foods")
def add_food():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    values = [data.get(key) for key in ("calories", "protein", "carbs", "fat")]
    if not name or any(value is None for value in values):
        return jsonify(error="Enter a food name and valid nutrition values"), 400
    try:
        values = [float(value) for value in values]
    except (TypeError, ValueError):
        return jsonify(error="Nutrition values must be numbers"), 400
    if any(value < 0 for value in values):
        return jsonify(error="Nutrition values cannot be negative"), 400
    db = get_db()
    try:
        cursor = db.execute(
            "INSERT INTO foods(name, calories, protein, carbs, fat) VALUES (?, ?, ?, ?, ?)",
            (name, *values),
        )
        db.commit()
    except Exception:
        db.close()
        return jsonify(error="A food with that name already exists"), 409
    db.close()
    return jsonify(id=cursor.lastrowid, message="Food created"), 201


@app.get("/api/diary")
def get_diary():
    db = get_db()
    rows = db.execute(
        "SELECT * FROM diary WHERE date(logged_at) = date('now', 'localtime') "
        "ORDER BY id DESC"
    ).fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/diary")
def add_diary():
    data = request.get_json(silent=True) or {}
    food_id = data.get("food_id")
    try:
        quantity = float(data.get("quantity", 0))
    except (TypeError, ValueError):
        quantity = 0
    if quantity <= 0:
        return jsonify(error="Quantity must be greater than zero"), 400
    db = get_db()
    food = db.execute("SELECT * FROM foods WHERE id = ?", (food_id,)).fetchone()
    if not food:
        db.close()
        return jsonify(error="Food not found"), 404
    factor = quantity / 100.0
    cursor = db.execute(
        "INSERT INTO diary(food_id, name, quantity, calories, protein, carbs, fat) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (
            food["id"],
            food["name"],
            quantity,
            round(food["calories"] * factor, 2),
            round(food["protein"] * factor, 2),
            round(food["carbs"] * factor, 2),
            round(food["fat"] * factor, 2),
        ),
    )
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.delete("/api/diary/<int:item_id>")
def delete_diary(item_id):
    db = get_db()
    db.execute("DELETE FROM diary WHERE id = ?", (item_id,))
    db.commit()
    db.close()
    return jsonify(ok=True)


@app.get("/api/workouts")
def get_workouts():
    db = get_db()
    rows = db.execute("SELECT * FROM workouts ORDER BY id DESC").fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/workouts")
def add_workout():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    try:
        sets = int(data.get("sets", 0))
        reps = int(data.get("reps", 0))
        weight = float(data.get("weight", -1))
    except (TypeError, ValueError):
        return jsonify(error="Enter valid exercise details"), 400
    if not name or sets <= 0 or reps <= 0 or weight < 0:
        return jsonify(error="Enter valid exercise details"), 400
    db = get_db()
    cursor = db.execute(
        "INSERT INTO workouts(name, sets, reps, weight) VALUES (?, ?, ?, ?)",
        (name, sets, reps, weight),
    )
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.get("/api/weights")
def get_weights():
    db = get_db()
    rows = db.execute("SELECT * FROM weights ORDER BY date, id").fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/weights")
def add_weight():
    data = request.get_json(silent=True) or {}
    try:
        weight = float(data.get("weight", 0))
    except (TypeError, ValueError):
        weight = 0
    if weight <= 0:
        return jsonify(error="Enter a valid weight"), 400
    db = get_db()
    cursor = db.execute("INSERT INTO weights(weight) VALUES (?)", (weight,))
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.post("/api/analyze-food")
def analyze_food():
    image = request.files.get("image")
    if not image:
        return jsonify(error="Please upload a food image"), 400
    if not image.mimetype.startswith("image/"):
        return jsonify(error="Uploaded file is not an image"), 400
    try:
        result = analyze_food_image(image.read(), image.mimetype)
        return jsonify(
            name=result["food_name"],
            description=result.get("description", ""),
            ingredients=result.get("ingredients", []),
            estimated_grams=result["grams"],
            calories=result["calories"],
            protein=result["protein"],
            carbs=result["carbs"],
            fat=result["fat"],
        )
    except RuntimeError as error:
        return jsonify(error=str(error)), 503
    except Exception:
        return jsonify(error="Image analysis failed. Check the AI provider configuration"), 502


@app.post("/api/analyze-equipment")
def analyze_equipment():
    image = request.files.get("image")
    if not image:
        return jsonify(error="Please upload an equipment photo"), 400
    if not image.mimetype.startswith("image/"):
        return jsonify(error="Uploaded file is not an image"), 400
    try:
        return jsonify(analyze_equipment_image(image.read(), image.mimetype))
    except RuntimeError as error:
        return jsonify(error=str(error)), 503
    except Exception:
        return jsonify(error="Equipment recognition failed. Check the AI provider configuration"), 502


@app.get("/api/settings")
def get_settings():
    db = get_db()
    rows = db.execute("SELECT key, value FROM settings").fetchall()
    db.close()
    values = {row["key"]: json.loads(row["value"]) for row in rows}
    values.setdefault("profile", {"name": "Ahmed Refaat", "goal": "Build muscle", "level": "Intermediate"})
    values.setdefault("targets", {"calories": 2500, "protein": 150, "carbs": 250, "fat": 70, "water": 2500, "weight": 70})
    return jsonify(values)


@app.put("/api/settings")
def save_settings():
    data = request.get_json(silent=True) or {}
    db = get_db()
    for key, value in data.items():
        db.execute(
            "INSERT INTO settings(key, value) VALUES (?, ?) "
            "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (key, json.dumps(value)),
        )
    db.commit()
    db.close()
    return jsonify(ok=True)


@app.get("/api/water")
def get_water():
    db = get_db()
    rows = db.execute(
        "SELECT * FROM water_logs WHERE date(logged_at) = date('now', 'localtime') ORDER BY id DESC"
    ).fetchall()
    db.close()
    items = [dict(row) for row in rows]
    return jsonify(items=items, total=sum(item["amount"] for item in items))


@app.post("/api/water")
def add_water():
    data = request.get_json(silent=True) or {}
    try:
        amount = float(data.get("amount", 0))
    except (TypeError, ValueError):
        amount = 0
    if amount <= 0:
        return jsonify(error="Enter a valid water amount"), 400
    db = get_db()
    cursor = db.execute("INSERT INTO water_logs(amount) VALUES (?)", (amount,))
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.get("/api/sleep")
def get_sleep():
    db = get_db()
    rows = db.execute("SELECT * FROM sleep_logs ORDER BY id DESC LIMIT 30").fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/sleep")
def add_sleep():
    data = request.get_json(silent=True) or {}
    try:
        hours = float(data.get("hours", 0))
    except (TypeError, ValueError):
        hours = 0
    if hours <= 0 or hours > 24:
        return jsonify(error="Enter valid sleep hours"), 400
    db = get_db()
    cursor = db.execute(
        "INSERT INTO sleep_logs(hours, quality) VALUES (?, ?)",
        (hours, str(data.get("quality", "Good")).strip()),
    )
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.get("/api/measurements")
def get_measurements():
    db = get_db()
    rows = db.execute("SELECT * FROM measurements ORDER BY id DESC").fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/measurements")
def add_measurements():
    data = request.get_json(silent=True) or {}
    db = get_db()
    cursor = db.execute(
        "INSERT INTO measurements(waist, chest, hips, arms, thighs) VALUES (?, ?, ?, ?, ?)",
        (
            data.get("waist"),
            data.get("chest"),
            data.get("hips"),
            data.get("arms"),
            data.get("thighs"),
        ),
    )
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.get("/api/activity")
def get_activity():
    db = get_db()
    rows = db.execute(
        "SELECT * FROM activity_logs WHERE date(logged_at) = date('now', 'localtime') ORDER BY id DESC"
    ).fetchall()
    db.close()
    items = [dict(row) for row in rows]
    return jsonify(items=items, total=sum(item["calories"] for item in items))


@app.post("/api/activity")
def add_activity():
    data = request.get_json(silent=True) or {}
    try:
        calories = float(data.get("calories", 0))
    except (TypeError, ValueError):
        calories = 0
    if calories <= 0:
        return jsonify(error="Enter valid calories burned"), 400
    db = get_db()
    cursor = db.execute(
        "INSERT INTO activity_logs(calories, description) VALUES (?, ?)",
        (calories, str(data.get("description", "Activity")).strip()),
    )
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.get("/api/meals")
def get_meals():
    db = get_db()
    rows = db.execute("SELECT * FROM meals ORDER BY id DESC").fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/meals")
def add_meal():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    try:
        calories = float(data.get("calories", 0))
    except (TypeError, ValueError):
        calories = 0
    if not name:
        return jsonify(error="Enter a meal name"), 400
    db = get_db()
    cursor = db.execute(
        "INSERT INTO meals(name, meal_type, foods, calories) VALUES (?, ?, ?, ?)",
        (name, data.get("meal_type", "Meal"), data.get("foods", ""), calories),
    )
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.get("/api/analytics")
def analytics():
    db = get_db()
    labels = []
    calories = []
    for offset in range(6, -1, -1):
        day_row = db.execute("SELECT date('now', ?, 'localtime') AS day", (f"-{offset} days",)).fetchone()
        day = day_row["day"]
        labels.append(day)
        calories.append(round(db.execute(
            "SELECT COALESCE(SUM(calories), 0) AS total FROM diary WHERE date(logged_at) = ?",
            (day,),
        ).fetchone()["total"], 1))
    workout_count = db.execute(
        "SELECT COUNT(*) AS total FROM workouts "
        "WHERE date(logged_at) >= date('now', '-29 days', 'localtime')"
    ).fetchone()["total"]
    monthly_calories = db.execute(
        "SELECT COALESCE(SUM(calories), 0) AS total FROM diary "
        "WHERE date(logged_at) >= date('now', '-29 days', 'localtime')"
    ).fetchone()["total"]
    db.close()
    return jsonify(labels=labels, calories=calories, workout_count=workout_count, monthly_calories=round(monthly_calories, 1))


@app.get("/api/social/posts")
def social_posts():
    db = get_db()
    rows = db.execute("SELECT * FROM social_posts ORDER BY id DESC").fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/social/posts")
def create_social_post():
    data = request.get_json(silent=True) or {}
    content = str(data.get("content", "")).strip()
    if not content:
        return jsonify(error="Enter a post"), 400
    db = get_db()
    cursor = db.execute(
        "INSERT INTO social_posts(author, content) VALUES (?, ?)",
        (str(data.get("author", "Ahmed Refaat")), content),
    )
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.post("/api/social/posts/<int:post_id>/like")
def like_social_post(post_id):
    db = get_db()
    db.execute("UPDATE social_posts SET likes = likes + 1 WHERE id = ?", (post_id,))
    db.commit()
    db.close()
    return jsonify(ok=True)


@app.post("/api/social/posts/<int:post_id>/comment")
def comment_social_post(post_id):
    data = request.get_json(silent=True) or {}
    comment = str(data.get("comment", "")).strip()
    if not comment:
        return jsonify(error="Enter a comment"), 400
    db = get_db()
    row = db.execute("SELECT comments FROM social_posts WHERE id = ?", (post_id,)).fetchone()
    if not row:
        db.close()
        return jsonify(error="Post not found"), 404
    comments = json.loads(row["comments"] or "[]")
    comments.append({"author": data.get("author", "Ahmed Refaat"), "text": comment})
    db.execute("UPDATE social_posts SET comments = ? WHERE id = ?", (json.dumps(comments), post_id))
    db.commit()
    db.close()
    return jsonify(ok=True)


@app.get("/api/social/friends")
def social_friends():
    db = get_db()
    rows = db.execute("SELECT * FROM friends ORDER BY name").fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/social/friends")
def add_social_friend():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    if not name:
        return jsonify(error="Enter an athlete name"), 400
    db = get_db()
    try:
        cursor = db.execute("INSERT INTO friends(name) VALUES (?)", (name,))
        db.commit()
    except Exception:
        db.close()
        return jsonify(error="Athlete is already in your friends"), 409
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.get("/api/recovery")
def get_recovery():
    db = get_db()
    rows = db.execute("SELECT * FROM recovery_logs ORDER BY id DESC LIMIT 30").fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/recovery")
def save_recovery():
    data = request.get_json(silent=True) or {}
    try:
        sleep_hours = float(data.get("sleep", 0))
        soreness = int(data.get("soreness", 5))
        energy = int(data.get("energy", 5))
    except (TypeError, ValueError):
        return jsonify(error="Enter valid recovery values"), 400
    readiness = max(0, min(100, round(20 + sleep_hours * 7 + energy * 5 - soreness * 4)))
    db = get_db()
    cursor = db.execute(
        "INSERT INTO recovery_logs(sleep, soreness, energy, readiness) VALUES (?, ?, ?, ?)",
        (sleep_hours, soreness, energy, readiness),
    )
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid, readiness=readiness), 201


@app.get("/api/gym")
def get_gym():
    db = get_db()
    members = [dict(row) for row in db.execute("SELECT * FROM gym_members ORDER BY name").fetchall()]
    records = [dict(row) for row in db.execute("SELECT * FROM gym_records ORDER BY id DESC").fetchall()]
    db.close()
    return jsonify(members=members, records=records)


@app.post("/api/gym/members")
def register_gym_member():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    if not name:
        return jsonify(error="Enter a member name"), 400
    db = get_db()
    cursor = db.execute(
        "INSERT INTO gym_members(name, expiry) VALUES (?, ?)",
        (name, data.get("expiry")),
    )
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.post("/api/gym/records")
def add_gym_record():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    if not name:
        return jsonify(error="Enter a class or equipment name"), 400
    db = get_db()
    cursor = db.execute(
        "INSERT INTO gym_records(name, scheduled_at, record_type) VALUES (?, ?, ?)",
        (name, data.get("scheduled_at"), data.get("record_type", "Class")),
    )
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.get("/api/gym/crowd")
def gym_crowd():
    db = get_db()
    count = db.execute(
        "SELECT COUNT(*) AS count FROM gym_checkins "
        "WHERE checked_in_at >= datetime('now', '-12 hours', 'localtime')"
    ).fetchone()["count"]
    db.close()
    return jsonify(active_checkins=count)


@app.post("/api/gym/check-in")
def gym_check_in():
    data = request.get_json(silent=True) or {}
    client_id = str(data.get("client_id", "")).strip()
    if not client_id or len(client_id) > 80:
        return jsonify(error="Invalid check-in identifier"), 400
    db = get_db()
    db.execute(
        "INSERT INTO gym_checkins(client_id) VALUES (?) "
        "ON CONFLICT(client_id) DO UPDATE SET checked_in_at = datetime('now', 'localtime')",
        (client_id,),
    )
    db.commit()
    db.close()
    return gym_crowd()


@app.delete("/api/gym/check-in/<path:client_id>")
def gym_check_out(client_id):
    db = get_db()
    db.execute("DELETE FROM gym_checkins WHERE client_id = ?", (client_id,))
    db.commit()
    db.close()
    return gym_crowd()


@app.get("/api/social/groups")
def social_groups():
    db = get_db()
    rows = db.execute("SELECT * FROM social_groups ORDER BY name").fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/social/groups")
def create_social_group():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    if not name:
        return jsonify(error="Enter a group name"), 400
    db = get_db()
    try:
        cursor = db.execute(
            "INSERT INTO social_groups(name, description) VALUES (?, ?)",
            (name, str(data.get("description", "")).strip()),
        )
        db.commit()
    except Exception:
        db.close()
        return jsonify(error="A group with that name already exists"), 409
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.get("/api/challenges")
def get_challenges():
    db = get_db()
    rows = db.execute("SELECT * FROM challenges ORDER BY id DESC").fetchall()
    db.close()
    return jsonify([dict(row) for row in rows])


@app.post("/api/challenges")
def create_challenge():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    if not name:
        return jsonify(error="Enter a challenge name"), 400
    db = get_db()
    cursor = db.execute(
        "INSERT INTO challenges(name, target, progress) VALUES (?, ?, ?)",
        (name, str(data.get("target", "")), float(data.get("progress", 0))),
    )
    db.commit()
    db.close()
    return jsonify(id=cursor.lastrowid), 201


@app.errorhandler(413)
def too_large(_error):
    return jsonify(error="Image is too large. Maximum upload size is 8 MB"), 413


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
