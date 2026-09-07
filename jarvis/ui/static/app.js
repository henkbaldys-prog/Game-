let sessionId = localStorage.getItem("jarvis_session") || null;

async function refreshMeta() {
  const status = await fetch("/api/status").then((r) => r.json());
  document.getElementById("statusText").textContent =
    `${status.online ? "ONLINE" : "OFFLINE"} · ${status.provider}`;
  document.getElementById("agentList").innerHTML = (status.agents || [])
    .map((a) => `<li><strong>${a.label}</strong> · ${a.status}</li>`)
    .join("");

  const tasks = await fetch("/api/tasks").then((r) => r.json());
  document.getElementById("taskList").innerHTML = (tasks.tasks || [])
    .slice(0, 8)
    .map((t) => `<li><strong>${t.status}</strong><br>${escapeHtml(t.goal).slice(0, 80)}</li>`)
    .join("") || "<li>Keine Tasks</li>";

  const events = await fetch("/api/events").then((r) => r.json());
  document.getElementById("eventList").innerHTML = (events.events || [])
    .slice(-10)
    .map((e) => `<li>${escapeHtml(e.type)} — ${escapeHtml(e.message)}</li>`)
    .join("");
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function addBubble(role, text) {
  const el = document.createElement("div");
  el.className = `bubble ${role === "user" ? "user" : "ai"}`;
  el.textContent = text;
  document.getElementById("chat").appendChild(el);
  el.scrollIntoView({ behavior: "smooth", block: "end" });
}

document.getElementById("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("input");
  const message = input.value.trim();
  if (!message) return;
  input.value = "";
  addBubble("user", message);
  addBubble("ai", "…");
  const pending = document.querySelector(".bubble.ai:last-child");
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, session_id: sessionId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Chat failed");
    sessionId = data.session_id;
    localStorage.setItem("jarvis_session", sessionId);
    pending.textContent = data.reply;
    await refreshMeta();
  } catch (err) {
    pending.textContent = `Fehler: ${err.message}`;
  }
});

refreshMeta();
setInterval(refreshMeta, 8000);
addBubble("ai", "Hallo. Ich bin Jarvis. Wie kann ich helfen?");
