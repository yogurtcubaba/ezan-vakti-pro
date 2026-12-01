// ==========================================
// Ezan Vakti Pro - Diyanet Uyumlu Hesaplama
// ==========================================

const CITIES = [
  { name: "Silifke, Mersin", lat: 36.3778, lng: 33.9344, tz: 3 },
  { name: "Mersin (Merkez)", lat: 36.8121, lng: 34.6415, tz: 3 },
  { name: "İstanbul", lat: 41.0082, lng: 28.9784, tz: 3 },
  { name: "Ankara", lat: 39.9334, lng: 32.8597, tz: 3 },
  { name: "İzmir", lat: 38.4237, lng: 27.1428, tz: 3 },
  { name: "Bursa", lat: 40.1885, lng: 29.0610, tz: 3 },
  { name: "Antalya", lat: 36.8969, lng: 30.7133, tz: 3 },
  { name: "Adana", lat: 37.0000, lng: 35.3213, tz: 3 },
  { name: "Konya", lat: 37.8746, lng: 32.4932, tz: 3 },
  { name: "Gaziantep", lat: 37.0662, lng: 37.3833, tz: 3 },
  { name: "Şanlıurfa", lat: 37.1591, lng: 38.7969, tz: 3 },
  { name: "Kayseri", lat: 38.7205, lng: 35.4826, tz: 3 },
  { name: "Trabzon", lat: 41.0027, lng: 39.7168, tz: 3 },
  { name: "Samsun", lat: 41.2867, lng: 36.3300, tz: 3 },
  { name: "Diyarbakır", lat: 37.9144, lng: 40.2306, tz: 3 },
  { name: "Erzurum", lat: 39.9055, lng: 41.2658, tz: 3 },
  { name: "Eskişehir", lat: 39.7767, lng: 30.5206, tz: 3 },
  { name: "Mekke", lat: 21.4225, lng: 39.8262, tz: 3 },
  { name: "Medine", lat: 24.4672, lng: 39.6024, tz: 3 }
];

const PRAYER_META = [
  { key: "fajr", label: "İmsak" },
  { key: "sunrise", label: "Güneş" },
  { key: "dhuhr", label: "Öğle" },
  { key: "asr", label: "İkindi" },
  { key: "maghrib", label: "Akşam" },
  { key: "isha", label: "Yatsı" }
];

// Astronomik Yardımcı Fonksiyonlar
const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const fixAngle = (a) => a - 360 * Math.floor(a / 360);
const fixHour = (h) => h - 24 * Math.floor(h / 24);

function julianDate(year, month, day) {
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
}

function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(g * D2R) + 0.020 * Math.sin(2 * g * D2R));
  const e = 23.439 - 0.00000036 * D;
  const RA = fixAngle(Math.atan2(Math.cos(e * D2R) * Math.sin(L * D2R), Math.cos(L * D2R)) * R2D) / 15;
  const decl = Math.asin(Math.sin(e * D2R) * Math.sin(L * D2R)) * R2D;
  const eqT = q / 15 - fixHour(RA);
  return { decl, eqT };
}

// Diyanet İşleri Başkanlığı Parametreleri (İmsak: 18°, Yatsı: 17°, Temkin payları dahil)
function calculatePrayerTimes(date, lat, lng, tz) {
  const jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const { decl, eqT } = sunPosition(jd);

  const midDay = fixHour(12 - eqT);

  const sunAngleTime = (angle, direction) => {
    const num = -Math.sin(angle * D2R) - Math.sin(decl * D2R) * Math.sin(lat * D2R);
    const den = Math.cos(decl * D2R) * Math.cos(lat * D2R);
    const cosH = Math.min(1, Math.max(-1, num / den));
    const H = Math.acos(cosH) * R2D / 15;
    return midDay + (direction === "ccw" ? -H : H);
  };

  const asrTime = (factor) => {
    const angle = -Math.atan(1 / (factor + Math.tan(Math.abs(lat - decl) * D2R))) * R2D;
    return sunAngleTime(angle, "cw");
  };

  let times = {
    fajr: sunAngleTime(18, "ccw"),
    sunrise: sunAngleTime(0.833, "ccw") - 7 / 60, // Diyanet temkin
    dhuhr: midDay + 5 / 60,                       // Diyanet öğle temkini
    asr: asrTime(1) + 4 / 60,                     // Şafii/Diyanet ikindi + temkin
    maghrib: sunAngleTime(0.833, "cw") + 7 / 60,  // Diyanet akşam temkini
    isha: sunAngleTime(17, "cw")                  // Diyanet yatsı (17°)
  };

  const offset = tz - lng / 15;
  const result = {};
  for (const key in times) {
    const totalHours = fixHour(times[key] + offset);
    const hrs = Math.floor(totalHours);
    const mins = Math.round((totalHours - hrs) * 60);
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hrs, mins, 0);
    result[key] = d;
  }
  return result;
}

// Kıble Açısı ve Mesafesi (Büyük Daire / Great Circle)
function calculateQibla(lat, lng) {
  const kaabaLat = 21.422487 * D2R;
  const kaabaLng = 39.826206 * D2R;
  const phi = lat * D2R;
  const dLng = kaabaLng - lng * D2R;

  const y = Math.sin(dLng);
  const x = Math.cos(phi) * Math.tan(kaabaLat) - Math.sin(phi) * Math.cos(dLng);
  const bearing = fixAngle(Math.atan2(y, x) * R2D);

  // Haversine Mesafe (km)
  const R = 6371;
  const dLat = kaabaLat - phi;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(phi) * Math.cos(kaabaLat) * Math.sin(dLng / 2) ** 2;
  const distance = 2 * R * Math.asin(Math.sqrt(a));

  return { bearing: Math.round(bearing * 10) / 10, distance: Math.round(distance) };
}

// Web Audio API ile Ezan Sesi Sentezleyici
class AdhanSynthesizer {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.timeouts = [];
  }

  play(onEnd) {
    if (this.isPlaying) {
      this.stop();
      if (onEnd) onEnd();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.isPlaying = true;

    // Saba / Hicaz makamından esinlenen yumuşak ezan melodisi ("Allahu Ekber...")
    const notes = [
      { f: 293.66, d: 0.9, t: 0.0 },   // D4 - Al-
      { f: 329.63, d: 0.8, t: 0.95 },  // E4 - la-
      { f: 349.23, d: 1.4, t: 1.8 },   // F4 - hu
      { f: 329.63, d: 0.7, t: 3.3 },   // E4 - Ek-
      { f: 293.66, d: 1.6, t: 4.05 },  // D4 - ber
      { f: 349.23, d: 0.9, t: 6.0 },   // F4 - Al-
      { f: 440.00, d: 1.5, t: 6.95 },  // A4 - la-
      { f: 415.30, d: 0.8, t: 8.5 },   // G#4 - hu
      { f: 349.23, d: 0.8, t: 9.35 },  // F4 - Ek-
      { f: 329.63, d: 1.8, t: 10.2 }   // E4 - ber
    ];

    const now = this.ctx.currentTime;
    notes.forEach((n) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(n.f, now + n.t);

      gain.gain.setValueAtTime(0.001, now + n.t);
      gain.gain.exponentialRampToValueAtTime(0.22, now + n.t + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.05);
    });

    const timer = setTimeout(() => {
      this.stop();
      if (onEnd) onEnd();
    }, 12200);
    this.timeouts.push(timer);
  }

  stop() {
    this.timeouts.forEach(clearTimeout);
    this.timeouts = [];
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.isPlaying = false;
  }
}

// Uygulama Durumu
const state = {
  location: JSON.parse(localStorage.getItem("evp_location")) || CITIES[0],
  zikrCount: Number(localStorage.getItem("evp_zikr")) || 0,
  zikrTarget: Number(localStorage.getItem("evp_target")) || 33,
  autoAdhan: localStorage.getItem("evp_autoadhan") === "true",
  lastTriggeredKey: ""
};

const adhan = new AdhanSynthesizer();

// DOM Elemanları
const citySelect = document.getElementById("citySelect");
const prayersGrid = document.getElementById("prayersGrid");
const nextPrayerNameEl = document.getElementById("nextPrayerName");
const countdownTimerEl = document.getElementById("countdownTimer");
const liveClockEl = document.getElementById("liveClock");
const prayerProgressEl = document.getElementById("prayerProgress");
const gregorianDateEl = document.getElementById("gregorianDate");
const hijriDateEl = document.getElementById("hijriDate");
const coordsTextEl = document.getElementById("coordsText");
const autoAdhanToggle = document.getElementById("autoAdhanToggle");
const adhanTestBtn = document.getElementById("adhanTestBtn");
const adhanBtnLabel = document.getElementById("adhanBtnLabel");

function initCities() {
  citySelect.innerHTML = "";
  const list = [...CITIES];
  if (!list.some((c) => c.name === state.location.name)) {
    list.unshift(state.location);
  }
  list.forEach((city, idx) => {
    const opt = document.createElement("option");
    opt.value = idx;
    opt.textContent = city.name;
    if (city.name === state.location.name) opt.selected = true;
    citySelect.appendChild(opt);
  });

  citySelect.onchange = () => {
    state.location = list[Number(citySelect.value)];
    localStorage.setItem("evp_location", JSON.stringify(state.location));
    updateQiblaUI();
    tick();
  };
}

function formatTime(date) {
  return date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function updateDates(now) {
  gregorianDateEl.textContent = now.toLocaleDateString("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
  try {
    hijriDateEl.textContent = new Intl.DateTimeFormat("tr-TR-u-ca-islamic", {
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(now);
  } catch {
    hijriDateEl.textContent = "";
  }
}

function updateQiblaUI() {
  const { lat, lng } = state.location;
  const { bearing, distance } = calculateQibla(lat, lng);
  document.getElementById("qiblaAngleBadge").textContent = `${bearing}°`;
  document.getElementById("kaabaDistance").textContent = `Kabe Mesafesi: ${distance.toLocaleString("tr-TR")} km`;
  document.getElementById("qiblaNeedle").style.transform = `rotate(${bearing}deg)`;
  coordsTextEl.textContent = `${lat.toFixed(4)}°K, ${lng.toFixed(4)}°D`;
}

function tick() {
  const now = new Date();
  liveClockEl.textContent = now.toLocaleTimeString("tr-TR");
  updateDates(now);

  const { lat, lng, tz } = state.location;
  const todayTimes = calculatePrayerTimes(now, lat, lng, tz);

  let nextKey = null;
  let nextTime = null;
  let prevTime = null;

  for (let i = 0; i < PRAYER_META.length; i++) {
    const key = PRAYER_META[i].key;
    if (todayTimes[key] > now) {
      nextKey = key;
      nextTime = todayTimes[key];
      if (i > 0) {
        prevTime = todayTimes[PRAYER_META[i - 1].key];
      } else {
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        prevTime = calculatePrayerTimes(yesterday, lat, lng, tz).isha;
      }
      break;
    }
  }

  // Yatsı geçtiyse yarının imsak vaktini hedefle
  if (!nextKey) {
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const tomorrowTimes = calculatePrayerTimes(tomorrow, lat, lng, tz);
    nextKey = "fajr";
    nextTime = tomorrowTimes.fajr;
    prevTime = todayTimes.isha;
  }

  const nextMeta = PRAYER_META.find((p) => p.key === nextKey);
  nextPrayerNameEl.textContent = nextMeta.label;
  const diffMs = nextTime - now;
  countdownTimerEl.textContent = formatDuration(diffMs);

  const totalSpan = Math.max(1, nextTime - prevTime);
  const elapsed = Math.max(0, now - prevTime);
  const pct = Math.min(100, Math.max(0, (elapsed / totalSpan) * 100));
  prayerProgressEl.style.width = `${pct.toFixed(1)}%`;

  // Otomatik Ezan Tetikleyici
  const triggerSignature = `${now.toDateString()}-${nextKey}`;
  if (diffMs <= 1000 && state.autoAdhan && state.lastTriggeredKey !== triggerSignature) {
    state.lastTriggeredKey = triggerSignature;
    adhan.play();
  }

  // Kartları Güncelle
  prayersGrid.innerHTML = PRAYER_META.map((p) => {
    const isActive = p.key === nextKey;
    return `
      <div class="prayer-card ${isActive ? "active" : ""}">
        <div class="prayer-name">${p.label}</div>
        <div class="prayer-time">${formatTime(todayTimes[p.key])}</div>
      </div>
    `;
  }).join("");
}

// GPS Konum Bulma
document.getElementById("gpsBtn").addEventListener("click", () => {
  if (!navigator.geolocation) {
    alert("Tarayıcınız konum servisini desteklemiyor.");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const tz = -new Date().getTimezoneOffset() / 60;
      state.location = {
        name: `GPS Konumu (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        tz
      };
      localStorage.setItem("evp_location", JSON.stringify(state.location));
      initCities();
      updateQiblaUI();
      tick();
    },
    () => alert("Konum izni alınamadı. Lütfen listeden şehir seçin.")
  );
});

// Ezan Sesi Test Butonu
adhanTestBtn.addEventListener("click", () => {
  adhanTestBtn.classList.toggle("playing", !adhan.isPlaying);
  adhanBtnLabel.textContent = !adhan.isPlaying ? "Durdur" : "Ezan Sesi";
  adhan.play(() => {
    adhanTestBtn.classList.remove("playing");
    adhanBtnLabel.textContent = "Ezan Sesi";
  });
});

// Otomatik Ezan Anahtarı
autoAdhanToggle.checked = state.autoAdhan;
autoAdhanToggle.addEventListener("change", () => {
  state.autoAdhan = autoAdhanToggle.checked;
  localStorage.setItem("evp_autoadhan", state.autoAdhan);
});

// Tema Değiştirici
const themeToggle = document.getElementById("themeToggle");
if (localStorage.getItem("evp_theme") === "light") {
  document.body.classList.add("light");
}
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light");
  localStorage.setItem("evp_theme", document.body.classList.contains("light") ? "light" : "dark");
});

// Cihaz Pusula Sensörü
document.getElementById("compassPermBtn").addEventListener("click", async () => {
  if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
    try {
      const res = await DeviceOrientationEvent.requestPermission();
      if (res !== "granted") return alert("Pusula sensörü izni reddedildi.");
    } catch {
      return;
    }
  }
  window.addEventListener("deviceorientation", (e) => {
    const heading = e.webkitCompassHeading || (e.alpha ? 360 - e.alpha : 0);
    document.getElementById("compassDial").style.transform = `rotate(${-heading}deg)`;
  });
  alert("Cihaz pusula sensörü etkinleştirildi (mobil cihazlarda çalışır).");
});

// Zikirmatik Mantığı
const zikrCountEl = document.getElementById("zikrCount");
const zikrLapEl = document.getElementById("zikrLap");
const zikrTargetTextEl = document.getElementById("zikrTargetText");

function renderZikr() {
  zikrCountEl.textContent = state.zikrCount;
  zikrTargetTextEl.textContent = state.zikrTarget === 0 ? "∞" : state.zikrTarget;
  zikrLapEl.textContent = state.zikrTarget > 0 ? Math.floor(state.zikrCount / state.zikrTarget) : 0;
}

document.getElementById("zikrTapBtn").addEventListener("click", () => {
  state.zikrCount += 1;
  localStorage.setItem("evp_zikr", state.zikrCount);
  if (navigator.vibrate) {
    const isTargetHit = state.zikrTarget > 0 && state.zikrCount % state.zikrTarget === 0;
    navigator.vibrate(isTargetHit ? [60, 40, 60] : 20);
  }
  renderZikr();
});

document.getElementById("zikrResetBtn").addEventListener("click", () => {
  state.zikrCount = 0;
  localStorage.setItem("evp_zikr", 0);
  renderZikr();
});

document.querySelectorAll(".target-btn").forEach((btn) => {
  if (Number(btn.dataset.target) === state.zikrTarget) btn.classList.add("active");
  else btn.classList.remove("active");

  btn.addEventListener("click", () => {
    document.querySelectorAll(".target-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.zikrTarget = Number(btn.dataset.target);
    localStorage.setItem("evp_target", state.zikrTarget);
    renderZikr();
  });
});

// Başlat
initCities();
updateQiblaUI();
renderZikr();
tick();
setInterval(tick, 1000);
