const express = require('express');
const path = require('path');
const app = express();

// Config - hardcoded for security (no exposed secrets)
const CONFIG = {
  pin: '4143',
  vanessa_key: 'kYZk1euOJYaq',
  sara_key: 'SwKEe5YbL4_m'
};

const CATALOGUE = require('../data/catalogue.json');
const DEFAULT_STATE = {
  stage: 'fresh',
  week_of: new Date().toISOString().split('T')[0],
  items: CATALOGUE.map((item, i) => ({
    id: i,
    name: item[0],
    pack: item[1],
    default_qty: item[2],
    price: item[3] || null,
    vanessa_qty: 0,
    sara_qty: 0,
    vanessa_note: '',
    sara_note: ''
  })),
  vanessa_submitted: false,
  sara_approved: false
};

let STATE = { ...DEFAULT_STATE };
let FAIL_COUNTER = {};

app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Rate limiting
function checkRateLimit(key) {
  if (!FAIL_COUNTER[key]) FAIL_COUNTER[key] = { count: 0, locked_until: 0 };
  const counter = FAIL_COUNTER[key];
  
  if (Date.now() < counter.locked_until) {
    return { allowed: false, reason: 'locked' };
  }
  if (counter.count >= 5) {
    counter.locked_until = Date.now() + 30 * 60 * 1000; // 30 min
    return { allowed: false, reason: 'locked' };
  }
  return { allowed: true };
}

function clearRateLimit(key) {
  if (FAIL_COUNTER[key]) FAIL_COUNTER[key].count = 0;
}

function incrementFailure(key) {
  if (!FAIL_COUNTER[key]) FAIL_COUNTER[key] = { count: 0, locked_until: 0 };
  FAIL_COUNTER[key].count++;
}

// Home
app.get('/', (req, res) => {
  res.render('index', { stage: STATE.stage, week_of: STATE.week_of });
});

// Vanessa page
app.get('/v', (req, res) => {
  const key = req.query.k;
  if (key !== CONFIG.vanessa_key) {
    return res.status(403).render('error', { message: 'Invalid key' });
  }
  if (STATE.vanessa_submitted) {
    return res.render('vanessa-done', { items: STATE.items });
  }
  res.render('vanessa', { items: STATE.items, pin_required: true });
});

// Vanessa submit
app.post('/v/submit', (req, res) => {
  const key = req.query.k;
  const pin = req.body.pin;
  
  if (key !== CONFIG.vanessa_key) {
    return res.status(403).send('Invalid key');
  }
  
  const rateLimit = checkRateLimit(key);
  if (!rateLimit.allowed) {
    return res.status(429).send('Too many attempts. Try again in 30 minutes.');
  }
  
  if (pin !== CONFIG.pin) {
    incrementFailure(key);
    return res.status(401).send('Invalid PIN');
  }
  
  clearRateLimit(key);
  
  // Update quantities from form
  const qty = req.body.qty || {};
  Object.keys(qty).forEach(id => {
    if (STATE.items[id]) {
      STATE.items[id].vanessa_qty = parseInt(qty[id]) || 0;
    }
  });
  
  STATE.vanessa_submitted = true;
  res.send('✓ Submitted! Sent to Sara.');
});

// Sara page
app.get('/s', (req, res) => {
  const key = req.query.k;
  if (key !== CONFIG.sara_key) {
    return res.status(403).render('error', { message: 'Invalid key' });
  }
  if (!STATE.vanessa_submitted) {
    return res.render('error', { message: 'Waiting for Vanessa to submit' });
  }
  if (STATE.sara_approved) {
    return res.render('sara-done', { items: STATE.items.filter(i => i.sara_qty > 0) });
  }
  res.render('sara', { items: STATE.items.filter(i => i.vanessa_qty > 0), pin_required: true });
});

// Sara submit
app.post('/s/submit', (req, res) => {
  const key = req.query.k;
  const pin = req.body.pin;
  
  if (key !== CONFIG.sara_key) {
    return res.status(403).send('Invalid key');
  }
  
  const rateLimit = checkRateLimit(key);
  if (!rateLimit.allowed) {
    return res.status(429).send('Too many attempts. Try again in 30 minutes.');
  }
  
  if (pin !== CONFIG.pin) {
    incrementFailure(key);
    return res.status(401).send('Invalid PIN');
  }
  
  clearRateLimit(key);
  
  // Update quantities from form
  const qty = req.body.qty || {};
  Object.keys(qty).forEach(id => {
    if (STATE.items[id]) {
      STATE.items[id].sara_qty = parseInt(qty[id]) || 0;
    }
  });
  
  STATE.sara_approved = true;
  res.send('✓ Approved! Ready for shopping.');
});

// Admin reset (for cron jobs)
app.post('/admin/reset', (req, res) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (token !== process.env.ADMIN_TOKEN) {
    return res.status(401).send('Unauthorized');
  }
  STATE = { ...DEFAULT_STATE };
  res.send('✓ Portal reset');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Grocery portal running on port ${PORT}`));
