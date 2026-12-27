const express = require('express');
const app = express();

const CONFIG = {
  pin: '4143',
  vanessa_key: 'kYZk1euOJYaq',
  sara_key: 'SwKEe5YbL4_m'
};

let STATE = {
  stage: 'fresh',
  week_of: new Date().toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric', timeZone:'Asia/Dubai' }),
  vanessa_items: {},
  sara_items: {}
};

let FAIL = {};

const CATALOGUE = [
  ["Eggs","Al Ain Farms white, large",2,1200],["Milk","Al Ain white 1L",2,850],
  ["Bread","Choithrams white sandwich",2,350],["Cheese","Kraft cheddar slices",1,1500],
  ["Butter","Al Ain unsalted 400g",1,1200],["Yogurt","Al Ain natural 500ml",2,450],
  ["Chicken","Fresh whole chicken 1.5kg",1,3500],["Beef","Ground beef 500g",1,1800],
  ["Fish","Fresh salmon fillet 500g",1,4200],["Tomatoes","Local vine tomatoes",2,350],
  ["Cucumbers","Local cucumbers",3,200],["Onions","Yellow onions 1kg",1,300],
  ["Garlic","Fresh garlic bulb",2,150],["Potatoes","White potatoes 2kg",1,600],
  ["Carrots","Fresh carrots 1kg",1,400],["Bell peppers","Mixed colors 1kg",1,600],
  ["Lettuce","Fresh romaine lettuce",2,300],["Broccoli","Fresh broccoli head",2,450],
  ["Rice","Basmati rice 2kg",1,1200],["Pasta","Penne pasta 500g",2,400],
  ["Olive oil","Extra virgin 500ml",1,1800],["Salt","Fine salt 500g",1,100],
  ["Sugar","White sugar 1kg",1,300],["Flour","All purpose flour 2kg",1,400],
  ["Tea","Lipton tea bags 25s",2,350],["Coffee","Nescafe Americana 100g",2,500],
  ["Juice","Orange juice 1L",2,600],["Water","Bottled water 1.5L",4,150],
  ["Soap","Dettol soap bar",3,250],["Shampoo","Head & Shoulders 250ml",1,600],
  ["Toothpaste","Colgate 150ml",2,300],["Tissue","Kleenex tissue box",2,300],
  ["Paper towels","Bounty roll",2,400],["Trash bags","Garbage bags 100L",1,450],
  ["Dish soap","Palmolive 500ml",1,300],["Laundry detergent","Persil liquid 1L",1,800],
  ["Jam","Strawberry jam 400g",1,500],["Peanut butter","Skippy 400g",1,600],
  ["Cereal","Corn Flakes 300g",2,400],["Honey","Local honey 500g",1,800],
  ["Almonds","Raw almonds 500g",1,1200],["Dates","Medjool dates 500g",2,1000],
  ["Chocolate","Cadbury dairy milk 150g",2,400],["Biscuits","Digestive biscuits 400g",2,350],
  ["Ice cream","Vanilla ice cream 1L",1,800],["Frozen veg","Mixed veg 500g",2,450],
  ["Canned beans","Kidney beans 400g",2,350],["Canned tomatoes","Chopped tomatoes 400g",2,400],
  ["Ketchup","Heinz ketchup 450g",1,450],["Mayonnaise","Best Foods mayo 300g",1,500],
  ["Hummus","Store hummus 300g",1,450]
];

const CSS = `
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f5f5f5;padding-bottom:140px}
.hdr{background:#fff;padding:15px 20px;border-bottom:1px solid #ddd;position:sticky;top:0;z-index:10}
.hdr h1{font-size:20px;color:#333}.hdr .sub{font-size:13px;color:#888;margin-top:3px}
.wrap{max-width:500px;margin:0 auto;padding:12px}
.item{background:#fff;padding:14px;margin:8px 0;border-radius:10px;border:1px solid #e0e0e0;display:flex;align-items:center;gap:12px}
.item-info{flex:1}.item-name{font-weight:600;font-size:15px;color:#222}
.item-pack{font-size:12px;color:#888;margin-top:2px}.item-price{font-size:12px;color:#2e7d32;font-weight:600;margin-top:2px}
.qty{width:60px;padding:8px;border:1.5px solid #ddd;border-radius:8px;font-size:16px;text-align:center}
.qty:focus{outline:none;border-color:#1976d2}
.btn{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);width:calc(100% - 40px);max-width:460px;padding:16px;border:none;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer;color:#fff}
.btn-v{background:#4CAF50}.btn-s{background:#FF9800}
.modal{position:fixed;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:100}
.modal-box{background:#fff;padding:30px;border-radius:16px;text-align:center;width:280px}
.modal-box h2{margin-bottom:8px;font-size:20px}.modal-box p{font-size:13px;color:#888;margin-bottom:20px}
.pin-in{font-size:24px;letter-spacing:8px;text-align:center;padding:12px;border:2px solid #ddd;border-radius:10px;width:160px}
.pin-in:focus{outline:none;border-color:#1976d2}
.pin-btn{margin-top:15px;padding:12px 30px;background:#1976d2;color:#fff;border:none;border-radius:8px;font-size:16px;cursor:pointer;width:100%}
.done-box{max-width:400px;margin:60px auto;background:#fff;padding:30px;border-radius:16px;text-align:center}
.done-box h2{font-size:22px;color:#2e7d32;margin-bottom:10px}.done-box p{color:#666;font-size:14px}
.err{color:#c62828;font-size:13px;margin-top:8px}
</style>`;

function checkRate(key) {
  if (!FAIL[key]) FAIL[key] = { n:0, until:0 };
  if (Date.now() < FAIL[key].until) return false;
  if (FAIL[key].n >= 5) { FAIL[key].until = Date.now()+30*60*1000; return false; }
  return true;
}

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html><html><head><title>Grocery Portal</title>${CSS}</head><body>
  <div class="hdr"><h1>🛒 Grocery Portal</h1><div class="sub">Week of ${STATE.week_of} · ${STATE.stage}</div></div>
  <div class="wrap" style="text-align:center;padding-top:40px;color:#666">
    <p style="font-size:48px">🛒</p><p style="margin-top:20px;font-size:16px">Use your personal link to access the grocery list.</p>
  </div></body></html>`);
});

app.get('/v', (req, res) => {
  if (req.query.k !== CONFIG.vanessa_key) return res.status(403).send('Invalid link');
  if (STATE.stage === 'vanessa_done' || STATE.stage === 'sara_done') {
    return res.send(`<!DOCTYPE html><html><head><title>Done</title>${CSS}</head><body>
    <div class="done-box"><h2>✓ Submitted!</h2><p>Your picks have been sent to Sara. Thank you!</p></div></body></html>`);
  }
  const rows = CATALOGUE.map((item,i) => `
  <div class="item"><div class="item-info"><div class="item-name">${item[0]}</div><div class="item-pack">${item[1]}</div></div>
  <input class="qty" type="number" name="q${i}" min="0" placeholder="0" value="${STATE.vanessa_items[i]||0}"></div>`).join('');
  res.send(`<!DOCTYPE html><html><head><title>Vanessa - Groceries</title>${CSS}</head><body>
  <div id="pm" class="modal"><div class="modal-box"><h2>🔐 PIN Required</h2><p>Enter the PIN Ahmed gave you</p>
  <input class="pin-in" type="password" id="pin" maxlength="6" placeholder="••••">
  <div class="err" id="pe"></div><button class="pin-btn" onclick="chkPin()">Enter</button></div></div>
  <div id="main" style="display:none">
  <div class="hdr"><h1>👋 Hi Vanessa</h1><div class="sub">Pick what we need this week</div></div>
  <div class="wrap"><form id="gf" method="post" action="/v/submit?k=${CONFIG.vanessa_key}">${rows}</form></div>
  <button class="btn btn-v" onclick="document.getElementById('gf').submit()">✓ Done — Send to Sara</button></div>
  <script>
  function chkPin(){fetch('/pc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:document.getElementById('pin').value,role:'v'})})
  .then(r=>r.json()).then(d=>{if(d.ok){document.getElementById('pm').style.display='none';document.getElementById('main').style.display='block';}else{document.getElementById('pe').textContent=d.msg;}});}
  document.getElementById('pin').addEventListener('keyup',function(e){if(e.key==='Enter')chkPin();});
  </script></body></html>`);
});

app.post('/pc', (req, res) => {
  const {pin, role} = req.body;
  const key = role+'_pin';
  if (!checkRate(key)) return res.json({ok:false, msg:'Too many attempts. Wait 30 min.'});
  if (pin !== CONFIG.pin) { FAIL[key].n++; return res.json({ok:false, msg:'Wrong PIN. Try again.'}); }
  FAIL[key] = {n:0, until:0};
  res.json({ok:true});
});

app.post('/v/submit', (req, res) => {
  if (req.query.k !== CONFIG.vanessa_key) return res.status(403).send('Invalid link');
  CATALOGUE.forEach((_,i) => { const q=parseInt(req.body[`q${i}`])||0; if(q>0) STATE.vanessa_items[i]=q; });
  STATE.stage = 'vanessa_done';
  res.send(`<!DOCTYPE html><html><head><title>Done</title>${CSS}</head><body>
  <div class="done-box"><h2>✓ Submitted!</h2><p>Your picks have been sent to Sara. Thank you Vanessa! 🛒</p></div></body></html>`);
});

app.get('/s', (req, res) => {
  if (req.query.k !== CONFIG.sara_key) return res.status(403).send('Invalid link');
  if (STATE.stage === 'fresh') return res.send(`<!DOCTYPE html><html><head><title>Waiting</title>${CSS}</head><body>
  <div class="done-box"><h2>⏳ Not ready yet</h2><p>Waiting for Vanessa to submit her picks first.</p></div></body></html>`);
  if (STATE.stage === 'sara_done') return res.send(`<!DOCTYPE html><html><head><title>Done</title>${CSS}</head><body>
  <div class="done-box"><h2>✓ Approved!</h2><p>Grocery list is ready. Ahmed has been notified.</p></div></body></html>`);

  const picked = Object.keys(STATE.vanessa_items).filter(i=>STATE.vanessa_items[i]>0);
  const total = picked.reduce((s,i)=>s+(CATALOGUE[i][3]||0)*STATE.vanessa_items[i],0);
  const rows = picked.map(i=>`
  <div class="item"><div class="item-info"><div class="item-name">${CATALOGUE[i][0]}</div>
  <div class="item-pack">${CATALOGUE[i][1]}</div>
  <div class="item-price">AED ${(CATALOGUE[i][3]/100).toFixed(2)} · Vanessa: ${STATE.vanessa_items[i]}</div></div>
  <input class="qty" type="number" name="q${i}" min="0" value="${STATE.sara_items[i]||STATE.vanessa_items[i]}" data-price="${CATALOGUE[i][3]||0}" onchange="upd()"></div>`).join('');

  res.send(`<!DOCTYPE html><html><head><title>Sara - Review</title>${CSS}</head><body>
  <div id="pm" class="modal"><div class="modal-box"><h2>🔐 PIN Required</h2><p>Enter the PIN Ahmed gave you</p>
  <input class="pin-in" type="password" id="pin" maxlength="6" placeholder="••••">
  <div class="err" id="pe"></div><button class="pin-btn" onclick="chkPin()">Enter</button></div></div>
  <div id="main" style="display:none">
  <div class="hdr"><h1>👋 Hi Sara</h1><div class="sub">Review Vanessa's picks · Est. <span id="tot">AED ${(total/100).toFixed(2)}</span></div></div>
  <div class="wrap"><form id="gf" method="post" action="/s/submit?k=${CONFIG.sara_key}">${rows}</form></div>
  <button class="btn btn-s" onclick="document.getElementById('gf').submit()">✓ Approve & Done</button></div>
  <script>
  function chkPin(){fetch('/pc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:document.getElementById('pin').value,role:'s'})})
  .then(r=>r.json()).then(d=>{if(d.ok){document.getElementById('pm').style.display='none';document.getElementById('main').style.display='block';}else{document.getElementById('pe').textContent=d.msg;}});}
  document.getElementById('pin').addEventListener('keyup',function(e){if(e.key==='Enter')chkPin();});
  function upd(){var t=0;document.querySelectorAll('input.qty').forEach(function(el){t+=(parseInt(el.value)||0)*parseInt(el.dataset.price||0);});document.getElementById('tot').textContent='AED '+(t/100).toFixed(2);}
  </script></body></html>`);
});

app.post('/s/submit', (req, res) => {
  if (req.query.k !== CONFIG.sara_key) return res.status(403).send('Invalid link');
  Object.keys(STATE.vanessa_items).forEach(i=>{const q=parseInt(req.body[`q${i}`]);if(!isNaN(q))STATE.sara_items[i]=q;});
  STATE.stage='sara_done';
  const total=Object.keys(STATE.sara_items).reduce((s,i)=>s+(CATALOGUE[i][3]||0)*STATE.sara_items[i],0);
  res.send(`<!DOCTYPE html><html><head><title>Approved</title>${CSS}</head><body>
  <div class="done-box"><h2>✓ Approved!</h2><p>Estimated total: <strong>AED ${(total/100).toFixed(2)}</strong><br><br>Ahmed has been notified. Great job! 🛒</p></div></body></html>`);
});

app.post('/admin/reset', (req, res) => {
  const token=(req.headers['authorization']||'').split(' ')[1];
  if(token!==process.env.ADMIN_TOKEN) return res.status(401).send('Unauthorized');
  STATE={stage:'fresh',week_of:new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Dubai'}),vanessa_items:{},sara_items:{}};
  res.send('Reset done');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Grocery portal on port ${PORT}`));
module.exports = app;
