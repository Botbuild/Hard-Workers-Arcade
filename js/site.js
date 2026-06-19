const STORAGE_KEY = "hardWorkersArcade:v2";
const todayKey = () => new Date().toISOString().slice(0, 10);

const rewardCatalog = [
  { name: "Laundry Legend Badge", rarity: "Common", type: "Badge", icon: "LL", coins: 8, tickets: 10, xp: 25 },
  { name: "Errand Sprint Tickets", rarity: "Common", type: "Tickets", icon: "ET", coins: 6, tickets: 18, xp: 25 },
  { name: "Tiny Trophy", rarity: "Common", type: "Trophy", icon: "TT", coins: 10, tickets: 8, xp: 25 },
  { name: "Focus Coin Stack", rarity: "Common", type: "Coins", icon: "FC", coins: 18, tickets: 4, xp: 25 },
  { name: "Inbox Crusher Pin", rarity: "Rare", type: "Badge", icon: "IC", coins: 26, tickets: 24, xp: 45 },
  { name: "Golden Mop Cup", rarity: "Rare", type: "Trophy", icon: "GM", coins: 30, tickets: 18, xp: 45 },
  { name: "Claw Champion Charm", rarity: "Epic", type: "Collectible", icon: "CC", coins: 52, tickets: 38, xp: 70 },
  { name: "Neon Checklist Relic", rarity: "Epic", type: "Collectible", icon: "NR", coins: 60, tickets: 44, xp: 75 },
  { name: "Legendary Done Dragon", rarity: "Legendary", type: "Achievement", icon: "LD", coins: 120, tickets: 100, xp: 130 },
  { name: "Cabinet Crown", rarity: "Legendary", type: "Achievement", icon: "CW", coins: 140, tickets: 90, xp: 140 }
];

const rarityWeights = {
  Common: 64,
  Rare: 24,
  Epic: 10,
  Legendary: 2
};

const starterTasks = [
  { text: "Clear one surface", category: "Home" },
  { text: "Reply to one waiting message", category: "Admin" },
  { text: "Take out trash or recycling", category: "Chore" },
  { text: "Put away five things", category: "Reset" }
];

let state = loadState();
let activeFilter = "all";
let pickedTaskId = null;
let audioContext;

const elements = {
  taskForm: document.querySelector("#taskForm"),
  taskInput: document.querySelector("#taskInput"),
  categoryInput: document.querySelector("#categoryInput"),
  taskList: document.querySelector("#taskList"),
  taskTemplate: document.querySelector("#taskTemplate"),
  rewardTemplate: document.querySelector("#rewardTemplate"),
  collectionGrid: document.querySelector("#collectionGrid"),
  pickTaskBtn: document.querySelector("#pickTaskBtn"),
  completePickedBtn: document.querySelector("#completePickedBtn"),
  selectedTaskText: document.querySelector("#selectedTaskText"),
  selectedTaskMeta: document.querySelector("#selectedTaskMeta"),
  machineStatus: document.querySelector("#machineStatus"),
  capsule: document.querySelector("#capsule"),
  rewardName: document.querySelector("#rewardName"),
  rewardRarity: document.querySelector("#rewardRarity"),
  clawStage: document.querySelector("#clawStage"),
  coinField: document.querySelector("#coinField"),
  openCount: document.querySelector("#openCount"),
  completedCount: document.querySelector("#completedCount"),
  coinCount: document.querySelector("#coinCount"),
  ticketCount: document.querySelector("#ticketCount"),
  levelValue: document.querySelector("#levelValue"),
  streakValue: document.querySelector("#streakValue"),
  xpLabel: document.querySelector("#xpLabel"),
  xpFill: document.querySelector("#xpFill"),
  totalXpStat: document.querySelector("#totalXpStat"),
  bestStreakStat: document.querySelector("#bestStreakStat"),
  rewardStat: document.querySelector("#rewardStat"),
  completionRateStat: document.querySelector("#completionRateStat")
};

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return normalizeState(JSON.parse(saved));
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  return normalizeState({
    tasks: starterTasks.map((task) => createTask(task.text, task.category)),
    rewards: [],
    stats: {
      xp: 0,
      coins: 0,
      tickets: 0,
      currentStreak: 0,
      bestStreak: 0,
      lastCompletionDate: "",
      totalCompleted: 0
    }
  });
}

function normalizeState(nextState) {
  return {
    tasks: Array.isArray(nextState.tasks) ? nextState.tasks : [],
    rewards: Array.isArray(nextState.rewards) ? nextState.rewards : [],
    stats: {
      xp: Number(nextState.stats?.xp) || 0,
      coins: Number(nextState.stats?.coins) || 0,
      tickets: Number(nextState.stats?.tickets) || 0,
      currentStreak: Number(nextState.stats?.currentStreak) || 0,
      bestStreak: Number(nextState.stats?.bestStreak) || 0,
      lastCompletionDate: nextState.stats?.lastCompletionDate || "",
      totalCompleted: Number(nextState.stats?.totalCompleted) || 0
    }
  };
}

function createTask(text, category = "") {
  return {
    id: crypto.randomUUID(),
    text: text.trim(),
    category: category.trim(),
    completed: false,
    createdAt: Date.now(),
    completedAt: null
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getLevelInfo(xp = state.stats.xp) {
  const level = Math.floor(Math.sqrt(xp / 120)) + 1;
  const currentLevelStart = Math.pow(level - 1, 2) * 120;
  const nextLevelStart = Math.pow(level, 2) * 120;
  const progress = xp - currentLevelStart;
  const needed = nextLevelStart - currentLevelStart;
  return { level, progress, needed, percent: Math.min(100, (progress / needed) * 100) };
}

function render() {
  renderTasks();
  renderCollection();
  renderStats();
}

function renderTasks() {
  const filteredTasks = state.tasks.filter((task) => {
    if (activeFilter === "open") return !task.completed;
    if (activeFilter === "completed") return task.completed;
    return true;
  });

  elements.taskList.innerHTML = "";

  if (!filteredTasks.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = activeFilter === "completed" ? "No cleared missions yet." : "The queue is empty.";
    elements.taskList.append(empty);
    return;
  }

  for (const task of filteredTasks) {
    const item = elements.taskTemplate.content.firstElementChild.cloneNode(true);
    item.dataset.id = task.id;
    item.classList.toggle("completed", task.completed);
    item.classList.toggle("picked", task.id === pickedTaskId);
    const checkbox = item.querySelector(".task-check");
    checkbox.checked = task.completed;
    item.querySelector(".task-name").textContent = task.text;
    item.querySelector(".task-category").textContent = task.category || "General";
    elements.taskList.append(item);
  }
}

function renderCollection() {
  elements.collectionGrid.innerHTML = "";

  if (!state.rewards.length) {
    const empty = document.createElement("div");
    empty.className = "collection-empty";
    empty.textContent = "Prize slots waiting for your first clear.";
    elements.collectionGrid.append(empty);
    return;
  }

  for (const reward of state.rewards.slice().reverse()) {
    const card = elements.rewardTemplate.content.firstElementChild.cloneNode(true);
    card.classList.add(reward.rarity.toLowerCase());
    card.querySelector(".reward-icon").textContent = reward.icon;
    card.querySelector("h3").textContent = reward.name;
    card.querySelector("span").textContent = `${reward.rarity} ${reward.type}`;
    elements.collectionGrid.append(card);
  }
}

function renderStats() {
  const openTasks = state.tasks.filter((task) => !task.completed).length;
  const completedTasks = state.tasks.filter((task) => task.completed).length;
  const totalTasks = state.tasks.length || 1;
  const levelInfo = getLevelInfo();

  elements.openCount.textContent = openTasks;
  elements.completedCount.textContent = completedTasks;
  elements.coinCount.textContent = state.stats.coins;
  elements.ticketCount.textContent = state.stats.tickets;
  elements.levelValue.textContent = levelInfo.level;
  elements.streakValue.textContent = state.stats.currentStreak;
  elements.xpLabel.textContent = `${levelInfo.progress} / ${levelInfo.needed} XP`;
  elements.xpFill.style.width = `${levelInfo.percent}%`;
  elements.totalXpStat.textContent = state.stats.xp;
  elements.bestStreakStat.textContent = state.stats.bestStreak;
  elements.rewardStat.textContent = state.rewards.length;
  elements.completionRateStat.textContent = `${Math.round((completedTasks / totalTasks) * 100)}%`;
}

function addTask(event) {
  event.preventDefault();
  const text = elements.taskInput.value.trim();
  if (!text) return;

  state.tasks.unshift(createTask(text, elements.categoryInput.value));
  elements.taskForm.reset();
  activeFilter = "all";
  setActiveFilterButton();
  saveState();
  render();
  pulseText("Task loaded", text, "Token accepted");
  playTone([220, 330, 440], "square", 0.045);
}

function setActiveFilterButton() {
  for (const button of document.querySelectorAll(".filter-chip")) {
    button.classList.toggle("active", button.dataset.filter === activeFilter);
  }
}

function handleTaskClick(event) {
  const item = event.target.closest(".task-item");
  if (!item) return;
  const task = state.tasks.find((entry) => entry.id === item.dataset.id);
  if (!task) return;

  if (event.target.matches(".task-check")) {
    setTaskCompleted(task.id, event.target.checked);
    return;
  }

  if (event.target.closest(".delete-task")) {
    deleteTask(task.id);
    return;
  }

  if (event.target.closest(".edit-task")) {
    editTask(task.id);
  }
}

function editTask(taskId) {
  const task = state.tasks.find((entry) => entry.id === taskId);
  if (!task) return;

  const nextText = window.prompt("Edit task", task.text);
  if (nextText === null || !nextText.trim()) return;
  const nextCategory = window.prompt("Edit category", task.category || "General");
  task.text = nextText.trim();
  task.category = (nextCategory || "").trim();
  saveState();
  render();
}

function deleteTask(taskId) {
  state.tasks = state.tasks.filter((task) => task.id !== taskId);
  if (pickedTaskId === taskId) pickedTaskId = null;
  saveState();
  render();
  pulseText("Deleted", "Task removed", "Queue updated");
}

function setTaskCompleted(taskId, completed) {
  const task = state.tasks.find((entry) => entry.id === taskId);
  if (!task || task.completed === completed) return;

  task.completed = completed;
  task.completedAt = completed ? Date.now() : null;

  if (completed) {
    awardCompletion(task);
  } else {
    pickedTaskId = pickedTaskId === taskId ? null : pickedTaskId;
  }

  saveState();
  render();
}

function pickTask() {
  const openTasks = state.tasks.filter((task) => !task.completed);
  if (!openTasks.length) {
    pulseText("No missions", "Load a task", "Queue empty");
    playTone([150, 110], "sawtooth", 0.08);
    return;
  }

  elements.pickTaskBtn.disabled = true;
  elements.completePickedBtn.disabled = true;
  elements.selectedTaskText.classList.add("scrambling");
  elements.machineStatus.textContent = "Shuffling";
  playTone([196, 247, 294, 392], "square", 0.05);

  let tick = 0;
  const spin = window.setInterval(() => {
    const preview = openTasks[Math.floor(Math.random() * openTasks.length)];
    elements.selectedTaskText.textContent = preview.text;
    elements.selectedTaskMeta.textContent = preview.category || "General";
    tick += 1;
    if (tick > 16) {
      window.clearInterval(spin);
      const chosen = openTasks[Math.floor(Math.random() * openTasks.length)];
      pickedTaskId = chosen.id;
      elements.selectedTaskText.classList.remove("scrambling");
      pulseText("Mission locked", chosen.text, chosen.category || "General");
      elements.completePickedBtn.disabled = false;
      elements.pickTaskBtn.disabled = false;
      playTone([392, 523, 659], "triangle", 0.08);
      renderTasks();
    }
  }, 85);
}

function completePickedTask() {
  if (!pickedTaskId) {
    pickTask();
    return;
  }
  const task = state.tasks.find((entry) => entry.id === pickedTaskId && !entry.completed);
  if (!task) {
    pickedTaskId = null;
    renderTasks();
    return;
  }
  setTaskCompleted(task.id, true);
}

function awardCompletion(task) {
  const reward = rollReward();
  const bonus = streakBonus();
  const rewardInstance = {
    ...reward,
    id: crypto.randomUUID(),
    taskText: task.text,
    unlockedAt: Date.now()
  };

  state.rewards.push(rewardInstance);
  state.stats.xp += reward.xp + bonus;
  state.stats.coins += reward.coins;
  state.stats.tickets += reward.tickets;
  state.stats.totalCompleted += 1;
  pickedTaskId = null;

  revealReward(rewardInstance, bonus);
}

function streakBonus() {
  const today = todayKey();
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  if (state.stats.lastCompletionDate === today) {
    state.stats.currentStreak += 1;
  } else if (state.stats.lastCompletionDate === yesterday) {
    state.stats.currentStreak += 1;
  } else {
    state.stats.currentStreak = 1;
  }

  state.stats.lastCompletionDate = today;
  state.stats.bestStreak = Math.max(state.stats.bestStreak, state.stats.currentStreak);
  return Math.min(60, state.stats.currentStreak * 5);
}

function rollReward() {
  const rarity = rollRarity();
  const pool = rewardCatalog.filter((reward) => reward.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)];
}

function rollRarity() {
  const total = Object.values(rarityWeights).reduce((sum, value) => sum + value, 0);
  let roll = Math.random() * total;

  for (const [rarity, weight] of Object.entries(rarityWeights)) {
    roll -= weight;
    if (roll <= 0) return rarity;
  }

  return "Common";
}

function revealReward(reward, bonus) {
  elements.capsule.className = `capsule ${reward.rarity.toLowerCase()} bursting`;
  elements.rewardName.textContent = reward.name;
  elements.rewardRarity.textContent = `${reward.rarity} +${reward.xp + bonus} XP`;
  elements.clawStage.classList.add("paying-out");
  pulseText("Reward unlocked", reward.name, reward.rarity);
  launchParticles(reward.rarity);
  playTone([262, 330, 392, 523, 659], "triangle", 0.06);

  window.setTimeout(() => {
    elements.capsule.classList.remove("bursting");
    elements.clawStage.classList.remove("paying-out");
  }, 1200);
}

function pulseText(status, taskText, meta) {
  elements.machineStatus.textContent = status;
  elements.selectedTaskText.textContent = taskText;
  elements.selectedTaskMeta.textContent = meta;
}

function launchParticles(rarity = "Common") {
  const colors = {
    Common: ["#ffe14f", "#72ff6a", "#36f6ff"],
    Rare: ["#36f6ff", "#8d5cff", "#fff7d8"],
    Epic: ["#ff3da6", "#8d5cff", "#36f6ff"],
    Legendary: ["#ffe14f", "#ff8a36", "#ff3da6"]
  };

  for (let i = 0; i < 34; i += 1) {
    const particle = document.createElement("span");
    particle.className = "particle";
    particle.style.setProperty("--x", `${Math.random() * 100}vw`);
    particle.style.setProperty("--drift", `${(Math.random() - 0.5) * 220}px`);
    particle.style.setProperty("--delay", `${Math.random() * 0.24}s`);
    particle.style.background = colors[rarity][i % colors[rarity].length];
    elements.coinField.append(particle);
    window.setTimeout(() => particle.remove(), 1800);
  }
}

function playTone(notes, wave = "square", duration = 0.06) {
  if (!window.AudioContext && !window.webkitAudioContext) return;
  audioContext ||= new (window.AudioContext || window.webkitAudioContext)();

  notes.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, audioContext.currentTime + index * duration);
    gain.gain.exponentialRampToValueAtTime(0.08, audioContext.currentTime + index * duration + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + index * duration + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(audioContext.currentTime + index * duration);
    oscillator.stop(audioContext.currentTime + index * duration + duration + 0.02);
  });
}

elements.taskForm.addEventListener("submit", addTask);
elements.taskList.addEventListener("click", handleTaskClick);
elements.pickTaskBtn.addEventListener("click", pickTask);
elements.completePickedBtn.addEventListener("click", completePickedTask);

for (const button of document.querySelectorAll(".filter-chip")) {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    setActiveFilterButton();
    renderTasks();
  });
}

elements.completePickedBtn.disabled = true;
render();
