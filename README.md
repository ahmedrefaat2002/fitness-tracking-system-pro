# Fitness Tracking System

A dark, responsive fitness dashboard for nutrition, workouts, body progress, recovery, social challenges, and gym management.

## Features

- Dashboard and weekly/monthly analytics
- Nutrition tracking and AI food scanning
- Meal planning and grocery lists
- Workout programs and custom workouts
- Exercise library and interactive muscle map
- Recovery and readiness tracking
- Water, sleep, and body measurements
- Social posts, friends, groups, and challenges
- Gym member, class, equipment, and check-in tracking

## Run locally

1. Create a virtual environment:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```

2. Copy `backend/.env.example` to `backend/.env` and configure `AI_API_KEY` for AI image features.

3. Start the app:

   ```powershell
   python backend\app.py
   ```

4. Open <http://127.0.0.1:5000>.

For GitHub Pages, the repository is deployed as a static UI preview. Database writes require running the local Flask server.

## AI setup

The food and equipment image endpoints use an OpenAI-compatible chat-completions vision API. Configure:

- `AI_API_KEY`
- `AI_API_URL`
- `AI_MODEL`

Exercise-form camera preview is informational only and does not guarantee safe or correct form.
