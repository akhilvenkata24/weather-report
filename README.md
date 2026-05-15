# Weather Atlas

This is a weather dashboard built with plain HTML, CSS, and Vanilla JavaScript.

Features
- Modern glassmorphism dashboard with responsive layout
- Live weather, hourly forecast, 7-day outlook, and temperature trend
- Air quality, sunrise/sunset, rain chance, and condition summaries
- Search by city, geolocation, quick picks, and recent searches
- Animated weather background, canvas icon, ripple effect, and theme toggle
- Demo fallback if live weather requests fail

Setup
1. Serve the folder with a simple static server:
```powershell
cd "C:\Users\akhil\Documents\Desktop\Notes"
python -m http.server 5500
```
2. Open `http://localhost:5500` in your browser.

Deploy on Render
1. Push this folder to GitHub.
2. In Render, create a new **Static Site**.
3. Connect your repo and select the branch.
4. Leave **Build Command** empty.
5. Set **Publish Directory** to `.`.
6. Create the site and wait for the deployment URL.

If Render asks for a build command, use `echo "No build step needed"`.
The app only needs `index.html`, `style.css`, and `script.js`.

Data Source
- The app uses the Open-Meteo geocoding, weather, and air-quality APIs.
- No API key is required.
- If a live request fails, the app falls back to demo data so the UI still works.

Controls
- Search for a city and press Enter or click Search.
- Use location to fetch weather from your browser location.
- Refresh reloads the currently active coordinates.
- Toggle `°C` / `°F` and switch themes with the top bar buttons.

Files
- `index.html` — page structure
- `style.css` — UI and responsive styling
- `script.js` — data fetching, rendering, and animation logic

License
- MIT
