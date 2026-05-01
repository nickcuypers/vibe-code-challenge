const storageKey = "meeting-decision-logger-state";

const state = loadState();

const decisionForm = document.querySelector("#decisionForm");
const questionForm = document.querySelector("#questionForm");
const decisionList = document.querySelector("#decisionList");
const questionList = document.querySelector("#questionList");
const summaryOutput = document.querySelector("#summaryOutput");
const decisionCount = document.querySelector("#decisionCount");
const questionCount = document.querySelector("#questionCount");
const meetingStats = document.querySelector("#meetingStats");
const copySummaryButton = document.querySelector("#copySummaryButton");
const clearAllButton = document.querySelector("#clearAllButton");

decisionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(decisionForm);
  const decision = {
    id: createId(),
    text: cleanValue(formData.get("decisionText")),
    owner: cleanValue(formData.get("decisionOwner")),
    dueDate: cleanValue(formData.get("decisionDueDate")),
    notes: cleanValue(formData.get("decisionNotes")),
    createdAt: new Date().toISOString()
  };

  if (!decision.text || !decision.owner || !decision.dueDate) return;

  state.decisions.unshift(decision);
  decisionForm.reset();
  persistAndRender();
});

questionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(questionForm);
  const question = {
    id: createId(),
    text: cleanValue(formData.get("questionText")),
    owner: cleanValue(formData.get("questionOwner")) || "Unassigned",
    createdAt: new Date().toISOString()
  };

  if (!question.text) return;

  state.questions.unshift(question);
  questionForm.reset();
  persistAndRender();
});

copySummaryButton.addEventListener("click", async () => {
  const summary = summaryOutput.textContent.trim();
  if (!summary || summary.startsWith("Add a decision")) return;

  await copyText(summary);
  copySummaryButton.textContent = "Copied";
  window.setTimeout(() => {
    copySummaryButton.textContent = "Copy summary";
  }, 1400);
});

clearAllButton.addEventListener("click", () => {
  if (!state.decisions.length && !state.questions.length) return;
  const confirmed = window.confirm("Clear all logged decisions and unresolved questions?");
  if (!confirmed) return;

  state.decisions = [];
  state.questions = [];
  persistAndRender();
});

function loadState() {
  const fallback = { decisions: [], questions: [] };
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (!stored || !Array.isArray(stored.decisions) || !Array.isArray(stored.questions)) {
      return fallback;
    }
    return stored;
  } catch {
    return fallback;
  }
}

function cleanValue(value) {
  return String(value || "").trim();
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const scratchpad = document.createElement("textarea");
  scratchpad.value = text;
  scratchpad.setAttribute("readonly", "");
  scratchpad.style.position = "fixed";
  scratchpad.style.top = "-999px";
  document.body.append(scratchpad);
  scratchpad.select();
  document.execCommand("copy");
  scratchpad.remove();
}

function persistAndRender() {
  localStorage.setItem(storageKey, JSON.stringify(state));
  render();
}

function render() {
  decisionCount.textContent = state.decisions.length;
  questionCount.textContent = state.questions.length;
  meetingStats.textContent = `${state.decisions.length} decisions, ${state.questions.length} questions`;

  renderDecisions();
  renderQuestions();
  renderSummary();
}

function renderDecisions() {
  decisionList.innerHTML = "";

  if (!state.decisions.length) {
    decisionList.append(createEmptyState("No decisions captured yet."));
    return;
  }

  state.decisions.forEach((decision) => {
    const item = document.createElement("li");
    item.className = "log-item decision";
    item.innerHTML = `
      <div>
        <p class="item-title"></p>
        <div class="item-meta">
          <span>Owner: ${escapeHtml(decision.owner)}</span>
          <span>Due: ${formatDate(decision.dueDate)}</span>
        </div>
        ${decision.notes ? `<p class="item-note">${escapeHtml(decision.notes)}</p>` : ""}
      </div>
      <button class="remove-button" type="button" aria-label="Remove decision">&times;</button>
    `;
    item.querySelector(".item-title").textContent = decision.text;
    item.querySelector(".remove-button").addEventListener("click", () => removeItem("decisions", decision.id));
    decisionList.append(item);
  });
}

function renderQuestions() {
  questionList.innerHTML = "";

  if (!state.questions.length) {
    questionList.append(createEmptyState("No unresolved questions logged."));
    return;
  }

  state.questions.forEach((question) => {
    const item = document.createElement("li");
    item.className = "log-item question";
    item.innerHTML = `
      <div>
        <p class="item-title"></p>
        <div class="item-meta">
          <span>Owner: ${escapeHtml(question.owner)}</span>
        </div>
      </div>
      <button class="remove-button" type="button" aria-label="Remove unresolved question">&times;</button>
    `;
    item.querySelector(".item-title").textContent = question.text;
    item.querySelector(".remove-button").addEventListener("click", () => removeItem("questions", question.id));
    questionList.append(item);
  });
}

function renderSummary() {
  if (!state.decisions.length && !state.questions.length) {
    summaryOutput.textContent = "Add a decision or unresolved question to generate a follow-up summary.";
    return;
  }

  const lines = ["Follow-up summary", ""];

  if (state.decisions.length) {
    lines.push("Decisions");
    state.decisions.forEach((decision) => {
      lines.push(`- ${decision.text} Owner: ${decision.owner}. Due: ${formatDate(decision.dueDate)}.`);
      if (decision.notes) {
        lines.push(`  Context: ${decision.notes}`);
      }
    });
    lines.push("");
  }

  if (state.questions.length) {
    lines.push("Unresolved questions");
    state.questions.forEach((question) => {
      lines.push(`- ${question.text} Owner: ${question.owner}.`);
    });
    lines.push("");
  }

  lines.push(
    `Next follow-up: ${state.decisions.length} decision${state.decisions.length === 1 ? "" : "s"} need owner follow-through and ${state.questions.length} unresolved question${state.questions.length === 1 ? "" : "s"} need an answer.`
  );

  summaryOutput.textContent = lines.join("\n").trim();
}

function createEmptyState(message) {
  const item = document.createElement("li");
  item.className = "empty-state";
  item.textContent = message;
  return item;
}

function removeItem(collectionName, id) {
  state[collectionName] = state[collectionName].filter((item) => item.id !== id);
  persistAndRender();
}

function formatDate(value) {
  if (!value) return "No due date";
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

render();
