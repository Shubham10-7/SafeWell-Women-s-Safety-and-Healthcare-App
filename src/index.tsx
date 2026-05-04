import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

app.use('*', logger())
app.use('/api/*', cors())
app.use('/static/*', serveStatic({ root: './' }))

// ─── In-memory stores (edge-compatible, ephemeral) ────────────────────────────
const users: Record<string, any> = {}
const sessions: Record<string, any> = {}
const emergencyContacts: Record<string, any[]> = {}
const sosAlerts: any[] = []
const cycleData: Record<string, any[]> = {}
const symptoms: Record<string, any[]> = {}
const medications: Record<string, any[]> = {}
const appointments: Record<string, any[]> = {}
const moodLogs: Record<string, any[]> = {}
const forumThreads: any[] = []
const forumComments: Record<string, any[]> = {}
const incidentReports: any[] = []
const geofences: Record<string, any[]> = {}
const safeZones: Record<string, any[]> = {}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}
function hashPass(p: string) {
  let h = 0
  for (let i = 0; i < p.length; i++) { h = ((h << 5) - h) + p.charCodeAt(i); h |= 0 }
  return Math.abs(h).toString(16)
}
function getUser(req: Request) {
  const auth = req.headers.get('Authorization') || ''
  const token = auth.replace('Bearer ', '')
  return sessions[token] ? users[sessions[token]] : null
}

// ─── Static pages ─────────────────────────────────────────────────────────────
app.get('/', (c) => c.html(getIndexHtml()))
app.get('/dashboard', (c) => c.html(getIndexHtml()))
app.get('/health', (c) => c.html(getIndexHtml()))
app.get('/safety', (c) => c.html(getIndexHtml()))
app.get('/community', (c) => c.html(getIndexHtml()))
app.get('/locations', (c) => c.html(getIndexHtml()))
app.get('/profile', (c) => c.html(getIndexHtml()))
app.get('/login', (c) => c.html(getIndexHtml()))
app.get('/register', (c) => c.html(getIndexHtml()))

// ═══════════════════════════════════════════════════════════════════════════════
//  AUTH ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════
app.post('/api/v1/auth/register', async (c) => {
  const body = await c.req.json()
  const { email, password, name, phone, date_of_birth } = body
  if (!email || !password || !name) return c.json({ error: 'Missing required fields' }, 400)
  if (Object.values(users).find((u: any) => u.email === email))
    return c.json({ error: 'Email already registered' }, 409)
  const id = genId()
  users[id] = { id, email, password: hashPass(password), name, phone, date_of_birth,
    profile_photo: null, medical_history: [], is_verified: true, is_2fa_enabled: false,
    blood_type: '', allergies: [], created_at: new Date().toISOString() }
  emergencyContacts[id] = []
  cycleData[id] = []
  moodLogs[id] = []
  medications[id] = []
  appointments[id] = []
  symptoms[id] = []
  geofences[id] = []
  safeZones[id] = []
  const token = genId()
  sessions[token] = id
  return c.json({ success: true, token, user: { ...users[id], password: undefined } })
})

app.post('/api/v1/auth/login', async (c) => {
  const body = await c.req.json()
  const { email, password } = body
  const user = Object.values(users).find((u: any) => u.email === email && u.password === hashPass(password)) as any
  if (!user) return c.json({ error: 'Invalid credentials' }, 401)
  const token = genId()
  sessions[token] = user.id
  return c.json({ success: true, token, user: { ...user, password: undefined } })
})

app.post('/api/v1/auth/logout', async (c) => {
  const auth = c.req.header('Authorization') || ''
  const token = auth.replace('Bearer ', '')
  delete sessions[token]
  return c.json({ success: true })
})

app.get('/api/v1/auth/me', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ user: { ...user, password: undefined } })
})

app.put('/api/v1/auth/profile', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  Object.assign(users[user.id], body)
  return c.json({ success: true, user: { ...users[user.id], password: undefined } })
})

// ═══════════════════════════════════════════════════════════════════════════════
//  EMERGENCY ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════
app.post('/api/v1/emergency/sos', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  const alert = {
    id: genId(), user_id: user.id, user_name: user.name,
    location: body.location || null, status: 'active',
    message: body.message || 'SOS - Need help immediately!',
    contacts_notified: (emergencyContacts[user.id] || []).length,
    created_at: new Date().toISOString(),
    countdown: body.countdown || 10,
    incident_type: body.incident_type || 'emergency'
  }
  sosAlerts.push(alert)
  return c.json({ success: true, alert, message: `SOS triggered! ${alert.contacts_notified} contacts notified.` })
})

app.put('/api/v1/emergency/sos/:id/cancel', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.param('id')
  const alert = sosAlerts.find(a => a.id === id && a.user_id === user.id)
  if (!alert) return c.json({ error: 'Alert not found' }, 404)
  alert.status = 'cancelled'
  alert.cancelled_at = new Date().toISOString()
  return c.json({ success: true, alert })
})

app.get('/api/v1/emergency/sos/history', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const history = sosAlerts.filter(a => a.user_id === user.id).reverse()
  return c.json({ history })
})

app.get('/api/v1/emergency/contacts', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ contacts: emergencyContacts[user.id] || [] })
})

app.post('/api/v1/emergency/contacts', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  const contact = { id: genId(), ...body, user_id: user.id, created_at: new Date().toISOString() }
  if (!emergencyContacts[user.id]) emergencyContacts[user.id] = []
  emergencyContacts[user.id].push(contact)
  return c.json({ success: true, contact })
})

app.delete('/api/v1/emergency/contacts/:id', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.param('id')
  emergencyContacts[user.id] = (emergencyContacts[user.id] || []).filter((c: any) => c.id !== id)
  return c.json({ success: true })
})

// ═══════════════════════════════════════════════════════════════════════════════
//  HEALTH ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════
app.post('/api/v1/health/cycle/log', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  const entry = { id: genId(), user_id: user.id, ...body, logged_at: new Date().toISOString() }
  if (!cycleData[user.id]) cycleData[user.id] = []
  cycleData[user.id].push(entry)
  return c.json({ success: true, entry })
})

app.get('/api/v1/health/cycle', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const cycles = cycleData[user.id] || []
  return c.json({ cycles })
})

app.get('/api/v1/health/cycle/predictions', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const cycles = cycleData[user.id] || []
  const now = new Date()
  // Simple prediction algorithm
  let avgCycleLength = 28
  if (cycles.length >= 2) {
    const lengths = []
    for (let i = 1; i < cycles.length; i++) {
      const diff = (new Date(cycles[i].period_start_date).getTime() - new Date(cycles[i-1].period_start_date).getTime()) / 86400000
      if (diff > 0 && diff < 60) lengths.push(diff)
    }
    if (lengths.length > 0) avgCycleLength = Math.round(lengths.reduce((a,b)=>a+b,0) / lengths.length)
  }
  const lastCycle = cycles[cycles.length - 1]
  const lastStart = lastCycle ? new Date(lastCycle.period_start_date) : new Date()
  const nextPeriod = new Date(lastStart.getTime() + avgCycleLength * 86400000)
  const ovulation = new Date(nextPeriod.getTime() - 14 * 86400000)
  const fertileStart = new Date(ovulation.getTime() - 5 * 86400000)
  const fertileEnd = new Date(ovulation.getTime() + 1 * 86400000)
  const cycleDay = Math.ceil((now.getTime() - lastStart.getTime()) / 86400000)
  return c.json({
    predictions: {
      next_period: nextPeriod.toISOString().slice(0,10),
      ovulation_date: ovulation.toISOString().slice(0,10),
      fertile_window: { start: fertileStart.toISOString().slice(0,10), end: fertileEnd.toISOString().slice(0,10) },
      avg_cycle_length: avgCycleLength,
      current_cycle_day: cycleDay > 0 ? cycleDay : 1,
      phase: cycleDay <= 5 ? 'menstrual' : cycleDay <= 13 ? 'follicular' : cycleDay <= 16 ? 'ovulation' : 'luteal'
    }
  })
})

app.post('/api/v1/health/symptoms/log', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  const entry = { id: genId(), user_id: user.id, ...body, logged_at: new Date().toISOString() }
  if (!symptoms[user.id]) symptoms[user.id] = []
  symptoms[user.id].push(entry)
  return c.json({ success: true, entry })
})

app.get('/api/v1/health/symptoms', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ symptoms: (symptoms[user.id] || []).slice(-30).reverse() })
})

app.post('/api/v1/health/mood/log', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  const entry = { id: genId(), user_id: user.id, ...body, logged_at: new Date().toISOString() }
  if (!moodLogs[user.id]) moodLogs[user.id] = []
  moodLogs[user.id].push(entry)
  return c.json({ success: true, entry })
})

app.get('/api/v1/health/mood', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ moods: (moodLogs[user.id] || []).slice(-30).reverse() })
})

app.post('/api/v1/health/medication', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  const med = { id: genId(), user_id: user.id, ...body, created_at: new Date().toISOString() }
  if (!medications[user.id]) medications[user.id] = []
  medications[user.id].push(med)
  return c.json({ success: true, medication: med })
})

app.get('/api/v1/health/medication', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ medications: medications[user.id] || [] })
})

app.delete('/api/v1/health/medication/:id', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.param('id')
  medications[user.id] = (medications[user.id] || []).filter((m: any) => m.id !== id)
  return c.json({ success: true })
})

app.post('/api/v1/health/appointment', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  const appt = { id: genId(), user_id: user.id, ...body, status: 'scheduled', created_at: new Date().toISOString() }
  if (!appointments[user.id]) appointments[user.id] = []
  appointments[user.id].push(appt)
  return c.json({ success: true, appointment: appt })
})

app.get('/api/v1/health/appointments', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ appointments: (appointments[user.id] || []).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime()) })
})

app.get('/api/v1/health/analytics', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const moods = moodLogs[user.id] || []
  const cycles = cycleData[user.id] || []
  const meds = medications[user.id] || []
  const sym = symptoms[user.id] || []
  const moodData = moods.slice(-7).map((m: any) => ({ date: m.logged_at?.slice(0,10), mood: m.mood_score || 5, energy: m.energy_level || 5 }))
  return c.json({
    analytics: {
      total_cycles_logged: cycles.length,
      total_mood_entries: moods.length,
      total_medications: meds.length,
      total_symptoms_logged: sym.length,
      avg_mood: moods.length ? Math.round(moods.reduce((a: number, m: any) => a + (m.mood_score || 5), 0) / moods.length * 10) / 10 : null,
      mood_trend: moodData,
      symptom_frequency: sym.reduce((acc: any, s: any) => {
        if (s.symptoms) s.symptoms.forEach((sym: string) => { acc[sym] = (acc[sym] || 0) + 1 })
        return acc
      }, {})
    }
  })
})

// ═══════════════════════════════════════════════════════════════════════════════
//  LOCATIONS ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════
const hospitals = [
  { id:'h1', name:'City General Hospital', type:'hospital', specialty:['emergency','general','gynecology'], lat:40.7128, lng:-74.0060, rating:4.5, wait_time:'15 min', address:'123 Main St', phone:'+1-555-0101', telemedicine:true, open_24h:true },
  { id:'h2', name:"Women's Health Clinic", type:'clinic', specialty:['gynecology','obstetrics','mental health'], lat:40.7148, lng:-74.0040, rating:4.8, wait_time:'30 min', address:'456 Park Ave', phone:'+1-555-0102', telemedicine:true, open_24h:false },
  { id:'h3', name:'Sunrise Medical Center', type:'hospital', specialty:['emergency','general','cardiology'], lat:40.7108, lng:-74.0080, rating:4.2, wait_time:'45 min', address:'789 Broadway', phone:'+1-555-0103', telemedicine:false, open_24h:true },
  { id:'h4', name:'Mental Wellness Institute', type:'clinic', specialty:['mental health','counseling','psychiatry'], lat:40.7158, lng:-74.0020, rating:4.7, wait_time:'By appt', address:'321 Health Blvd', phone:'+1-555-0104', telemedicine:true, open_24h:false },
  { id:'h5', name:'SafeCare Emergency Center', type:'emergency', specialty:['emergency','trauma','surgery'], lat:40.7098, lng:-74.0100, rating:4.3, wait_time:'10 min', address:'555 Emergency Ave', phone:'+1-555-0105', telemedicine:false, open_24h:true },
  { id:'h6', name:'Family Health Partners', type:'clinic', specialty:['general','pediatrics','womens health'], lat:40.7168, lng:-74.0010, rating:4.6, wait_time:'20 min', address:'222 Family St', phone:'+1-555-0106', telemedicine:true, open_24h:false },
]

const washrooms = [
  { id:'w1', name:'Central Park Restroom', type:'washroom', lat:40.7140, lng:-74.0050, rating:4.2, accessible:true, menstrual_products:true, clean_rating:4.5, address:'Central Park, Block A' },
  { id:'w2', name:'Union Square Facilities', type:'washroom', lat:40.7125, lng:-74.0065, rating:3.8, accessible:true, menstrual_products:false, clean_rating:3.5, address:'Union Square Station' },
  { id:'w3', name:'Grand Central Comfort Rooms', type:'washroom', lat:40.7145, lng:-74.0035, rating:4.7, accessible:true, menstrual_products:true, clean_rating:4.8, address:'Grand Central Terminal' },
]

const pharmacies = [
  { id:'p1', name:'HealthFirst Pharmacy', type:'pharmacy', lat:40.7130, lng:-74.0055, rating:4.4, address:'100 Health St', phone:'+1-555-0201', open_24h:true, delivery:true },
  { id:'p2', name:'MediCare Plus', type:'pharmacy', lat:40.7138, lng:-74.0045, rating:4.1, address:'200 Care Ave', phone:'+1-555-0202', open_24h:false, delivery:true },
  { id:'p3', name:'QuickScript Pharmacy', type:'pharmacy', lat:40.7118, lng:-74.0070, rating:4.6, address:'300 Script Ln', phone:'+1-555-0203', open_24h:true, delivery:false },
]

const helplines = [
  { id:'hl1', name:'National Domestic Violence Hotline', number:'1-800-799-7233', available:'24/7', category:'domestic_violence', description:'Crisis support for domestic violence survivors' },
  { id:'hl2', name:'National Sexual Assault Hotline', number:'1-800-656-4673', available:'24/7', category:'sexual_assault', description:'Support for sexual assault survivors' },
  { id:'hl3', name:'Crisis Text Line', number:'Text HOME to 741741', available:'24/7', category:'mental_health', description:'Text-based crisis counseling' },
  { id:'hl4', name:'National Suicide Prevention Lifeline', number:'988', available:'24/7', category:'suicide_prevention', description:'Suicide and mental health crisis support' },
  { id:'hl5', name:'Childhelp National Child Abuse Hotline', number:'1-800-422-4453', available:'24/7', category:'child_abuse', description:'Support for child abuse situations' },
  { id:'hl6', name:'RAINN National Sexual Violence Resource Center', number:'1-800-656-4673', available:'24/7', category:'sexual_violence', description:'Resources for sexual violence survivors' },
  { id:'hl7', name:'National Alliance on Mental Illness (NAMI)', number:'1-800-950-6264', available:'Mon-Fri 10AM-10PM EST', category:'mental_health', description:'Mental health support and resources' },
]

app.get('/api/v1/locations/hospitals', (c) => {
  const specialty = c.req.query('specialty')
  let results = hospitals
  if (specialty) results = hospitals.filter(h => h.specialty.some(s => s.toLowerCase().includes(specialty.toLowerCase())))
  return c.json({ locations: results, count: results.length })
})

app.get('/api/v1/locations/washrooms', (c) => c.json({ locations: washrooms, count: washrooms.length }))
app.get('/api/v1/locations/pharmacies', (c) => c.json({ locations: pharmacies, count: pharmacies.length }))

app.get('/api/v1/locations/safe-zones', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ safe_zones: safeZones[user.id] || [] })
})

app.post('/api/v1/locations/geofence', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  const gf = { id: genId(), user_id: user.id, ...body, created_at: new Date().toISOString() }
  if (!geofences[user.id]) geofences[user.id] = []
  geofences[user.id].push(gf)
  return c.json({ success: true, geofence: gf })
})

app.get('/api/v1/locations/geofences', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ geofences: geofences[user.id] || [] })
})

app.delete('/api/v1/locations/geofence/:id', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.param('id')
  geofences[user.id] = (geofences[user.id] || []).filter((g: any) => g.id !== id)
  return c.json({ success: true })
})

app.get('/api/v1/locations/heat-map', (c) => {
  const points = incidentReports.filter(r => r.location).map(r => ({
    lat: r.location.lat, lng: r.location.lng, weight: 1, type: r.incident_type
  }))
  return c.json({ heat_map: points })
})

// ═══════════════════════════════════════════════════════════════════════════════
//  COMMUNITY ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════
app.get('/api/v1/community/forum/threads', (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const limit = 10
  const category = c.req.query('category')
  let threads = [...forumThreads]
  if (category) threads = threads.filter(t => t.category === category)
  threads = threads.reverse()
  return c.json({
    threads: threads.slice((page-1)*limit, page*limit),
    total: threads.length,
    page,
    pages: Math.ceil(threads.length / limit)
  })
})

app.post('/api/v1/community/forum/threads', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  const thread = {
    id: genId(), user_id: user.id,
    author: body.anonymous ? 'Anonymous' : user.name,
    title: body.title, content: body.content,
    category: body.category || 'general',
    tags: body.tags || [],
    upvotes: 0, downvotes: 0, views: 0, reply_count: 0,
    is_anonymous: body.anonymous || false,
    created_at: new Date().toISOString()
  }
  forumThreads.push(thread)
  forumComments[thread.id] = []
  return c.json({ success: true, thread })
})

app.get('/api/v1/community/forum/threads/:id', (c) => {
  const id = c.req.param('id')
  const thread = forumThreads.find(t => t.id === id)
  if (!thread) return c.json({ error: 'Thread not found' }, 404)
  thread.views++
  const comments = forumComments[id] || []
  return c.json({ thread, comments })
})

app.post('/api/v1/community/forum/comments', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  const comment = {
    id: genId(), thread_id: body.thread_id, user_id: user.id,
    author: body.anonymous ? 'Anonymous' : user.name,
    content: body.content, upvotes: 0,
    is_anonymous: body.anonymous || false,
    created_at: new Date().toISOString()
  }
  if (!forumComments[body.thread_id]) forumComments[body.thread_id] = []
  forumComments[body.thread_id].push(comment)
  const thread = forumThreads.find(t => t.id === body.thread_id)
  if (thread) thread.reply_count++
  return c.json({ success: true, comment })
})

app.post('/api/v1/community/forum/vote', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const body = await c.req.json()
  const thread = forumThreads.find(t => t.id === body.thread_id)
  if (thread) {
    if (body.vote === 'up') thread.upvotes++
    else thread.downvotes++
  }
  return c.json({ success: true })
})

app.get('/api/v1/community/crisis-helplines', (c) => {
  const category = c.req.query('category')
  let lines = helplines
  if (category) lines = helplines.filter(h => h.category === category)
  return c.json({ helplines: lines })
})

// ═══════════════════════════════════════════════════════════════════════════════
//  SAFETY ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════
app.get('/api/v1/safety/dashboard', async (c) => {
  const user = getUser(c.req.raw)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  const userAlerts = sosAlerts.filter(a => a.user_id === user.id)
  const activeAlerts = userAlerts.filter(a => a.status === 'active')
  const contacts = emergencyContacts[user.id] || []
  const cycles = cycleData[user.id] || []
  const lastMoods = (moodLogs[user.id] || []).slice(-7)
  return c.json({
    dashboard: {
      sos_alerts_total: userAlerts.length,
      active_alerts: activeAlerts.length,
      emergency_contacts: contacts.length,
      cycles_logged: cycles.length,
      avg_mood_7d: lastMoods.length ? (lastMoods.reduce((a: number, m: any) => a + (m.mood_score || 5), 0) / lastMoods.length).toFixed(1) : null,
      recent_incidents: incidentReports.filter(r => r.user_id === user.id).slice(-5),
      safety_score: Math.max(30, Math.min(100, 70 + (contacts.length * 5) - (userAlerts.length * 2)))
    }
  })
})

app.post('/api/v1/safety/report-incident', async (c) => {
  const user = getUser(c.req.raw)
  const body = await c.req.json()
  const report = {
    id: genId(),
    user_id: user?.id || 'anonymous',
    incident_type: body.incident_type,
    description: body.description,
    location: body.location || null,
    is_anonymous: body.anonymous !== false,
    reported_at: new Date().toISOString(),
    status: 'reported'
  }
  incidentReports.push(report)
  return c.json({ success: true, report, message: 'Incident reported. Thank you for keeping the community safe.' })
})

app.get('/api/v1/safety/incidents', (c) => {
  const recent = incidentReports.slice(-20).reverse().map(r => ({
    ...r,
    user_id: r.is_anonymous ? 'anonymous' : r.user_id,
    location: r.location
  }))
  return c.json({ incidents: recent })
})

app.get('/api/v1/safety/risk-assessment', (c) => {
  const score = Math.floor(Math.random() * 40) + 30
  const level = score > 70 ? 'high' : score > 50 ? 'medium' : 'low'
  return c.json({
    risk_assessment: {
      score,
      level,
      factors: level === 'low' ? ['Well-lit area', 'High foot traffic', 'Police presence nearby'] :
                level === 'medium' ? ['Moderate foot traffic', 'Some incidents reported nearby'] :
                ['Low foot traffic', 'Multiple incidents reported', 'Poor lighting'],
      tips: ['Stay aware of surroundings', 'Keep phone charged', 'Share location with trusted contacts'],
      nearby_safe_spots: hospitals.slice(0,2).map(h => ({ name: h.name, address: h.address, distance: '0.5 km' }))
    }
  })
})

// ═══════════════════════════════════════════════════════════════════════════════
//  SEED DEMO DATA
// ═══════════════════════════════════════════════════════════════════════════════
;(function seedDemoData() {
  const demoId = 'demo-user-001'
  if (!users[demoId]) {
    users[demoId] = {
      id: demoId, email: 'demo@safewell.app', password: hashPass('demo1234'),
      name: 'Sarah Johnson', phone: '+1-555-0100', date_of_birth: '1995-03-15',
      profile_photo: null, medical_history: ['Endometriosis', 'Anxiety'],
      blood_type: 'O+', allergies: ['Penicillin'], is_verified: true, is_2fa_enabled: false,
      created_at: new Date().toISOString()
    }
    emergencyContacts[demoId] = [
      { id: 'ec1', user_id: demoId, name: 'Emma Johnson', phone: '+1-555-0111', email: 'emma@example.com', relationship: 'Sister', notification_method: 'sms', created_at: new Date().toISOString() },
      { id: 'ec2', user_id: demoId, name: 'Michael Chen', phone: '+1-555-0112', email: 'michael@example.com', relationship: 'Friend', notification_method: 'email', created_at: new Date().toISOString() },
      { id: 'ec3', user_id: demoId, name: 'Lisa Patel', phone: '+1-555-0113', email: 'lisa@example.com', relationship: 'Roommate', notification_method: 'whatsapp', created_at: new Date().toISOString() },
    ]
    const now = new Date()
    cycleData[demoId] = [
      { id: 'cy1', user_id: demoId, period_start_date: new Date(now.getTime() - 56*86400000).toISOString().slice(0,10), period_end_date: new Date(now.getTime() - 51*86400000).toISOString().slice(0,10), flow_intensity: 'medium', cycle_length: 28, logged_at: new Date(now.getTime() - 56*86400000).toISOString() },
      { id: 'cy2', user_id: demoId, period_start_date: new Date(now.getTime() - 28*86400000).toISOString().slice(0,10), period_end_date: new Date(now.getTime() - 23*86400000).toISOString().slice(0,10), flow_intensity: 'heavy', cycle_length: 28, logged_at: new Date(now.getTime() - 28*86400000).toISOString() },
    ]
    medications[demoId] = [
      { id: 'med1', user_id: demoId, name: 'Ibuprofen', dosage: '400mg', frequency: 'As needed', category: 'pain_relief', reminder: true, created_at: new Date().toISOString() },
      { id: 'med2', user_id: demoId, name: 'Vitamin D3', dosage: '2000 IU', frequency: 'Daily', category: 'supplement', reminder: true, created_at: new Date().toISOString() },
    ]
    appointments[demoId] = [
      { id: 'ap1', user_id: demoId, doctor: 'Dr. Maria Santos', specialty: 'Gynecology', date: new Date(now.getTime() + 7*86400000).toISOString().slice(0,10), time: '10:00 AM', location: "Women's Health Clinic", status: 'scheduled', notes: 'Annual checkup', created_at: new Date().toISOString() },
    ]
    for (let i = 6; i >= 0; i--) {
      moodLogs[demoId] = moodLogs[demoId] || []
      moodLogs[demoId].push({ id: genId(), user_id: demoId, mood_score: Math.floor(Math.random()*4)+5, energy_level: Math.floor(Math.random()*3)+5, stress_level: Math.floor(Math.random()*4)+2, notes: '', logged_at: new Date(now.getTime() - i*86400000).toISOString() })
    }
    symptoms[demoId] = [
      { id: 's1', user_id: demoId, date: new Date(now.getTime() - 2*86400000).toISOString().slice(0,10), symptoms: ['cramps', 'fatigue'], severity: 'moderate', notes: '', logged_at: new Date(now.getTime() - 2*86400000).toISOString() },
    ]
    safeZones[demoId] = [
      { id: 'sz1', user_id: demoId, name: 'Home', lat: 40.7128, lng: -74.0060, radius: 200, is_safe: true, alerts_enabled: true },
      { id: 'sz2', user_id: demoId, name: 'Workplace', lat: 40.7580, lng: -73.9855, radius: 150, is_safe: true, alerts_enabled: true },
    ]
    geofences[demoId] = [
      { id: 'gf1', user_id: demoId, name: 'Danger Zone - Park', lat: 40.7090, lng: -74.0090, radius: 300, is_safe: false, alerts_enabled: true, created_at: new Date().toISOString() },
    ]
    // Demo forum threads
    const demoThreads = [
      { id: 'ft1', user_id: demoId, author: 'Anonymous', title: 'Tips for feeling safe during night commute?', content: "I often work late and have to commute home past midnight. Any tips for staying safe? I've tried the buddy system but sometimes that's not possible.", category: 'safety', tags: ['commute', 'night', 'safety'], upvotes: 47, downvotes: 0, views: 234, reply_count: 12, is_anonymous: true, created_at: new Date(now.getTime() - 3*86400000).toISOString() },
      { id: 'ft2', user_id: demoId, author: 'Sarah J.', title: 'Managing endometriosis pain - what works for you?', content: "I was diagnosed with endometriosis 2 years ago and still struggling to find what works. Heat pads help somewhat but the cramps are debilitating. Would love to hear what others have tried.", category: 'health', tags: ['endometriosis', 'chronic pain', 'treatment'], upvotes: 89, downvotes: 1, views: 512, reply_count: 28, is_anonymous: false, created_at: new Date(now.getTime() - 5*86400000).toISOString() },
      { id: 'ft3', user_id: demoId, author: 'Anonymous', title: 'How to talk to your partner about safety concerns?', content: "My partner doesn't understand why I need to share my location when I go out. Any advice on having this conversation without making it seem like I don't trust them?", category: 'relationships', tags: ['communication', 'safety', 'relationships'], upvotes: 34, downvotes: 0, views: 178, reply_count: 8, is_anonymous: true, created_at: new Date(now.getTime() - 7*86400000).toISOString() },
      { id: 'ft4', user_id: demoId, author: 'Dr. Priya', title: '[Expert] Menstrual health: What symptoms should worry you?', content: "As a gynecologist, I see many patients who dismiss concerning symptoms. Here's a guide to when you should seek medical attention. Heavy bleeding (soaking a pad every hour), severe pain that disrupts daily life, irregular cycles longer than 3 months all warrant a doctor visit.", category: 'health', tags: ['expert', 'menstrual health', 'symptoms'], upvotes: 156, downvotes: 2, views: 891, reply_count: 34, is_anonymous: false, created_at: new Date(now.getTime() - 10*86400000).toISOString() },
      { id: 'ft5', user_id: demoId, author: 'Anonymous', title: 'Anxiety about going out alone - looking for support', content: "After an incident last year, I've developed severe anxiety about going out alone. I know I need help but not sure where to start. Has anyone else dealt with this?", category: 'mental_health', tags: ['anxiety', 'trauma', 'support'], upvotes: 67, downvotes: 0, views: 345, reply_count: 19, is_anonymous: true, created_at: new Date(now.getTime() - 12*86400000).toISOString() },
      { id: 'ft6', user_id: demoId, author: 'Maya R.', title: 'Best apps for personal safety - a comprehensive review', content: "I've tested 15+ safety apps over the past year. Here's my honest review of each one, what works and what doesn't. SafeWell came out on top for combining health and safety features.", category: 'safety', tags: ['apps', 'review', 'technology'], upvotes: 112, downvotes: 3, views: 678, reply_count: 22, is_anonymous: false, created_at: new Date(now.getTime() - 15*86400000).toISOString() },
    ]
    demoThreads.forEach(t => {
      forumThreads.push(t)
      forumComments[t.id] = []
    })
    forumComments['ft1'] = [
      { id: 'fc1', thread_id: 'ft1', user_id: 'u2', author: 'Anonymous', content: "I always call a friend and keep them on the line. Having someone who knows where I am makes a huge difference.", upvotes: 23, is_anonymous: true, created_at: new Date(now.getTime() - 3*86400000 + 3600000).toISOString() },
      { id: 'fc2', thread_id: 'ft1', user_id: 'u3', author: 'Lisa M.', content: "I use the SafeWell SOS feature and have my emergency contacts set up. Also, I've learned a few self-defense moves which boosted my confidence.", upvotes: 18, is_anonymous: false, created_at: new Date(now.getTime() - 3*86400000 + 7200000).toISOString() },
    ]
    // Seed some incidents for heat map
    for (let i = 0; i < 8; i++) {
      incidentReports.push({
        id: genId(), user_id: 'anonymous', incident_type: ['harassment', 'theft', 'assault', 'suspicious_activity'][i % 4],
        description: 'Community reported incident', is_anonymous: true,
        location: { lat: 40.7128 + (Math.random()-0.5)*0.02, lng: -74.0060 + (Math.random()-0.5)*0.02 },
        reported_at: new Date(now.getTime() - Math.random()*30*86400000).toISOString(), status: 'reported'
      })
    }
    const demoToken = 'demo-token-001'
    sessions[demoToken] = demoId
  }
})()

function getIndexHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>SafeWell – Women's Safety & Healthcare App</title>
  <meta name="description" content="SafeWell combines safety features, health tracking, community support, and emergency response for women's wellbeing."/>
  <link rel="icon" href="/static/favicon.svg" type="image/svg+xml"/>
  <link rel="stylesheet" href="/static/style.css"/>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css"/>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          colors: {
            rose: { 50:'#fff1f2',100:'#ffe4e6',200:'#fecdd3',300:'#fda4af',400:'#fb7185',500:'#f43f5e',600:'#e11d48',700:'#be123c',800:'#9f1239',900:'#881337' },
            primary: { DEFAULT:'#e11d48',50:'#fff1f2',100:'#ffe4e6',500:'#f43f5e',600:'#e11d48',700:'#be123c' }
          }
        }
      }
    }
  </script>
</head>
<body class="bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 min-h-screen transition-colors duration-300">
  <div id="app">
    <div class="flex items-center justify-center min-h-screen">
      <div class="text-center">
        <div class="w-16 h-16 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p class="text-rose-500 font-semibold text-lg">Loading SafeWell...</p>
      </div>
    </div>
  </div>
  <script src="/static/app.js"></script>
</body>
</html>`
}

export default app
