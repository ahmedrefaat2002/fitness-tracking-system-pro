import base64
import json
import os
import urllib.error
import urllib.request


def analyze_food_image(image_bytes, mime_type):
    api_key = os.getenv("AI_API_KEY")
    endpoint = os.getenv("AI_API_URL", "https://api.openai.com/v1/chat/completions")
    model = os.getenv("AI_MODEL", "gpt-4o-mini")
    if not api_key:
        raise RuntimeError("AI food scanning is not configured. Add AI_API_KEY to backend/.env.")

    encoded = base64.b64encode(image_bytes).decode("ascii")
    prompt = (
        "Identify the visible food and estimate one serving. Return ONLY valid JSON with keys: "
        "food_name (string), description (string), grams (number), calories (number), "
        "protein (number), carbs (number), fat (number), ingredients (array of strings). "
        "Values must describe the entire "
        "estimated serving, not per 100g. Be conservative and explain uncertainty."
    )
    payload = {
        "model": model,
        "temperature": 0.2,
        "max_tokens": 500,
        "response_format": {"type": "json_object"},
        "messages": [{
            "role": "user",
            "content": [
                {"type": "text", "text": prompt},
                {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{encoded}"}},
            ],
        }],
    }
    request = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            data = json.loads(response.read())
    except urllib.error.HTTPError as error:
        detail = error.read().decode(errors="ignore")[:500]
        raise RuntimeError(f"AI provider returned HTTP {error.code}: {detail}")

    content = data["choices"][0]["message"]["content"]
    result = json.loads(content)
    required = ["food_name", "grams", "calories", "protein", "carbs", "fat"]
    if any(key not in result for key in required):
        raise ValueError("AI response missing nutrition fields")
    for key in ["grams", "calories", "protein", "carbs", "fat"]:
        result[key] = max(0, round(float(result[key]), 1))
    return result


def analyze_equipment_image(image_bytes, mime_type):
    api_key = os.getenv("AI_API_KEY")
    endpoint = os.getenv("AI_API_URL", "https://api.openai.com/v1/chat/completions")
    model = os.getenv("AI_MODEL", "gpt-4o-mini")
    if not api_key:
        raise RuntimeError("AI photo recognition is not configured. Add AI_API_KEY to backend/.env.")

    prompt = (
        "Identify visible gym equipment. Return only JSON with equipment_name (string), "
        "suggested_exercises (array of up to 5 strings), and notes (string). "
        "If uncertain, state that clearly. Do not make safety guarantees."
    )
    payload = {
        "model": model,
        "temperature": 0.2,
        "max_tokens": 400,
        "response_format": {"type": "json_object"},
        "messages": [{
            "role": "user",
            "content": [
                {"type": "text", "text": prompt},
                {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{base64.b64encode(image_bytes).decode('ascii')}"}},
            ],
        }],
    }
    request = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode(),
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            data = json.loads(response.read())
    except urllib.error.HTTPError as error:
        detail = error.read().decode(errors="ignore")[:500]
        raise RuntimeError(f"AI provider returned HTTP {error.code}: {detail}")
    result = json.loads(data["choices"][0]["message"]["content"])
    if not isinstance(result.get("suggested_exercises"), list):
        raise ValueError("AI response missing equipment exercise suggestions")
    result["suggested_exercises"] = [str(item) for item in result["suggested_exercises"][:5]]
    result["equipment_name"] = str(result.get("equipment_name", "Unidentified equipment"))
    result["notes"] = str(result.get("notes", ""))
    return result
