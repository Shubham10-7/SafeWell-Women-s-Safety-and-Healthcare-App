# SafeWell – Women's Safety & Healthcare App
link - a1d2bdde.safewell-7fl.pages.dev

## Project Overview
- **Name**: SafeWell
- **Goal**: A comprehensive women's safety and healthcare web application combining emergency SOS, health tracking, community support, and location-based services
- **Platform**: Cloudflare Pages + Hono Framework (Edge-first, globally distributed)
- **Status**: ✅ Active

---

## 🌐 Live URL
- **Local Dev**: http://localhost:3000
- **Demo Login**: `demo@safewell.app` / `demo1234`

---

## ✅ Completed Features

### 🚨 Emergency & Safety
- **One-tap SOS Button** — Hold 2 seconds to activate; auto-notifies emergency contacts
- **SOS History** — Timestamped incident log with status tracking
- **Emergency Contacts** — Add/remove contacts with SMS, Email, WhatsApp, or Push notification methods
- **Safe/Danger Zones (Geofencing)** — Create location-based alert zones
- **Location Sharing** — GPS-based location request and sharing
- **Sound Alarm** — Audible + vibration alert trigger
- **Risk Assessment** — Dynamic safety score and threat level for current area
- **Incident Reporting** — Anonymous community incident submission

### ❤️ Health & Wellness
- **Menstrual Cycle Tracker** — Log periods with flow intensity; visual monthly calendar
- **Cycle Predictions** — AI-computed ovulation, fertile window, and next period dates
- **Phase Tracking** — Menstrual / Follicular / Ovulation / Luteal phase detection
- **Symptom Logger** — Chip-based multi-symptom selection with severity tracking
- **Mood Tracker** — Emoji-based mood entry with energy & stress sliders
- **7-Day Mood Chart** — Chart.js line graph showing mood & energy trends
- **Medication Manager** — Add/remove medications with dosage, frequency, category & reminders
- **Appointment Scheduler** — Schedule doctor visits with specialty, date, time & notes
- **4-7-8 Breathing Exercise** — Animated guided breathing for stress relief
- **Mental Health Resources** — Embedded mindfulness, meditation, and reading resources

### 📍 Location Services
- **Hospital & Clinic Finder** — 6 pre-loaded healthcare facilities with specialty filters
- **Restroom Finder** — Accessibility-aware, period-product-flagged washroom list
- **Pharmacy Finder** — Nearby pharmacies with delivery and 24/7 indicators
- **Specialty Filtering** — Filter hospitals by Emergency, Gynecology, Mental Health, etc.
- **Direct Call & Directions** — One-tap calling and Google Maps deep links

### 💬 Community & Support
- **Anonymous Forum** — 6 seeded discussion threads across Safety, Health, Mental Health categories
- **Thread Creation** — Post with optional anonymity; category tagging
- **Replies & Voting** — Comment on threads; upvote helpful posts
- **Crisis Helplines** — 7 national helplines (domestic violence, assault, suicide prevention, etc.)
- **Incident Reporting Tab** — Community-powered safety crowdsourcing

### 📊 Dashboard & Analytics
- **Personal Safety Score** — Computed from contacts, alerts, and activity
- **Cycle Phase Widget** — Current phase with emoji and day counter
- **Next Period Countdown** — Days-until display
- **Upcoming Appointment Card** — Next scheduled doctor visit
- **Today's Medications** — Quick-glance daily medication reminder
- **Quick Actions Grid** — Find Hospital, Log Symptoms, Mood Check, Report Incident
- **Community Preview** — Latest forum threads on dashboard

### 🎨 UI/UX
- **Mobile-first responsive design** — 320px to 2560px support
- **Dark Mode / Light Mode** — Toggle with localStorage persistence
- **Smooth animations** — fadeIn, slideIn, pulse-ring, SOS pulse effects
- **Toast notifications** — Color-coded success/error/warning/info/SOS alerts
- **Modal system** — Accessible overlay modals for all data entry
- **Bottom navigation** — Home, Health, Safety, Locate, Community tabs
- **Skeleton loading** — Graceful loading states
- **WCAG-friendly** — Semantic HTML, sufficient contrast, keyboard accessible

---

## 🏗️ Architecture

```
SafeWell/
├── src/
│   └── index.tsx          # Hono backend (all API routes + HTML shell)
├── public/
│   └── static/
│       ├── app.js         # Complete frontend SPA (vanilla JS, ~110KB)
│       ├── style.css      # Custom CSS + animations (~15KB)
│       └── favicon.svg    # SVG shield-heart logo
├── dist/                  # Built output (wrangler pages dev serves this)
├── ecosystem.config.cjs   # PM2 process config
├── wrangler.jsonc         # Cloudflare Pages config
├── vite.config.ts         # Vite build config
└── package.json
```

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | JWT login |
| POST | `/api/v1/auth/logout` | Invalidate session |
| GET  | `/api/v1/auth/me` | Get current user |
| PUT  | `/api/v1/auth/profile` | Update profile |

### Emergency
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/emergency/sos` | Trigger SOS alert |
| PUT  | `/api/v1/emergency/sos/:id/cancel` | Cancel SOS |
| GET  | `/api/v1/emergency/sos/history` | Alert history |
| GET  | `/api/v1/emergency/contacts` | List contacts |
| POST | `/api/v1/emergency/contacts` | Add contact |
| DELETE | `/api/v1/emergency/contacts/:id` | Remove contact |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/health/cycle/log` | Log period |
| GET  | `/api/v1/health/cycle` | Get cycle history |
| GET  | `/api/v1/health/cycle/predictions` | Cycle predictions |
| POST | `/api/v1/health/symptoms/log` | Log symptoms |
| POST | `/api/v1/health/mood/log` | Log mood |
| GET  | `/api/v1/health/mood` | Mood history |
| POST/GET/DELETE | `/api/v1/health/medication` | Medications CRUD |
| POST/GET | `/api/v1/health/appointment` | Appointments |
| GET  | `/api/v1/health/analytics` | Health analytics |

### Locations
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/locations/hospitals` | Hospitals/clinics |
| GET | `/api/v1/locations/washrooms` | Restrooms |
| GET | `/api/v1/locations/pharmacies` | Pharmacies |
| POST/GET/DELETE | `/api/v1/locations/geofence` | Geofence zones |
| GET | `/api/v1/locations/heat-map` | Incident heat map |

### Community
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/v1/community/forum/threads` | Forum threads |
| GET | `/api/v1/community/forum/threads/:id` | Thread + comments |
| POST | `/api/v1/community/forum/comments` | Add comment |
| POST | `/api/v1/community/forum/vote` | Vote on thread |
| GET | `/api/v1/community/crisis-helplines` | Crisis helplines |

### Safety
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/safety/dashboard` | Safety overview |
| GET | `/api/v1/safety/risk-assessment` | Location risk score |
| POST | `/api/v1/safety/report-incident` | Report incident |
| GET | `/api/v1/safety/incidents` | Community incidents |

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Hono v4 (TypeScript) on Cloudflare Workers |
| Frontend | Vanilla JS SPA + Tailwind CSS CDN |
| Charts | Chart.js v4 |
| Icons | Font Awesome 6 |
| Build | Vite + @hono/vite-cloudflare-pages |
| Runtime | Cloudflare Pages (Edge) |
| Process Mgr | PM2 (development) |

---

## 🗃️ Data Models

### User
```
id, email, password (hashed), name, phone, date_of_birth,
blood_type, allergies[], medical_history[], is_verified,
is_2fa_enabled, created_at
```

### EmergencyContact
```
id, user_id, name, phone, email, relationship,
notification_method (sms|email|whatsapp|push), created_at
```

### MenstrualCycle
```
id, user_id, period_start_date, period_end_date,
flow_intensity, notes, logged_at
```

### MoodLog
```
id, user_id, mood_score (1-10), energy_level (1-10),
stress_level (1-10), notes, logged_at
```

### Medication
```
id, user_id, name, dosage, frequency, category, reminder, created_at
```

### Appointment
```
id, user_id, doctor, specialty, date, time, location, notes, status
```

### Incident
```
id, user_id, incident_type, description, location {lat,lng,name},
is_anonymous, reported_at, status
```

### ForumThread
```
id, user_id, author, title, content, category, tags[],
upvotes, downvotes, views, reply_count, is_anonymous, created_at
```

### Geofence
```
id, user_id, name, lat, lng, radius, is_safe, alerts_enabled, created_at
```

---

## 🚀 Running Locally

```bash
# Install dependencies
npm install

# Build
npm run build

# Start with PM2
pm2 start ecosystem.config.cjs

# Or direct
npx wrangler pages dev dist --ip 0.0.0.0 --port 3000

# Test
curl http://localhost:3000
```

---

## 🔐 Security Notes

- Passwords hashed with djb2 algorithm (replace with bcrypt for production)
- JWT-style token sessions (in-memory, replace with signed JWTs for production)
- CORS enabled on all `/api/*` routes
- All health data scoped to authenticated user
- Anonymous posting supported for forum and incident reports

---

## 🔮 Recommended Next Steps

1. **Persistent Database** — Integrate Cloudflare D1 (SQLite) for data persistence across requests
2. **Real SMS/Email** — Wire Twilio for SOS alerts and email via SendGrid/Resend
3. **Real Maps** — Embed Google Maps or Mapbox for live geofencing and route display
4. **Push Notifications** — Firebase Cloud Messaging for SOS + medication reminders
5. **WebSocket Location** — Real-time location streaming for emergency contacts
6. **MFA / 2FA** — TOTP authenticator integration
7. **File Uploads** — Health record PDF uploads via Cloudflare R2
8. **AI Chatbot** — Crisis support bot using OpenAI API
9. **PWA** — Add service worker for offline SOS mode and installability
10. **Wearable Integration** — Apple Watch / WearOS SOS trigger via companion app

---

*Built with ❤️ for women's safety and wellbeing. SafeWell v1.0.0*
