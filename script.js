let foods = [];
let diary = [];
let workouts = [];
let weights = [];
let settings = { profile: { name: "Ahmed Refaat" }, targets: { calories: 2500, protein: 150, carbs: 250, fat: 70, water: 2500, weight: 70 } };
let water = { items: [], total: 0 };
let activity = { items: [], total: 0 };
let sleepLogs = [];
let measurements = [];
let meals = [];
let analyticsData = null;
let weightChart = null;
let weeklyChart = null;
let socialPosts = [];
let friends = [];
let recoveryLogs = [];
let gymRecords = [];
let gymMembers = [];
let socialGroups = [];
let challenges = [];
let currentGymStream = null;
let voiceRecognition = null;
let activeAudioUrls = [];
let activeSetNumber = 1;

const programs = {
    "Arnold Split": [["Monday", "Chest + Back"], ["Tuesday", "Shoulders + Arms"], ["Wednesday", "Legs"], ["Thursday", "Chest + Back"], ["Friday", "Shoulders + Arms"], ["Saturday", "Legs"], ["Sunday", "Rest"]],
    "Push Pull Legs": [["Monday", "Push"], ["Tuesday", "Pull"], ["Wednesday", "Legs"], ["Thursday", "Push"], ["Friday", "Pull"], ["Saturday", "Legs"], ["Sunday", "Rest"]],
    "One Muscle Per Day": [["Monday", "Chest"], ["Tuesday", "Back"], ["Wednesday", "Shoulders"], ["Thursday", "Arms"], ["Friday", "Legs"], ["Saturday", "Abs"], ["Sunday", "Rest"]],
    "Upper Lower": [["Monday", "Upper"], ["Tuesday", "Lower"], ["Wednesday", "Rest"], ["Thursday", "Upper"], ["Friday", "Lower"], ["Saturday", "Optional Cardio"], ["Sunday", "Rest"]]
};

const exerciseLibrary = [
    ["Bench Press", "Chest"], ["Incline Dumbbell Press", "Chest"], ["Push-Up", "Chest"],
    ["Pull-Up", "Back"], ["Barbell Row", "Back"], ["Lat Pulldown", "Back"],
    ["Squat", "Legs"], ["Romanian Deadlift", "Legs"], ["Leg Press", "Legs"],
    ["Overhead Press", "Shoulders"], ["Lateral Raise", "Shoulders"],
    ["Barbell Curl", "Arms"], ["Triceps Extension", "Arms"], ["Plank", "Core"]
];

async function api(url, options = {}) {
    const isGitHubPages = window.location.hostname.endsWith(".github.io");
    if (isGitHubPages && !options.method || isGitHubPages && options.method === "GET") {
        const demoRoutes = {
            "/api/foods": [
                {id: 1, name: "Chicken breast", calories: 165, protein: 31, carbs: 0, fat: 3.6},
                {id: 2, name: "Brown rice", calories: 123, protein: 2.7, carbs: 25.6, fat: 1},
                {id: 3, name: "Egg", calories: 143, protein: 12.6, carbs: 0.7, fat: 9.5}
            ],
            "/api/diary": [],
            "/api/workouts": [],
            "/api/weights": [],
            "/api/settings": {
                profile: {name: "Ahmed Refaat", goal: "Build muscle", level: "Intermediate"},
                targets: {calories: 2500, protein: 150, carbs: 250, fat: 70, water: 2500, weight: 70}
            },
            "/api/water": {items: [], total: 250},
            "/api/sleep": [],
            "/api/measurements": [],
            "/api/meals": [],
            "/api/activity": {items: [], total: 0},
            "/api/analytics": {labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], calories: [0, 0, 0, 0, 0, 0, 0], workout_count: 0, monthly_calories: 0},
            "/api/recovery": [],
            "/api/gym": {members: [], records: []},
            "/api/social/posts": [],
            "/api/social/friends": [],
            "/api/social/groups": [],
            "/api/challenges": []
        };
        if (Object.prototype.hasOwnProperty.call(demoRoutes, url)) {
            return demoRoutes[url];
        }
    }
    if (isGitHubPages) {
        throw new Error("Saving requires the local Flask server. Open http://127.0.0.1:5000.");
    }
    const backendUrl = window.location.port === "5000" ? "" : "http://127.0.0.1:5000";
    const response = await fetch(backendUrl + url, options);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        throw new Error("Open the Fitness Tracking System at http://127.0.0.1:5000. If using a local preview server, keep the backend running.");
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

async function loadData() {
    try {
        const [foodData, diaryData, workoutData, weightData, settingsData, waterData, sleepData, measurementData, mealData, activityData, analytics, recoveryData, gymData, postData, friendData, groupData, challengeData] = await Promise.all([
            api("/api/foods"), api("/api/diary"), api("/api/workouts"), api("/api/weights"),
            api("/api/settings"), api("/api/water"), api("/api/sleep"), api("/api/measurements"),
            api("/api/meals"), api("/api/activity"), api("/api/analytics"), api("/api/recovery"), api("/api/gym"),
            api("/api/social/posts"), api("/api/social/friends"), api("/api/social/groups"), api("/api/challenges")
        ]);
        foods = foodData; diary = diaryData; workouts = workoutData; weights = weightData;
        settings = settingsData; water = waterData; sleepLogs = sleepData; measurements = measurementData;
        meals = mealData; activity = activityData; analyticsData = analytics;
        recoveryLogs = recoveryData; gymMembers = gymData.members; gymRecords = gymData.records;
        socialPosts = postData; friends = friendData; socialGroups = groupData; challenges = challengeData;
        renderAll();
        await updateGymCrowd();
    } catch (error) {
        alert("Cannot connect to the Fitness Tracking System backend: " + error.message);
    }
}

function renderAll() {
    renderFoodOptions();
    renderDiary();
    renderFoodDatabase();
    renderWorkouts();
    renderExerciseLibrary();
    renderMeals();
    renderSleep();
    renderMeasurements();
    renderActivity();
    renderAchievements();
    renderSocial();
    renderChallenges();
    renderGym();
    renderRoadmap();
    updateDashboard();
    renderWeightChart();
    renderWeeklyChart();
    loadSettingsForm();
}

function renderFoodOptions() {
    const select = document.getElementById("foodSelect");
    select.innerHTML = '<option value="">Select food</option>';
    foods.forEach(food => select.add(new Option(food.name, food.id)));
}

document.getElementById("foodSearch").addEventListener("input", event => {
    const query = event.target.value.toLowerCase();
    const select = document.getElementById("foodSelect");
    select.innerHTML = '<option value="">Select food</option>';
    foods.filter(food => food.name.toLowerCase().includes(query))
        .forEach(food => select.add(new Option(food.name, food.id)));
});

async function addFood() {
    const foodId = Number(document.getElementById("foodSelect").value);
    const quantity = Number(document.getElementById("foodQuantity").value);
    if (!foodId || quantity <= 0) return alert("Select food and enter a valid quantity.");
    try {
        await api("/api/diary", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ food_id: foodId, quantity }) });
        await loadData();
    } catch (error) { alert(error.message); }
}

function renderDiary() {
    const table = document.getElementById("foodDiary");
    table.innerHTML = "";
    diary.forEach(item => {
        const row = document.createElement("tr");
        [item.name, `${item.quantity} g`, Math.round(item.calories), `${item.protein.toFixed(1)} g`, `${item.carbs.toFixed(1)} g`, `${item.fat.toFixed(1)} g`].forEach(value => {
            const cell = document.createElement("td"); cell.textContent = value; row.appendChild(cell);
        });
        const cell = document.createElement("td");
        const button = document.createElement("button"); button.textContent = "Delete"; button.onclick = () => deleteFood(item.id);
        cell.appendChild(button); row.appendChild(cell); table.appendChild(row);
    });
}

async function deleteFood(id) {
    try { await api(`/api/diary/${id}`, { method: "DELETE" }); await loadData(); }
    catch (error) { alert(error.message); }
}

function updateDashboard() {
    const totals = diary.reduce((sum, item) => {
        sum.calories += item.calories; sum.protein += item.protein; sum.carbs += item.carbs; sum.fat += item.fat;
        return sum;
    }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
    const targets = settings.targets || {};
    document.getElementById("dashCalories").textContent = Math.round(totals.calories);
    document.getElementById("dashProtein").textContent = totals.protein.toFixed(1) + " g";
    document.getElementById("dashCarbs").textContent = totals.carbs.toFixed(1) + " g";
    document.getElementById("dashFat").textContent = totals.fat.toFixed(1) + " g";
    document.getElementById("dashBurned").textContent = Math.round(activity.total);
    document.getElementById("dashWeight").textContent = weights.length ? weights[weights.length - 1].weight : "--";
    document.getElementById("dashTargetWeight").textContent = targets.weight || 70;
    document.getElementById("dashWater").textContent = `${water.total} ml`;
    document.getElementById("proteinTarget").textContent = `Target: ${targets.protein || 150} g`;
    document.getElementById("carbsTarget").textContent = `Target: ${targets.carbs || 250} g`;
    document.getElementById("fatTarget").textContent = `Target: ${targets.fat || 70} g`;
    document.getElementById("waterTarget").textContent = `Goal: ${targets.water || 2500} ml`;
    const goal = targets.calories || 2500;
    document.getElementById("calorieProgress").textContent = `${Math.round(totals.calories)} / ${goal}`;
    document.getElementById("calorieBar").style.width = Math.min(totals.calories / goal * 100, 100) + "%";
    document.getElementById("calorieRemaining").textContent = `${Math.max(0, Math.round(goal - totals.calories))} kcal remaining`;
    document.getElementById("workoutStatus").textContent = workouts.length ? `${workouts.length} exercises recorded.` : "No workout recorded yet.";
    document.getElementById("waterTotal").textContent = `${water.total} ml`;
    document.getElementById("monthlyStats").innerHTML = analyticsData
        ? `<p><strong>${Math.round(analyticsData.monthly_calories)}</strong> kcal consumed in 30 days</p><p><strong>${analyticsData.workout_count}</strong> workouts in 30 days</p>`
        : "<p>Loading monthly statistics...</p>";
}

function selectProgram(name) {
    document.getElementById("programTitle").textContent = name;
    const container = document.getElementById("programDays"); container.innerHTML = "";
    programs[name].forEach(day => {
        const card = document.createElement("div"); card.className = "day-card";
        card.innerHTML = `<h4>${day[0]}</h4><p>${day[1]}</p>`; container.appendChild(card);
    });
}

async function saveExercise() {
    const name = document.getElementById("exerciseName").value.trim();
    const sets = Number(document.getElementById("exerciseSets").value);
    const reps = Number(document.getElementById("exerciseReps").value);
    const weight = Number(document.getElementById("exerciseWeight").value);
    if (!name || sets <= 0 || reps <= 0 || weight < 0) return alert("Enter valid exercise details.");
    try {
        await api("/api/workouts", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ name, sets, reps, weight }) });
        document.getElementById("exerciseName").value = ""; await loadData();
    } catch (error) { alert(error.message); }
}

function renderWorkouts() {
    const container = document.getElementById("workoutHistory"); container.innerHTML = "";
    workouts.forEach(item => {
        const card = document.createElement("div"); card.className = "day-card";
        card.textContent = `${item.name} — ${item.sets} sets × ${item.reps} reps × ${item.weight} kg`;
        container.appendChild(card);
    });
}

async function createFood() {}

function renderFoodDatabase() {
    const container = document.getElementById("foodDatabase");
    if (!container) return;
    const query = (document.getElementById("databaseSearch")?.value || "").toLowerCase();
    container.innerHTML = "";
    foods.filter(food => food.name.toLowerCase().includes(query)).forEach(food => {
        const card = document.createElement("div"); card.className = "food-card";
        card.innerHTML = `<strong>${escapeHtml(food.name)}</strong><p>${food.calories} kcal | Protein ${food.protein}g | Carbs ${food.carbs}g | Fat ${food.fat}g per 100g</p>`;
        container.appendChild(card);
    });
}

async function saveWeight() {
    const weight = Number(document.getElementById("bodyWeight").value);
    if (!Number.isFinite(weight) || weight <= 0) return alert("Enter a valid weight.");
    try { await api("/api/weights", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ weight }) }); document.getElementById("bodyWeight").value = ""; await loadData(); }
    catch (error) { alert(error.message); }
}

function renderWeightChart() {
    const canvas = document.getElementById("weightChart");
    if (!canvas) return;
    if (weightChart) weightChart.destroy();
    weightChart = new Chart(canvas, { type: "line", data: { labels: weights.map(item => item.date), datasets: [{ label: "Body weight (kg)", data: weights.map(item => item.weight), borderColor: "#43c66a", backgroundColor: "rgba(67,198,106,.12)", tension: .3, fill: true }] }, options: { responsive: true } });
}

function renderWeeklyChart() {
    const canvas = document.getElementById("weeklyChart");
    if (!canvas || !analyticsData) return;
    if (weeklyChart) weeklyChart.destroy();
    weeklyChart = new Chart(canvas, { type: "bar", data: { labels: analyticsData.labels.map(date => date.slice(5)), datasets: [{ label: "Calories consumed", data: analyticsData.calories, backgroundColor: "#16833d", borderColor: "#d52d3a", borderWidth: 1 }] }, options: { responsive: true } });
}

async function analyzeFood() {
    const file = document.getElementById("foodImage").files[0];
    if (!file) return alert("Choose or take a food photo first.");
    const result = document.getElementById("cameraResult");
    result.textContent = "Analyzing image...";
    try {
        const form = new FormData(); form.append("image", file);
        const data = await api("/api/analyze-food", { method: "POST", body: form });
        result.innerHTML = `<strong>${escapeHtml(data.name)}</strong><p>${escapeHtml(data.description || "AI estimate")}</p><p>Possible ingredients: ${escapeHtml((data.ingredients || []).join(", ") || "Not identified")}</p>`;
        document.getElementById("scanCorrection").classList.remove("hidden");
        document.getElementById("scanName").value = data.name;
        document.getElementById("scanIngredients").value = (data.ingredients || []).join(", ");
        document.getElementById("scanGrams").value = data.estimated_grams;
        document.getElementById("scanCalories").value = data.calories;
        document.getElementById("scanProtein").value = data.protein;
        document.getElementById("scanCarbs").value = data.carbs;
        document.getElementById("scanFat").value = data.fat;
    } catch (error) { result.textContent = error.message; }
}

async function saveScannedFood() {
    const name = document.getElementById("scanName").value.trim();
    const calories = Number(document.getElementById("scanCalories").value);
    const protein = Number(document.getElementById("scanProtein").value);
    const carbs = Number(document.getElementById("scanCarbs").value);
    const fat = Number(document.getElementById("scanFat").value);
    const quantity = Number(document.getElementById("scanGrams").value);
    if (!name || quantity <= 0) return alert("Enter a valid food name and portion.");
    try {
        let foodId;
        try {
            const created = await api("/api/foods", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ name, calories: calories * 100 / quantity, protein: protein * 100 / quantity, carbs: carbs * 100 / quantity, fat: fat * 100 / quantity }) });
            foodId = created.id;
        } catch (error) {
            if (!error.message.includes("already exists")) throw error;
            const existing = foods.find(food => food.name.toLowerCase() === name.toLowerCase());
            if (!existing) throw error;
            foodId = existing.id;
        }
        await api("/api/diary", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ food_id: foodId, quantity }) });
        document.getElementById("scanCorrection").classList.add("hidden");
        await loadData();
    } catch (error) { alert(error.message); }
}

function askCoach() {
    const question = document.getElementById("coachQuestion").value.trim();
    if (!question) return alert("Enter a question for the coach.");
    const answer = `Based on today's current intake and your fitness targets, ${diary.length ? "keep protein consistent across meals" : "start your day with a balanced protein-rich meal"}. Aim to progress gradually: add 1–2% resistance or 1–2 repetitions as you maintain good form.`;
    document.getElementById("coachAnswer").textContent = answer;
}

async function saveMeal() {
    const name = document.getElementById("mealName").value.trim();
    if (!name) return alert("Enter a meal name.");
    await api("/api/meals", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ name, meal_type: document.getElementById("mealType").value, foods: document.getElementById("mealFoods").value, calories: document.getElementById("mealCalories").value }) });
    await loadData();
}

function renderMeals() {
    const container = document.getElementById("mealList"); container.innerHTML = "";
    meals.forEach(meal => { const card = document.createElement("div"); card.className = "day-card"; card.innerHTML = `<h4>${escapeHtml(meal.meal_type)}: ${escapeHtml(meal.name)}</h4><p>${escapeHtml(meal.foods || "No ingredients added")} — ${meal.calories} kcal</p>`; container.appendChild(card); });
}

function renderExerciseLibrary() {
    const container = document.getElementById("exerciseLibrary"); if (!container) return;
    const query = (document.getElementById("exerciseSearch")?.value || "").toLowerCase();
    container.innerHTML = "";
    exerciseLibrary.filter(item => item[0].toLowerCase().includes(query)).forEach(item => { const card = document.createElement("div"); card.className = "day-card"; card.innerHTML = `<h4>${item[0]}</h4><p>${item[1]}</p>`; container.appendChild(card); });
}

async function saveMeasurements() {
    const fields = ["waist", "chest", "hips", "arms", "thighs"];
    const body = {};
    fields.forEach(field => body[field] = document.getElementById(field).value || null);
    await api("/api/measurements", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body) });
    await loadData();
}

function renderMeasurements() {
    const container = document.getElementById("measurementHistory"); if (!container) return;
    container.innerHTML = measurements.length ? measurements.map(item => `<p>Waist ${item.waist || "--"} cm | Chest ${item.chest || "--"} cm | Hips ${item.hips || "--"} cm | Arms ${item.arms || "--"} cm | Thighs ${item.thighs || "--"} cm</p>`).join("") : "<p>No measurements recorded.</p>";
}

async function saveWater() {
    const amount = Number(document.getElementById("waterAmount").value);
    if (amount <= 0) return alert("Enter a valid amount.");
    await api("/api/water", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ amount }) });
    await loadData();
}

async function saveSleep() {
    await api("/api/sleep", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ hours: document.getElementById("sleepHours").value, quality: document.getElementById("sleepQuality").value }) });
    await loadData();
}

function renderSleep() {
    const container = document.getElementById("sleepHistory"); if (!container) return;
    container.innerHTML = sleepLogs.length ? sleepLogs.map(item => `<p>${item.hours} hours — ${item.quality}</p>`).join("") : "<p>No sleep records.</p>";
}

async function saveActivity() {
    const calories = Number(document.getElementById("burnedCalories").value);
    if (calories <= 0) return alert("Enter calories burned.");
    await api("/api/activity", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ calories, description: document.getElementById("burnedDescription").value }) });
    await loadData();
}

function renderActivity() {
    const container = document.getElementById("activityHistory"); if (!container) return;
    container.innerHTML = activity.items.length ? activity.items.map(item => `<p>${item.description}: ${item.calories} kcal</p>`).join("") : "<p>No activity recorded today.</p>";
}

function renderAchievements() {
    const container = document.getElementById("achievementGrid"); if (!container) return;
    const achievements = [
        ["7-Day Consistency", workouts.length > 0, "Complete workouts consistently"],
        ["Water Goal", water.total >= (settings.targets?.water || 2500), "Reach your daily water target"],
        ["Nutrition Tracker", diary.length > 0, "Log a meal"],
        ["Progress Keeper", weights.length > 0, "Record your weight"]
    ];
    container.innerHTML = achievements.map(item => `<div class="achievement-card ${item[1] ? "done" : ""}"><h4>${item[1] ? "✓ " : ""}${item[0]}</h4><p>${item[2]}</p></div>`).join("");
}

async function createPost() {
    const content = document.getElementById("socialPostText").value.trim();
    if (!content) return alert("Enter a post.");
    await api("/api/social/posts", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ content, author: settings.profile?.name || "Ahmed Refaat" }) });
    document.getElementById("socialPostText").value = "";
    await loadData();
}

async function addFriend() {
    const name = document.getElementById("friendName").value.trim();
    if (!name) return alert("Enter an athlete name.");
    await api("/api/social/friends", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ name }) });
    document.getElementById("friendName").value = "";
    await loadData();
}

async function createGroup() {
    const name = document.getElementById("groupName").value.trim();
    if (!name) return alert("Enter a group name.");
    await api("/api/social/groups", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ name, description: document.getElementById("groupDescription").value }) });
    document.getElementById("groupName").value = "";
    document.getElementById("groupDescription").value = "";
    await loadData();
}

async function likePost(postId) {
    await api(`/api/social/posts/${postId}/like`, { method: "POST" });
    await loadData();
}

async function commentPost(postId) {
    const comment = prompt("Write a comment:");
    if (!comment) return;
    await api(`/api/social/posts/${postId}/comment`, { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ comment, author: settings.profile?.name || "Ahmed Refaat" }) });
    await loadData();
}

function renderSocial() {
    const feed = document.getElementById("socialFeed");
    if (feed) {
        feed.innerHTML = socialPosts.length ? socialPosts.map(post => {
            let comments = [];
            try { comments = JSON.parse(post.comments || "[]"); } catch (_) {}
            return `<div class="day-card"><h4>${escapeHtml(post.author)}</h4><p>${escapeHtml(post.content)}</p><small>${post.likes || 0} likes</small><br><button onclick="likePost(${Number(post.id)})">Like</button> <button onclick="commentPost(${Number(post.id)})">Comment</button>${comments.map(comment => `<p><strong>${escapeHtml(comment.author)}:</strong> ${escapeHtml(comment.text)}</p>`).join("")}</div>`;
        }).join("") : "<p>No community posts yet.</p>";
    }
    const friendList = document.getElementById("friendList");
    if (friendList) friendList.innerHTML = friends.length ? friends.map(friend => `<p>• ${escapeHtml(friend.name)}</p>`).join("") : "<p>No followed athletes yet.</p>";
    const groupList = document.getElementById("groupList");
    if (groupList) groupList.innerHTML = socialGroups.length ? socialGroups.map(group => `<div class="day-card"><h4>${escapeHtml(group.name)}</h4><p>${escapeHtml(group.description || "Fitness community")}</p></div>`).join("") : "<p>No fitness groups yet.</p>";
}

async function createChallenge() {
    const name = document.getElementById("challengeName").value.trim();
    if (!name) return alert("Enter a challenge name.");
    await api("/api/challenges", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ name, target: document.getElementById("challengeTarget").value, progress: document.getElementById("challengeProgress").value }) });
    await loadData();
}

function renderChallenges() {
    const container = document.getElementById("challengeList");
    if (!container) return;
    container.innerHTML = challenges.length ? challenges.map(challenge => {
        const progress = Math.max(0, Math.min(100, Number(challenge.progress) || 0));
        return `<div class="achievement-card"><h4>${escapeHtml(challenge.name)}</h4><p>${escapeHtml(challenge.target || "Open challenge")}</p><div class="progress-bar"><div style="width:${progress}%"></div></div><small>${progress}% complete</small></div>`;
    }).join("") : "<p>No community challenges yet.</p>";
}

const muscleExercises = {
    Chest: ["Bench Press", "Incline Dumbbell Press", "Push-Up"],
    Shoulders: ["Overhead Press", "Lateral Raise", "Front Raise"],
    Back: ["Pull-Up", "Barbell Row", "Lat Pulldown"],
    Arms: ["Barbell Curl", "Hammer Curl", "Triceps Extension"],
    Legs: ["Squat", "Leg Press", "Romanian Deadlift"],
    Core: ["Plank", "Dead Bug", "Cable Crunch"]
};

function selectMuscle(name) {
    document.querySelectorAll(".muscle-chip, .anatomy-region").forEach(element => element.classList.remove("selected"));
    document.querySelectorAll(`[data-muscle="${name}"]`).forEach(element => element.classList.add("selected"));
    document.getElementById("muscleTitle").textContent = `${name} exercises`;
    const pastWeek = new Date();
    pastWeek.setDate(pastWeek.getDate() - 7);
    const exerciseNames = {
        Chest: ["bench", "chest", "push-up", "push up", "fly"],
        Shoulders: ["shoulder", "overhead", "lateral raise"],
        Back: ["back", "row", "pull-up", "pull up", "lat pulldown"],
        Arms: ["bicep", "tricep", "curl", "arm"],
        Legs: ["leg", "squat", "lunge", "deadlift"],
        Core: ["core", "plank", "crunch", "ab"]
    };
    const sessions = workouts.filter(item => {
        const loggedAt = new Date(String(item.logged_at || "").replace(" ", "T"));
        return loggedAt >= pastWeek && exerciseNames[name].some(term => item.name.toLowerCase().includes(term));
    }).length;
    document.getElementById("muscleExercises").innerHTML =
        `<p><strong>Trained this week:</strong> ${sessions} logged exercise${sessions === 1 ? "" : "s"}</p>` +
        muscleExercises[name].map(exercise => `<p>• ${escapeHtml(exercise)}</p>`).join("");
}

async function saveRecovery() {
    const sleep = Number(document.getElementById("recoverySleep").value);
    const soreness = Number(document.getElementById("recoverySoreness").value);
    const energy = Number(document.getElementById("recoveryEnergy").value);
    const response = await api("/api/recovery", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ sleep, soreness, energy }) });
    const recommendation = response.readiness >= 80 ? "Ready for a normal or intense workout." : response.readiness >= 60 ? "Light-to-moderate training is recommended." : "Prioritize rest, mobility, and easy recovery.";
    document.getElementById("readinessResult").innerHTML = `<h1>${response.readiness}% Ready</h1><p>${recommendation}</p>`;
    await loadData();
}

async function registerMember() {
    const name = document.getElementById("gymMemberName").value.trim();
    if (!name) return alert("Enter a member name.");
    await api("/api/gym/members", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ name, expiry: document.getElementById("gymMembershipExpiry").value }) });
    await loadData();
}

async function addGymRecord() {
    const name = document.getElementById("gymClassName").value.trim();
    if (!name) return alert("Enter a class or equipment name.");
    await api("/api/gym/records", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ name, scheduled_at: document.getElementById("gymClassTime").value, record_type: "Schedule" }) });
    await loadData();
}

function renderGym() {
    const members = document.getElementById("gymMembers");
    if (members) members.innerHTML = gymMembers.length ? gymMembers.map(member => `<p>• ${escapeHtml(member.name)}${member.expiry ? ` — expires ${escapeHtml(member.expiry)}` : ""}</p>`).join("") : "<p>No registered members.</p>";
    const records = document.getElementById("gymRecords");
    if (records) records.innerHTML = gymRecords.length ? gymRecords.map(record => `<p>• ${escapeHtml(record.name)}${record.scheduled_at ? ` — ${escapeHtml(record.scheduled_at)}` : ""}</p>`).join("") : "<p>No classes or equipment records.</p>";
}

const roadmapPhases = [
    ["Phase 1", "Dashboard, accounts, database, workout builder"],
    ["Phase 2", "Nutrition, food scanner, meal planner"],
    ["Phase 3", "AI coach, exercise library, muscle map"],
    ["Phase 4", "Body progress, analytics, recovery"],
    ["Phase 5", "Challenges, social network"],
    ["Phase 6", "Gym management and advanced features"]
];

function renderRoadmap() {
    const container = document.getElementById("roadmapList");
    if (!container) return;
    container.innerHTML = roadmapPhases.map(([phase, systems], index) =>
        `<article class="roadmap-card" style="animation-delay:${index * 70}ms"><h3>${phase}</h3><p>${systems}</p></article>`
    ).join("");
}

function buildPlaylist() {
    const files = Array.from(document.getElementById("musicFiles").files || []);
    const container = document.getElementById("playlist");
    activeAudioUrls.forEach(url => URL.revokeObjectURL(url));
    activeAudioUrls = [];
    container.replaceChildren();
    if (!files.length) {
        container.textContent = "Choose audio files from your device to make a local playlist.";
        return;
    }
    const heading = document.createElement("p");
    heading.textContent = `${document.getElementById("musicMood").value} playlist (${files.length} tracks)`;
    container.appendChild(heading);
    files.forEach(file => {
        const label = document.createElement("p");
        label.textContent = file.name;
        const audio = document.createElement("audio");
        audio.controls = true;
        audio.preload = "metadata";
        const url = URL.createObjectURL(file);
        activeAudioUrls.push(url);
        audio.src = url;
        container.append(label, audio);
    });
}

async function updateGymCrowd() {
    const result = await api("/api/gym/crowd");
    document.getElementById("gymCrowd").textContent = result.active_checkins;
}

async function checkInGym() {
    let clientId = localStorage.getItem("fitnessGymCheckinId");
    if (!clientId) {
        clientId = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        localStorage.setItem("fitnessGymCheckinId", clientId);
    }
    const result = await api("/api/gym/check-in", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ client_id: clientId })
    });
    document.getElementById("gymCrowd").textContent = result.active_checkins;
}

async function checkOutGym() {
    const clientId = localStorage.getItem("fitnessGymCheckinId");
    if (!clientId) return;
    const result = await api(`/api/gym/check-in/${encodeURIComponent(clientId)}`, { method: "DELETE" });
    localStorage.removeItem("fitnessGymCheckinId");
    document.getElementById("gymCrowd").textContent = result.active_checkins;
}

function startVoiceAssistant() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
        document.getElementById("voiceStatus").textContent = "Voice recognition is not supported by this browser. You can still enter sets in Custom Workout Builder.";
        return;
    }
    voiceRecognition = new Recognition();
    voiceRecognition.lang = "en-US";
    voiceRecognition.continuous = true;
    voiceRecognition.interimResults = false;
    voiceRecognition.onresult = event => {
        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
        document.getElementById("voiceStatus").textContent = `Heard: “${transcript}”`;
        if (transcript.includes("next set")) {
            activeSetNumber += 1;
            document.getElementById("voiceStatus").textContent += ` — set ${activeSetNumber} started.`;
        }
        const reps = transcript.match(/(\d+)\s+reps?/);
        const weight = transcript.match(/(?:at|with)\s+(\d+(?:\.\d+)?)\s*(?:kg|kilos?)/);
        if (reps) document.getElementById("exerciseReps").value = reps[1];
        if (weight) document.getElementById("exerciseWeight").value = weight[1];
        if (reps || weight) {
            document.getElementById("voiceStatus").textContent += " — values copied to the workout form; review and save.";
            document.getElementById("custom-workout").scrollIntoView({ behavior: "smooth" });
        }
    };
    voiceRecognition.onerror = event => {
        document.getElementById("voiceStatus").textContent = `Voice assistant error: ${event.error}. Check microphone permission.`;
    };
    voiceRecognition.start();
    document.getElementById("voiceStatus").textContent = "Listening for workout commands...";
}

function stopVoiceAssistant() {
    if (voiceRecognition) voiceRecognition.stop();
    document.getElementById("voiceStatus").textContent = "Voice assistant stopped.";
}

async function startFormCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
        alert("Camera preview requires a secure browser context (localhost or HTTPS).");
        return;
    }
    try {
        currentGymStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        document.getElementById("formCamera").srcObject = currentGymStream;
    } catch (error) {
        alert(`Could not start camera preview: ${error.message}`);
    }
}

function stopFormCamera() {
    if (currentGymStream) currentGymStream.getTracks().forEach(track => track.stop());
    currentGymStream = null;
    document.getElementById("formCamera").srcObject = null;
}

async function identifyEquipment() {
    const file = document.getElementById("equipmentPhoto").files[0];
    const output = document.getElementById("equipmentSuggestions");
    if (!file) return alert("Choose an equipment photo first.");
    output.textContent = "Identifying equipment...";
    try {
        const form = new FormData();
        form.append("image", file);
        const result = await api("/api/analyze-equipment", { method: "POST", body: form });
        output.replaceChildren();
        const heading = document.createElement("h4");
        heading.textContent = result.equipment_name;
        const notes = document.createElement("p");
        notes.textContent = result.notes;
        const list = document.createElement("ul");
        result.suggested_exercises.forEach(name => {
            const item = document.createElement("li");
            item.textContent = name;
            list.appendChild(item);
        });
        output.append(heading, notes, list);
    } catch (error) {
        output.textContent = error.message;
    }
}

function createRecipeIdeas() {
    const ingredients = document.getElementById("recipeIngredients").value
        .split(",").map(item => item.trim()).filter(Boolean);
    const output = document.getElementById("recipeIdeas");
    if (ingredients.length < 2) {
        output.textContent = "Enter at least two ingredients for recipe ideas.";
        return;
    }
    const base = ingredients.slice(0, 4).join(", ");
    const ideas = [
        `Quick bowl with ${base}`,
        `Pan sauté of ${base} with herbs and spices`,
        `Balanced ${ingredients[0]} plate with ${ingredients.slice(1).join(" and ")}`
    ];
    output.replaceChildren();
    ideas.forEach(idea => {
        const paragraph = document.createElement("p");
        paragraph.textContent = idea;
        output.appendChild(paragraph);
    });
}

function generateShoppingList() {
    const unique = new Set();
    meals.forEach(meal => (meal.foods || "").split(/[,;]/).forEach(item => {
        const ingredient = item.trim();
        if (ingredient) unique.add(ingredient);
    }));
    const list = document.getElementById("shoppingList");
    list.replaceChildren();
    if (!unique.size) {
        list.textContent = "Add ingredients to planned meals first.";
        return;
    }
    Array.from(unique).sort().forEach(ingredient => {
        const item = document.createElement("li");
        item.textContent = ingredient;
        list.appendChild(item);
    });
}

function calculateBudget() {
    const weeklyMeals = Number(document.getElementById("mealBudget").value) || 0;
    const weeklySupplements = Number(document.getElementById("supplementBudget").value) || 0;
    const weekly = weeklyMeals + weeklySupplements;
    document.getElementById("budgetEstimate").textContent = `Estimated total: ${weekly.toFixed(2)} per week and ${(weekly * 4.33).toFixed(2)} per month.`;
}

function createTravelWorkout() {
    const minutes = Number(document.getElementById("travelMinutes").value);
    const rounds = Math.max(2, Math.floor(minutes / 5));
    const moves = ["Bodyweight squats", "Incline or floor push-ups", "Reverse lunges", "Glute bridges", "Plank"];
    document.getElementById("travelWorkout").innerHTML = `<p>${rounds} rounds · ${minutes} minutes</p><p>${moves.join(" → ")}</p><small>Adjust range and pace to your ability; stop if you feel pain.</small>`;
}

function suggestAlternatives() {
    const alternatives = {
        knee: ["Upper-body strength work", "Gentle hip hinge only if comfortable", "Seated upper-body options"],
        shoulder: ["Walking or easy cycling", "Lower-body movements that do not load the shoulder", "Pain-free range mobility"],
        back: ["Walking if comfortable", "Supported seated upper-body work", "Gentle mobility within a pain-free range"]
    };
    const area = document.getElementById("injuryArea").value;
    const output = document.getElementById("injurySuggestions");
    output.replaceChildren();
    alternatives[area].forEach(suggestion => {
        const paragraph = document.createElement("p");
        paragraph.textContent = `• ${suggestion}`;
        output.appendChild(paragraph);
    });
}

function loadSettingsForm() {
    const profile = settings.profile || {};
    const targets = settings.targets || {};
    document.getElementById("profileName").value = profile.name || "Ahmed Refaat";
    document.getElementById("profileGoal").value = profile.goal || "Build muscle";
    document.getElementById("profileLevel").value = profile.level || "Intermediate";
    document.getElementById("targetCalories").value = targets.calories || 2500;
    document.getElementById("targetProtein").value = targets.protein || 150;
    document.getElementById("targetCarbs").value = targets.carbs || 250;
    document.getElementById("targetFat").value = targets.fat || 70;
    document.getElementById("targetWater").value = targets.water || 2500;
    document.getElementById("targetWeight").value = targets.weight || 70;
}

async function saveSettings() {
    const profile = { name: document.getElementById("profileName").value, goal: document.getElementById("profileGoal").value, level: document.getElementById("profileLevel").value };
    const targets = { calories: Number(document.getElementById("targetCalories").value), protein: Number(document.getElementById("targetProtein").value), carbs: Number(document.getElementById("targetCarbs").value), fat: Number(document.getElementById("targetFat").value), water: Number(document.getElementById("targetWater").value), weight: Number(document.getElementById("targetWeight").value) };
    await api("/api/settings", { method: "PUT", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ profile, targets }) });
    await loadData();
}

function syncNavigationFromHash() {
    const hash = window.location.hash || "#dashboard";
    const activeLink = document.querySelector(`.sidebar nav a[href="${hash}"]`);
    if (!activeLink) return;

    document.querySelectorAll(".sidebar nav a").forEach(item => item.classList.remove("active"));
    activeLink.classList.add("active");
    document.getElementById("pageTitle").textContent =
        activeLink.textContent.replace(/[^\p{L}\p{N}& /]/gu, "").trim();
}

document.querySelectorAll(".sidebar nav a").forEach(link => {
    link.addEventListener("click", () => {
        window.requestAnimationFrame(syncNavigationFromHash);
    });
});

window.addEventListener("hashchange", syncNavigationFromHash);
window.addEventListener("load", syncNavigationFromHash);

loadData();
