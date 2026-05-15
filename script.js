const QUICK_CITIES = ['London', 'Tokyo', 'New York', 'Nairobi', 'Sydney', 'Reykjavik'];
const STORAGE_KEYS = {
  recent: 'weather_recent',
  theme: 'weather_theme',
  unit: 'weather_unit'
};

const elements = {
  searchCity: document.getElementById('searchCity'),
  searchBtn: document.getElementById('searchBtn'),
  locateBtn: document.getElementById('locateBtn'),
  refreshBtn: document.getElementById('refreshBtn'),
  themeToggle: document.getElementById('themeToggle'),
  unitToggle: document.getElementById('unitToggle'),
  statusBadge: document.getElementById('statusBadge'),
  quickList: document.getElementById('quickList'),
  recentList: document.getElementById('recentList'),
  cityName: document.getElementById('cityName'),
  timeLocal: document.getElementById('timeLocal'),
  tempVal: document.getElementById('tempVal'),
  unitLabel: document.getElementById('unitLabel'),
  feelsLike: document.getElementById('feelsLike'),
  weatherDesc: document.getElementById('weatherDesc'),
  humidity: document.getElementById('humidity'),
  wind: document.getElementById('wind'),
  pressure: document.getElementById('pressure'),
  visibility: document.getElementById('visibility'),
  hourlyList: document.getElementById('hourlyList'),
  dailyList: document.getElementById('dailyList'),
  aqiVal: document.getElementById('aqiVal'),
  aqiLabel: document.getElementById('aqiLabel'),
  aqiDesc: document.getElementById('aqiDesc'),
  airDetails: document.getElementById('airDetails'),
  airSummary: document.getElementById('airSummary'),
  sunrise: document.getElementById('sunrise'),
  sunset: document.getElementById('sunset'),
  rainChance: document.getElementById('rainChance'),
  conditionTag: document.getElementById('conditionTag'),
  iconCanvas: document.getElementById('iconCanvas'),
  bgCanvas: document.getElementById('bgCanvas'),
  toast: document.getElementById('toast'),
  preloader: document.getElementById('preloader'),
  tempChart: document.getElementById('tempChart'),
  year: document.getElementById('year')
};

const state = {
  unit: localStorage.getItem(STORAGE_KEYS.unit) || 'c',
  theme: localStorage.getItem(STORAGE_KEYS.theme) || 'dark',
  recent: JSON.parse(localStorage.getItem(STORAGE_KEYS.recent) || '[]'),
  currentBundle: null,
  activeCity: 'London',
  activeLocation: null,
  lastSearchQuery: null,
  fallbackCity: 'London',
  requestToken: 0
};

function setBusy(isBusy, message) {
  if (!elements.preloader) return;
  elements.preloader.style.display = isBusy ? 'flex' : 'none';
  if (message && elements.statusBadge) {
    elements.statusBadge.textContent = message;
  }
}

function showToast(message, duration = 2600) {
  if (!elements.toast) return;
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => elements.toast.classList.remove('show'), duration);
}

function saveRecent(city) {
  const next = [city, ...state.recent.filter((item) => item.toLowerCase() !== city.toLowerCase())].slice(0, 6);
  state.recent = next;
  localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(next));
  renderChips();
}

function applyTheme(theme = state.theme) {
  state.theme = theme;
  localStorage.setItem(STORAGE_KEYS.theme, theme);
  document.documentElement.setAttribute('data-theme', theme);
}

function toggleTheme() {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
}

function applyUnit(unit = state.unit) {
  state.unit = unit;
  localStorage.setItem(STORAGE_KEYS.unit, unit);
  if (elements.unitToggle) {
    elements.unitToggle.textContent = unit === 'c' ? '°C' : '°F';
  }
  if (state.currentBundle) {
    renderBundle(state.currentBundle);
  }
}

function cToF(value) {
  return value * 9 / 5 + 32;
}

function formatTemp(value) {
  if (value == null || Number.isNaN(value)) return '--';
  const temperature = state.unit === 'f' ? cToF(value) : value;
  return `${Math.round(temperature)}`;
}

function formatWind(value) {
  if (value == null) return '--';
  const speed = state.unit === 'f' ? value * 0.621371 : value;
  return `${speed.toFixed(speed >= 10 ? 0 : 1)} ${state.unit === 'f' ? 'mph' : 'km/h'}`;
}

function formatDistanceKm(value) {
  if (value == null) return '--';
  return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)} km`;
}

function formatTime(value) {
  if (!value) return '--';
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(value) {
  return new Date(value).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

function weatherLabel(code) {
  const labels = {
    0: 'Clear sky',
    1: 'Mostly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Drizzle',
    55: 'Dense drizzle',
    56: 'Freezing drizzle',
    57: 'Freezing drizzle',
    61: 'Light rain',
    63: 'Rain',
    65: 'Heavy rain',
    66: 'Freezing rain',
    67: 'Freezing rain',
    71: 'Light snow',
    73: 'Snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Rain showers',
    81: 'Rain showers',
    82: 'Violent showers',
    85: 'Snow showers',
    86: 'Snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
    99: 'Thunderstorm with hail'
  };
  return labels[code] || 'Weather';
}

function weatherCategory(code) {
  if (code === 0) return 'clear';
  if ([1, 2].includes(code)) return 'clouds';
  if ([3, 45, 48].includes(code)) return 'fog';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  return 'clear';
}

function airQualityLabel(value) {
  if (value == null) return 'Unavailable';
  if (value <= 50) return 'Good';
  if (value <= 100) return 'Moderate';
  if (value <= 150) return 'Unhealthy for sensitive groups';
  if (value <= 200) return 'Unhealthy';
  if (value <= 300) return 'Very unhealthy';
  return 'Hazardous';
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
  return response.json();
}

async function geocodeCity(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const data = await fetchJson(url);
  const result = data?.results?.[0];
  if (!result) {
    throw new Error('City not found');
  }
  return {
    name: result.name,
    country: result.country,
    admin1: result.admin1,
    latitude: result.latitude,
    longitude: result.longitude
  };
}

async function fetchBundleFromCoords(lat, lon, label) {
  const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
  weatherUrl.search = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timezone: 'auto',
    forecast_days: '7',
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,pressure_msl,visibility,wind_speed_10m,is_day',
    hourly: 'temperature_2m,weather_code,precipitation_probability',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max'
  }).toString();

  const airUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  airUrl.search = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timezone: 'auto',
    current: 'us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,sulphur_dioxide,uv_index'
  }).toString();

  const [weather, air] = await Promise.all([
    fetchJson(weatherUrl.toString()),
    fetchJson(airUrl.toString()).catch(() => null)
  ]);

  return {
    label,
    location: { lat, lon },
    weather,
    air
  };
}

function createDemoBundle(label = state.fallbackCity) {
  const now = new Date();
  const hourly = [];
  const daily = [];
  const baseTemp = 19;
  for (let i = 0; i < 24; i += 1) {
    const time = new Date(now.getTime() + i * 60 * 60 * 1000);
    hourly.push({
      time: time.toISOString(),
      temperature_2m: baseTemp + Math.sin(i / 3) * 4,
      weather_code: i % 8 === 0 ? 61 : i % 6 === 0 ? 2 : 0,
      precipitation_probability: Math.max(0, Math.min(100, 30 + i * 2))
    });
  }
  for (let i = 0; i < 7; i += 1) {
    const date = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
    daily.push({
      time: date.toISOString(),
      weather_code: i === 1 ? 61 : i === 4 ? 95 : 2,
      temperature_2m_max: baseTemp + 5 + i,
      temperature_2m_min: baseTemp - 2 + i / 2,
      sunrise: new Date(date.getTime() + 6 * 60 * 60 * 1000).toISOString(),
      sunset: new Date(date.getTime() + 18 * 60 * 60 * 1000).toISOString(),
      precipitation_sum: i === 1 ? 7.8 : 0.4,
      precipitation_probability_max: i === 1 ? 72 : 18
    });
  }

  return {
    label,
    location: { lat: 51.5072, lon: -0.1276 },
    weather: {
      current: {
        time: now.toISOString(),
        temperature_2m: 19,
        apparent_temperature: 21,
        relative_humidity_2m: 63,
        weather_code: 2,
        pressure_msl: 1017,
        visibility: 16000,
        wind_speed_10m: 14,
        is_day: 1
      },
      hourly: {
        time: hourly.map((item) => item.time),
        temperature_2m: hourly.map((item) => item.temperature_2m),
        weather_code: hourly.map((item) => item.weather_code),
        precipitation_probability: hourly.map((item) => item.precipitation_probability)
      },
      daily: {
        time: daily.map((item) => item.time),
        weather_code: daily.map((item) => item.weather_code),
        temperature_2m_max: daily.map((item) => item.temperature_2m_max),
        temperature_2m_min: daily.map((item) => item.temperature_2m_min),
        sunrise: daily.map((item) => item.sunrise),
        sunset: daily.map((item) => item.sunset),
        precipitation_sum: daily.map((item) => item.precipitation_sum),
        precipitation_probability_max: daily.map((item) => item.precipitation_probability_max)
      }
    },
    air: {
      current: {
        time: now.toISOString(),
        us_aqi: 38,
        pm2_5: 11.4,
        pm10: 17.8,
        ozone: 61.2,
        nitrogen_dioxide: 13.7,
        sulphur_dioxide: 2.1,
        carbon_monoxide: 180.4,
        uv_index: 2.4
      }
    },
    demo: true
  };
}

function renderChips() {
  if (elements.quickList) {
    elements.quickList.innerHTML = '';
    QUICK_CITIES.forEach((city) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chip';
      button.textContent = city;
      button.addEventListener('click', () => updateByCity(city));
      elements.quickList.appendChild(button);
    });
  }

  if (elements.recentList) {
    elements.recentList.innerHTML = '';
    if (state.recent.length === 0) {
      const placeholder = document.createElement('span');
      placeholder.className = 'chip chip-empty';
      placeholder.textContent = 'No recent searches yet';
      elements.recentList.appendChild(placeholder);
      return;
    }

    state.recent.forEach((city) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chip chip-recent';
      button.textContent = city;
      button.addEventListener('click', () => updateByCity(city));
      elements.recentList.appendChild(button);
    });
  }
}

function renderWeather(bundle) {
  const { weather, label } = bundle;
  const current = weather.current || {};
  const code = current.weather_code ?? 0;
  const category = weatherCategory(code);

  elements.cityName.textContent = label;
  elements.timeLocal.textContent = `${new Date(current.time).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
  elements.tempVal.textContent = formatTemp(current.temperature_2m);
  elements.unitLabel.textContent = state.unit === 'f' ? '°F' : '°C';
  elements.weatherDesc.textContent = weatherLabel(code);
  elements.feelsLike.textContent = `Feels like ${formatTemp(current.apparent_temperature)}${state.unit === 'f' ? '°F' : '°C'}`;
  elements.humidity.textContent = `${current.relative_humidity_2m ?? '--'}%`;
  elements.wind.textContent = formatWind(current.wind_speed_10m);
  elements.pressure.textContent = current.pressure_msl ? `${Math.round(current.pressure_msl)} hPa` : '--';
  elements.visibility.textContent = formatDistanceKm(current.visibility);
  elements.sunrise.textContent = formatTime(weather.daily?.sunrise?.[0]);
  elements.sunset.textContent = formatTime(weather.daily?.sunset?.[0]);
  elements.rainChance.textContent = weather.daily?.precipitation_probability_max?.[0] != null ? `${Math.round(weather.daily.precipitation_probability_max[0])}%` : '--';
  elements.conditionTag.textContent = weatherLabel(code);
  elements.statusBadge.textContent = bundle.demo ? 'Demo data' : 'Live data';
  drawWeatherIcon(category, Boolean(current.is_day));
  setBackgroundEffect(category);
}

function renderAir(bundle) {
  const air = bundle.air?.current;
  if (!air) {
    elements.aqiVal.textContent = '--';
    elements.aqiLabel.textContent = 'Unavailable';
    elements.aqiDesc.textContent = 'Air quality data is unavailable for this location.';
    elements.airDetails.textContent = '';
    elements.airSummary.textContent = '--';
    return;
  }

  const aqi = air.us_aqi ?? air.aqi;
  elements.aqiVal.textContent = aqi ?? '--';
  elements.aqiLabel.textContent = airQualityLabel(aqi);
  elements.aqiDesc.textContent = `Air quality is ${airQualityLabel(aqi).toLowerCase()}.`;
  elements.airDetails.textContent = `PM2.5 ${air.pm2_5 ?? '--'} µg/m³ · PM10 ${air.pm10 ?? '--'} µg/m³ · Ozone ${air.ozone ?? '--'} µg/m³`;
  elements.airSummary.textContent = aqi != null ? `AQI ${aqi}` : '--';
}

function renderHourly(bundle) {
  const hours = bundle.weather.hourly || {};
  const times = hours.time || [];
  const temps = hours.temperature_2m || [];
  const codes = hours.weather_code || [];
  const rain = hours.precipitation_probability || [];
  const currentTime = bundle.weather.current?.time;
  const currentIndex = Math.max(0, times.findIndex((value) => value === currentTime));
  const start = currentIndex >= 0 ? currentIndex : 0;
  const slice = times.slice(start, start + 12);

  elements.hourlyList.innerHTML = '';
  slice.forEach((time, index) => {
    const actualIndex = start + index;
    const card = document.createElement('article');
    card.className = 'hour-card';
    card.innerHTML = `
      <div class="hour-time">${new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
      <div class="hour-temp">${formatTemp(temps[actualIndex])}${state.unit === 'f' ? '°F' : '°C'}</div>
      <div class="hour-label">${weatherLabel(codes[actualIndex])}</div>
      <div class="hour-meta">Rain ${rain[actualIndex] ?? '--'}%</div>
    `;
    elements.hourlyList.appendChild(card);
  });
}

function renderDaily(bundle) {
  const daily = bundle.weather.daily || {};
  const times = daily.time || [];
  const maxTemps = daily.temperature_2m_max || [];
  const minTemps = daily.temperature_2m_min || [];
  const codes = daily.weather_code || [];
  const rain = daily.precipitation_probability_max || [];
  const precipitation = daily.precipitation_sum || [];

  elements.dailyList.innerHTML = '';
  times.slice(0, 7).forEach((time, index) => {
    const row = document.createElement('article');
    row.className = 'day-row';
    row.innerHTML = `
      <div class="day-date">${formatDate(time)}</div>
      <div class="day-condition">${weatherLabel(codes[index])}</div>
      <div class="day-range">${formatTemp(maxTemps[index])}${state.unit === 'f' ? '°F' : '°C'} / ${formatTemp(minTemps[index])}${state.unit === 'f' ? '°F' : '°C'}</div>
      <div class="day-extra">Rain ${rain[index] ?? '--'}% · ${precipitation[index] ?? '--'} mm</div>
    `;
    elements.dailyList.appendChild(row);
  });
}

function drawWeatherIcon(category, isDay) {
  const canvas = elements.iconCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);

  if (category === 'clear') {
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 56);
    glow.addColorStop(0, isDay ? '#fff9c4' : '#c7d2fe');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isDay ? '#facc15' : '#c4b5fd';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (category === 'clouds' || category === 'fog') {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(-16, 4, 24, 0, Math.PI * 2);
    ctx.arc(10, 0, 18, 0, Math.PI * 2);
    ctx.arc(28, 8, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (category === 'rain') {
    ctx.fillStyle = '#93c5fd';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.ellipse(-24 + i * 10, -2, 18, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-26 + i * 10, 14, 3, 12);
    }
  } else if (category === 'snow') {
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const x = -22 + i * 12;
      const y = 8 + (i % 2) * 8;
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x, y + 5);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-20 + i * 14, -6 + i * 4);
      ctx.lineTo(-8 + i * 14, 14 + i * 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#fcd34d';
    ctx.beginPath();
    ctx.arc(16, 4, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

const bgCtx = elements.bgCanvas ? elements.bgCanvas.getContext('2d') : null;
let effectLoop = null;
let stormFlash = null;

function clearEffects() {
  if (effectLoop) {
    cancelAnimationFrame(effectLoop);
    effectLoop = null;
  }
  if (stormFlash) {
    clearTimeout(stormFlash);
    stormFlash = null;
  }
  if (bgCtx && elements.bgCanvas) {
    elements.bgCanvas.width = window.innerWidth;
    elements.bgCanvas.height = window.innerHeight;
    bgCtx.clearRect(0, 0, elements.bgCanvas.width, elements.bgCanvas.height);
  }
}

function setBackgroundEffect(category) {
  if (!bgCtx) return;
  if (category === 'rain') {
    startRain();
  } else if (category === 'snow') {
    startSnow();
  } else if (category === 'clouds' || category === 'fog') {
    startClouds();
  } else if (category === 'storm') {
    startStorm();
  } else {
    startClear();
  }
}

function startRain() {
  clearEffects();
  const width = elements.bgCanvas.width = window.innerWidth;
  const height = elements.bgCanvas.height = window.innerHeight;
  const drops = Array.from({ length: 150 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    length: 8 + Math.random() * 18,
    speed: 4 + Math.random() * 6
  }));

  const loop = () => {
    bgCtx.clearRect(0, 0, width, height);
    bgCtx.strokeStyle = 'rgba(125, 211, 252, 0.24)';
    bgCtx.lineWidth = 1.4;
    drops.forEach((drop) => {
      bgCtx.beginPath();
      bgCtx.moveTo(drop.x, drop.y);
      bgCtx.lineTo(drop.x, drop.y + drop.length);
      bgCtx.stroke();
      drop.y += drop.speed;
      if (drop.y > height) {
        drop.y = -20;
        drop.x = Math.random() * width;
      }
    });
    effectLoop = requestAnimationFrame(loop);
  };

  loop();
}

function startSnow() {
  clearEffects();
  const width = elements.bgCanvas.width = window.innerWidth;
  const height = elements.bgCanvas.height = window.innerHeight;
  const flakes = Array.from({ length: 90 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: 1 + Math.random() * 2,
    drift: (Math.random() - 0.5) * 0.7,
    speed: 0.6 + Math.random() * 1.2
  }));

  const loop = () => {
    bgCtx.clearRect(0, 0, width, height);
    bgCtx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    flakes.forEach((flake) => {
      bgCtx.beginPath();
      bgCtx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      bgCtx.fill();
      flake.x += flake.drift;
      flake.y += flake.speed;
      if (flake.y > height) {
        flake.y = -10;
        flake.x = Math.random() * width;
      }
    });
    effectLoop = requestAnimationFrame(loop);
  };

  loop();
}

function startClouds() {
  clearEffects();
  const width = elements.bgCanvas.width = window.innerWidth;
  const height = elements.bgCanvas.height = window.innerHeight;
  let frame = 0;

  const loop = () => {
    bgCtx.clearRect(0, 0, width, height);
    bgCtx.fillStyle = 'rgba(255, 255, 255, 0.035)';
    for (let i = 0; i < 6; i += 1) {
      const x = ((Math.sin(frame * 0.0006 + i) + 1) / 2) * (width + 240) - 120;
      const y = 70 + i * 52;
      bgCtx.beginPath();
      bgCtx.ellipse(x, y, 170, 52, 0, 0, Math.PI * 2);
      bgCtx.fill();
    }
    frame += 1;
    effectLoop = requestAnimationFrame(loop);
  };

  loop();
}

function startStorm() {
  startRain();
  const flash = () => {
    if (Math.random() < 0.08) {
      bgCtx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      bgCtx.fillRect(0, 0, elements.bgCanvas.width, elements.bgCanvas.height);
    }
    stormFlash = setTimeout(flash, 900 + Math.random() * 1600);
  };
  flash();
}

function startClear() {
  clearEffects();
  if (bgCtx && elements.bgCanvas) {
    bgCtx.clearRect(0, 0, elements.bgCanvas.width, elements.bgCanvas.height);
  }
}

function drawTempChart(bundle) {
  const canvas = elements.tempChart;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const width = canvas.width = canvas.clientWidth || canvas.parentElement.clientWidth;
  const height = canvas.height = 140;
  const temps = (bundle.weather.daily?.temperature_2m_max || []).slice(0, 7);
  ctx.clearRect(0, 0, width, height);
  if (temps.length === 0) return;

  const min = Math.min(...temps) - 2;
  const max = Math.max(...temps) + 2;
  const span = Math.max(1, max - min);
  const step = temps.length === 1 ? width : width / (temps.length - 1);

  ctx.beginPath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 2.5;
  temps.forEach((temp, index) => {
    const x = index * step;
    const y = height - ((temp - min) / span) * (height - 24) - 12;
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, 'rgba(94, 234, 212, 0.28)');
  gradient.addColorStop(1, 'rgba(59, 130, 246, 0.02)');

  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();
}

function renderBundle(bundle) {
  state.currentBundle = bundle;
  renderWeather(bundle);
  renderAir(bundle);
  renderHourly(bundle);
  renderDaily(bundle);
  drawTempChart(bundle);
  updateStatus(bundle.demo ? 'Showing demo data' : 'Live data loaded');
}

function updateStatus(message) {
  if (elements.statusBadge) {
    elements.statusBadge.textContent = message;
  }
}

async function updateByCoords(lat, lon, label, shouldSaveRecent = true) {
  const token = ++state.requestToken;
  setBusy(true, 'Loading');
  updateStatus('Loading live data');
  state.activeLocation = { lat, lon, label };

  try {
    const bundle = await fetchBundleFromCoords(lat, lon, label);
    if (token !== state.requestToken) return;
    bundle.demo = false;
    renderBundle(bundle);
    state.activeCity = label;
    if (shouldSaveRecent && state.lastSearchQuery) saveRecent(state.lastSearchQuery);
  } catch (error) {
    console.error(error);
    if (token !== state.requestToken) return;
    const demoBundle = createDemoBundle(label);
    renderBundle(demoBundle);
    updateStatus('Live fetch failed, showing demo');
    showToast('Live weather request failed, showing demo data');
  } finally {
    if (token === state.requestToken) {
      setBusy(false);
    }
  }
}

async function updateByCity(city) {
  const query = city.trim();
  if (!query) {
    showToast('Type a city name');
    return;
  }

  state.lastSearchQuery = query;

  const token = ++state.requestToken;
  setBusy(true, 'Searching city');
  updateStatus('Searching city');

  try {
    const location = await geocodeCity(query);
    if (token !== state.requestToken) return;
    const label = [location.name, location.admin1, location.country].filter(Boolean).join(', ');
    state.activeCity = label;
    state.activeLocation = { lat: location.latitude, lon: location.longitude, label };
    await updateByCoords(location.latitude, location.longitude, label, true);
    if (elements.searchCity) {
      elements.searchCity.value = query;
    }
    saveRecent(query);
  } catch (error) {
    console.error(error);
    if (token !== state.requestToken) return;
    const fallback = createDemoBundle(query);
    renderBundle(fallback);
    state.activeCity = query;
    saveRecent(query);
    updateStatus('Demo data shown');
    showToast('Could not fetch that city, showing demo data');
  } finally {
    if (token === state.requestToken) {
      setBusy(false);
    }
  }
}

async function loadDefaultCity() {
  if (state.recent.length > 0) {
    const recentQuery = state.recent[0];
    try {
      const location = await geocodeCity(recentQuery);
      const label = [location.name, location.admin1, location.country].filter(Boolean).join(', ');
      state.activeCity = label;
      state.activeLocation = { lat: location.latitude, lon: location.longitude, label };
      state.lastSearchQuery = recentQuery;
      await updateByCoords(location.latitude, location.longitude, label, false);
      saveRecent(recentQuery);
      return;
    } catch (error) {
      state.recent = state.recent.slice(1);
      localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(state.recent));
      renderChips();
    }
  }

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        updateByCoords(position.coords.latitude, position.coords.longitude, 'Your location', false);
      },
      () => updateByCity(state.fallbackCity)
    );
    return;
  }

  updateByCity(state.fallbackCity);
}

function wireEvents() {
  elements.searchBtn?.addEventListener('click', () => updateByCity(elements.searchCity?.value || ''));
  elements.searchCity?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      updateByCity(elements.searchCity.value || '');
    }
  });
  elements.locateBtn?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported');
      return;
    }
    setBusy(true, 'Locating');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        updateByCoords(position.coords.latitude, position.coords.longitude, 'Your location', false);
      },
      () => {
        setBusy(false);
        showToast('Location access was denied');
      }
    );
  });
  elements.refreshBtn?.addEventListener('click', () => {
    if (state.activeLocation) {
      updateByCoords(state.activeLocation.lat, state.activeLocation.lon, state.activeLocation.label, false);
    } else if (state.activeCity) {
      updateByCity(state.activeCity);
    }
  });
  elements.themeToggle?.addEventListener('click', toggleTheme);
  elements.unitToggle?.addEventListener('click', () => applyUnit(state.unit === 'c' ? 'f' : 'c'));
}

function syncLayoutOnResize() {
  if (elements.bgCanvas) {
    elements.bgCanvas.width = window.innerWidth;
    elements.bgCanvas.height = window.innerHeight;
  }
  if (state.currentBundle) {
    drawTempChart(state.currentBundle);
  }
}

function initialize() {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);
  applyTheme(state.theme);
  applyUnit(state.unit);
  renderChips();
  wireEvents();
  syncLayoutOnResize();
  elements.year.textContent = new Date().getFullYear();
  setBusy(false);
  loadDefaultCity();
}

window.addEventListener('load', initialize);
window.addEventListener('resize', syncLayoutOnResize);

document.addEventListener('click', (event) => {
  const ripple = document.createElement('div');
  ripple.className = 'ripple';
  const size = Math.max(window.innerWidth, window.innerHeight);
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${event.clientX - size / 2}px`;
  ripple.style.top = `${event.clientY - size / 2}px`;
  document.body.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove());
});

document.addEventListener('mousemove', (event) => {
  document.querySelectorAll('.card, .hero-card').forEach((card) => {
    const rect = card.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
    const dy = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
    card.style.transform = `perspective(1200px) rotateX(${dy * 4}deg) rotateY(${dx * -4}deg)`;
  });
});

document.addEventListener('mouseleave', () => {
  document.querySelectorAll('.card, .hero-card').forEach((card) => {
    card.style.transform = '';
  });
});


