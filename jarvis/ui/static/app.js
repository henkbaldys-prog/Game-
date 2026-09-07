let sessionId = localStorage.getItem("jarvis_session") || null;
let listening = false;
let recognition = null;

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

async function refreshMeta() {
  const status = await fetch("/api/status").then((r) => r.json());
  document.getElementById("statusText").textContent =
    `${status.online ? "ONLINE" : "OFFLINE"} · ${status.provider} · ${status.cost || "€0"}`;
  document.getElementById("computerHint").textContent =
    `Computer: ${status.computer_control?.available ? "bereit (voller PC-Zugriff)" : "ohne Display hier — lokal auf deinem PC voll"}`;

  document.getElementById("agentList").innerHTML = (status.agents || [])
    .map((a) => `<li><strong>${a.label}</strong> · ready</li>`)
    .join("");

  const tools = await fetch("/api/tools").then((r) => r.json()).catch(() => ({ tools: status.tools || [] }));
  document.getElementById("toolList").innerHTML = (tools.tools || status.tools || [])
    .slice(0, 16)
    .map((t) => `<li><strong>${t.name}</strong> · ${t.risk}</li>`)
    .join("");

  const approvals = status.approvals_pending || [];
  document.getElementById("approvalList").innerHTML = approvals.length
    ? approvals
        .map(
          (a) => `<li><strong>${a.action}</strong> (${a.risk})<br>${escapeHtml(a.detail).slice(0, 80)}
          <br><button class="approve" data-id="${a.id}">Allow</button>
          <button class="deny" data-id="${a.id}">Deny</button></li>`
        )
        .join("")
    : "<li>Keine offenen Freigaben</li>";

  document.querySelectorAll("#approvalList .approve").forEach((btn) => {
    btn.onclick = async () => {
      const res = await fetch("/api/approvals/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request_id: btn.dataset.id }),
      }).then((r) => r.json());
      if (res.replay_result) {
        addBubble(
          "ai",
          res.replay_result.ok
            ? `Freigabe ausgeführt: ${JSON.stringify(res.replay_result).slice(0, 240)}`
            : `Freigabe ok, Ausführung: ${res.replay_result.error || JSON.stringify(res.replay_result).slice(0, 200)}`
        );
      }
      refreshMeta();
    };
  });
  document.querySelectorAll("#approvalList .deny").forEach((btn) => {
    btn.onclick = async () => {
      await fetch("/api/approvals/deny", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request_id: btn.dataset.id }),
      });
      refreshMeta();
    };
  });

  const tasks = await fetch("/api/tasks").then((r) => r.json());
  document.getElementById("taskList").innerHTML = (tasks.tasks || [])
    .slice(0, 6)
    .map((t) => `<li><strong>${t.status}</strong><br>${escapeHtml(t.goal).slice(0, 70)}</li>`)
    .join("") || "<li>Keine Tasks</li>";

  const events = await fetch("/api/events").then((r) => r.json());
  document.getElementById("eventList").innerHTML = (events.events || [])
    .slice(-8)
    .map((e) => `<li>${escapeHtml(e.type)} — ${escapeHtml(e.message)}</li>`)
    .join("");
}

function addBubble(role, text) {
  const el = document.createElement("div");
  el.className = `bubble ${role === "user" ? "user" : "ai"}`;
  el.textContent = text;
  document.getElementById("chat").appendChild(el);
  el.scrollIntoView({ behavior: "smooth", block: "end" });
  return el;
}

async function maybeSpeak(text) {
  if (!document.getElementById("speakToggle").checked) return;
  try {
    const res = await fetch("/api/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.slice(0, 800) }),
    });
    if (!res.ok) return;
    const buf = await res.arrayBuffer();
    const blob = new Blob([buf], { type: "audio/mpeg" });
    const audio = new Audio(URL.createObjectURL(blob));
    audio.play();
  } catch (_) {}
}

async function sendMessage(message) {
  if (!message) return;
  addBubble("user", message);
  const pending = addBubble("ai", "Plane & orchestriere Agenten…");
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
    await maybeSpeak(data.reply);
  } catch (err) {
    pending.textContent = `Fehler: ${err.message}`;
  }
}

document.getElementById("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("input");
  const message = input.value.trim();
  input.value = "";
  await sendMessage(message);
});

function setupMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const btn = document.getElementById("micBtn");
  if (!SR) {
    btn.disabled = true;
    btn.title = "Browser unterstützt keine Spracherkennung";
    return;
  }
  recognition = new SR();
  recognition.lang = "de-DE";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = async (event) => {
    const transcript = event.results[0][0].transcript;
    document.getElementById("input").value = transcript;
    try {
      const wake = await fetch("/api/wake/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      }).then((r) => r.json());
      const cmd = wake.detected && wake.command ? wake.command : transcript;
      document.getElementById("input").value = "";
      await sendMessage(cmd);
    } catch (_) {
      await sendMessage(transcript);
    }
  };
  recognition.onend = () => {
    listening = false;
    btn.classList.remove("listening");
  };
  recognition.onerror = () => {
    listening = false;
    btn.classList.remove("listening");
  };

  btn.addEventListener("click", () => {
    if (listening) {
      recognition.stop();
      return;
    }
    listening = true;
    btn.classList.add("listening");
    recognition.start();
  });
}

setupMic();
refreshMeta();
setInterval(refreshMeta, 6000);
addBubble(
  "ai",
  "Jarvis online — komplett kostenloser Stack (€0). Auf deinem PC: Apps öffnen, tippen, klicken, Screenshot, Dateien, Terminal. Kritische Aktionen brauchen deine Freigabe. Sag „Jarvis …“ oder tippe."
);
