// Konfigurasi MQTT — PASTIKAN USERNAME & PASSWORD SESUAI SHIFTR.IO ANDA
const mqttServer = "projecthome.cloud.shiftr.io";
const mqttPort = 443; // ✅ WSS PORT UNTUK WEBSITE (BROWSER)
const mqttUsername = "projecthome"; // GANTI DENGAN USERNAME ANDA
const mqttPassword = "smart"; // GANTI DENGAN PASSWORD ANDA — HAPUS SPASI!

const clientId = "web-client-" + Math.random().toString(36).substr(2, 9);

const client = mqtt.connect(`wss://${mqttServer}:${mqttPort}`, {
  username: mqttUsername,
  password: mqttPassword,
  clientId: clientId,
  clean: true,
  connectTimeout: 4000,
  reconnectPeriod: 1000,
});

// Topik MQTT
const topics = [
  "lamp/living",
  "lamp/bedroom",
  "lamp/kitchen",
  "lamp/bathroom",
  "fan/status",
  "door/lock",
  "sensor/temperature",
  "sensor/humidity",
];

// DOM Elements
const tempEl = document.getElementById("temp");
const humidityEl = document.getElementById("humidity");
const doorStatusEl = document.getElementById("door-status");
const doorIconEl = document.getElementById("door-icon");
const fanImg = document.getElementById("fan-img");
const fanStatusEl = document.getElementById("fan-status");

// Lampu
const lampItems = document.querySelectorAll(".lamp-item");

// Fan
const btnFanOn = document.querySelector(".btn-fan-on");
const btnFanOff = document.querySelector(".btn-fan-off");

// Door Lock
const btnLock = document.querySelector(".btn-lock");
const btnUnlock = document.querySelector(".btn-unlock");

// Event Handler: Lampu
function handleLampControl(lampId, state) {
  client.publish(`lamp/${lampId}`, state);
  updateLampImage(lampId, state);
}

function updateLampImage(lampId, state) {
  const img = document.getElementById(`lamp-${lampId}`);
  if (state === "ON") {
    img.src = "img/led-on.png";
    img.style.filter = "brightness(1.2)";
  } else {
    img.src = "img/led-off.png";
    img.style.filter = "none";
  }
}

// Event Handler: Fan
function handleFanControl(state) {
  client.publish("fan/status", state);
  if (state === "ON") {
    fanImg.classList.add("fan-spin");
    fanStatusEl.textContent = "🌀 On";
    fanStatusEl.style.color = "#2ecc71";
  } else {
    fanImg.classList.remove("fan-spin");
    fanStatusEl.textContent = "💤 Off";
    fanStatusEl.style.color = "#e74c3c";
  }
}

// Event Handler: Door Lock (Servo)
function updateDoorStatus(isLocked) {
  if (isLocked) {
    doorStatusEl.textContent = "🔒 Door Locked";
    doorStatusEl.style.color = "#e74c3c";
    doorIconEl.className = "fas fa-door-closed device-icon";
    doorIconEl.classList.remove("lock-icon-spin");
  } else {
    doorStatusEl.textContent = "🔓 Door Unlocked";
    doorStatusEl.style.color = "#2ecc71";
    doorIconEl.className = "fas fa-door-open device-icon";
    doorIconEl.classList.add("lock-icon-spin");
  }
}

// MQTT Events
client.on("connect", () => {
  console.log("✅ Connected to MQTT Broker!");
  topics.forEach((topic) => client.subscribe(topic));
});

client.on("message", (topic, message) => {
  const msg = message.toString();

  // Update sensor
  if (topic === "sensor/temperature") {
    tempEl.textContent = msg;
  }
  if (topic === "sensor/humidity") {
    humidityEl.textContent = msg;
  }

  // Update door lock (servo)
  if (topic === "door/lock") {
    updateDoorStatus(msg === "LOCK");
  }

  // Update lamp status
  if (topic.startsWith("lamp/")) {
    const lampId = topic.split("/")[1];
    const lampItem = document.querySelector(
      `.lamp-item[data-lamp="${lampId}"]`
    );
    if (msg === "ON") {
      updateLampImage(lampId, "ON");
    } else {
      updateLampImage(lampId, "OFF");
    }
  }

  // Update fan status
  if (topic === "fan/status") {
    if (msg === "ON") {
      fanImg.classList.add("fan-spin");
      fanStatusEl.textContent = "🌀 On";
      fanStatusEl.style.color = "#2ecc71";
    } else {
      fanImg.classList.remove("fan-spin");
      fanStatusEl.textContent = "💤 Off";
      fanStatusEl.style.color = "#e74c3c";
    }
  }
});

// Tombol Lampu
lampItems.forEach((item) => {
  const lampId = item.dataset.lamp;
  const btnOn = item.querySelector(".btn-on");
  const btnOff = item.querySelector(".btn-off");

  btnOn.addEventListener("click", () => handleLampControl(lampId, "ON"));
  btnOff.addEventListener("click", () => handleLampControl(lampId, "OFF"));
});

// Tombol Fan
btnFanOn.addEventListener("click", () => handleFanControl("ON"));
btnFanOff.addEventListener("click", () => handleFanControl("OFF"));

// Tombol Door Lock
btnLock.addEventListener("click", () => {
  console.log("➡️ Sending: door/lock → LOCK");
  client.publish("door/lock", "LOCK");
});

btnUnlock.addEventListener("click", () => {
  console.log("➡️ Sending: door/lock → UNLOCK");
  client.publish("door/lock", "UNLOCK");
});

// Error handling
client.on("error", (err) => {
  console.error("❌ MQTT Error:", err);
  alert(
    "Koneksi MQTT gagal. Cek kembali username/password di script.js dan sketch.ino."
  );
});
