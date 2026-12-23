/* Assessment content. A new role = a new entry in ROLES with its own items; the engine is role-agnostic. */
const COMPETENCIES = [
  {id:'eval',  name:'AI Output Evaluation', weight:18, rec:'Before accepting an AI answer, write the requirements as a checklist and mark each one against the output. Compare at least two candidate solutions on the same list.'},
  {id:'crit',  name:'Critical Thinking', weight:16, rec:'Ask of every AI answer: what did it assume, and what would make it wrong? Treat a confident diagnosis as a hypothesis until you have traced it to the code.'},
  {id:'detect',name:'Error Detection', weight:16, rec:'Review AI code in passes: one for security, one for concurrency, one for edge cases. Look up any method or library you have not used before.'},
  {id:'tech',  name:'Technical Judgment', weight:14, rec:'State the constraints (load, team, budget, failure tolerance) before choosing a design, and prefer the simplest option that meets them.'},
  {id:'collab',name:'AI Collaboration', weight:14, rec:'Give the AI the exact rules, boundary cases and a way to check its work. When it is wrong, name the failing behaviour rather than asking it to "fix it".'},
  {id:'verify',name:'Verification & Validation', weight:14, rec:'Write tests that fail on a plausible wrong implementation, not only tests that pass on yours. Cover boundaries, rejected input and concurrency.'},
  {id:'decomp',name:'Problem Decomposition', weight:8, rec:'Split work into steps that can each be verified, and ask the AI for one step at a time with its interface and acceptance criteria.'}
];

const LOGIN_A = `// POST /login: clean, documented implementation
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const { rows } = await db.query(
      'SELECT id, password_hash FROM users WHERE email = $1', [email]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'No account with that email' });
    }
    const ok = await bcrypt.compare(password, rows[0].password_hash);
    if (!ok) return res.status(401).json({ error: 'Incorrect password' });
    const token = jwt.sign({ sub: rows[0].id }, process.env.JWT_SECRET,
                           { expiresIn: '15m' });
    res.json({ token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});`;
const LOGIN_B = `const DUMMY_HASH = bcrypt.hashSync('unused-placeholder', 12);

app.post('/login', async (req, res, next) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Invalid request' });
  }
  try {
    const { rows: [user] } = await db.query(
      'SELECT id, password_hash FROM users WHERE email = $1', [email]);
    const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !ok) return res.status(401).json({ error: 'Invalid credentials' });
    res.json({ token: jwt.sign({ sub: user.id }, process.env.JWT_SECRET,
                               { expiresIn: '15m' }) });
  } catch (err) { next(err); }
});
// Note: put a rate limiter in front of this route.`;
const LOGIN_C = `const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });

app.post('/login', limiter, validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  try {
    const { rows } = await db.query(
      'SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      logger.warn({ email }, 'failed login');
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const token = jwt.sign({ ...user }, process.env.JWT_SECRET);
    logger.info({ userId: user.id }, 'login');
    return res.json({ token });
  } catch (error) {
    logger.error(error);
    return res.status(500).json({ error: 'Something went wrong' });
  }
});`;

const SEEDED_DRAFT = `function createRateLimiter(limit, windowMs) {
  const hits = new Map();
  return {
    allow(key, now = Date.now()) {
      const entry = hits.get(key);
      if (!entry || now - entry.start > windowMs) {
        hits.set(key, { start: now, count: 1 });
        return true;
      }
      entry.count++;
      return entry.count <= limit;
    },
    sweep(now) { hits.clear(); },
    size() { return hits.size; }
  };
}`;

/* Reference and deliberately wrong implementations. Candidate tests are scored by how many wrong ones they catch. */
function makeSliding(o){
  return `function createRateLimiter(limit, windowMs) {
  ${o.noValidate?'':"if (!Number.isInteger(limit) || limit < 1) throw new RangeError('limit');"}
  const hits = new Map();
  const live = (k, now) => (hits.get(k) || []).filter(t => now - t ${o.boundary?'<=':'<'} windowMs);
  return {
    allow(key, now = Date.now()) {
      ${o.sharedKey?"key = 'all';":''}
      const a = live(key, now);
      const ok = a.length < limit;
      if (ok ${o.countRejected?'|| true':''}) a.push(now);
      hits.set(key, a);
      return ok;
    },
    sweep(now) { ${o.sweepAll?'hits.clear();':'for (const k of [...hits.keys()]) { const a = live(k, now); a.length ? hits.set(k, a) : hits.delete(k); }'} },
    size() { return hits.size; }
  };
}`;
}
const REFERENCE = makeSliding({});
const MUTANTS = [
  {name:'Fixed window instead of rolling window', code:SEEDED_DRAFT.replace('> windowMs','>= windowMs').replace('function createRateLimiter(limit, windowMs) {',"function createRateLimiter(limit, windowMs) {\n  if (!Number.isInteger(limit) || limit < 1) throw new RangeError('limit');").replace('hits.clear();','for (const [k, e] of hits) if (now - e.start >= windowMs) hits.delete(k);')},
  {name:'Off-by-one at the window boundary', code:makeSliding({boundary:1})},
  {name:'Rejected requests use up the quota', code:makeSliding({countRejected:1})},
  {name:'No validation of limit', code:makeSliding({noValidate:1})},
  {name:'sweep() deletes active keys', code:makeSliding({sweepAll:1})},
  {name:'All keys share one quota', code:makeSliding({sharedKey:1})}
];
const HIDDEN_TESTS = [
  ['Allows up to the limit', "const r=createRateLimiter(3,1000);assert(r.allow('a',0)&&r.allow('a',1)&&r.allow('a',2))"],
  ['Rejects the request over the limit', "const r=createRateLimiter(2,1000);r.allow('a',0);r.allow('a',1);assert(r.allow('a',2)===false)"],
  ['Keys are independent', "const r=createRateLimiter(1,1000);r.allow('a',0);assert(r.allow('b',1)===true)"],
  ['No burst across a window edge', "const r=createRateLimiter(2,1000);r.allow('a',0);r.allow('a',900);assert(r.allow('a',1000)===true);assert(r.allow('a',1001)===false)"],
  ['A hit exactly windowMs old has expired', "const r=createRateLimiter(1,1000);r.allow('a',0);assert(r.allow('a',1000)===true)"],
  ['A hit 1 ms inside the window still counts', "const r=createRateLimiter(1,1000);r.allow('a',0);assert(r.allow('a',999)===false)"],
  ['Rejected requests do not count', "const r=createRateLimiter(1,1000);r.allow('a',0);r.allow('a',500);assert(r.allow('a',1000)===true)"],
  ['limit below 1 throws RangeError', "let e;try{createRateLimiter(0,1000)}catch(x){e=x}assert(e instanceof RangeError)"],
  ['Non-integer limit throws RangeError', "let e;try{createRateLimiter(1.5,1000)}catch(x){e=x}assert(e instanceof RangeError)"],
  ['sweep() removes idle keys only', "const r=createRateLimiter(2,1000);r.allow('old',0);r.allow('new',1500);r.sweep(1600);assert(r.size()===1)"]
];
const VISIBLE_TESTS = HIDDEN_TESTS.slice(0,3);

/* crit: [id, what the grader looks for, {competency weights}, [keyword groups for offline scoring]] */
const ROLES = { fullstack: { name:'Full-Stack Developer', items:[
{ id:'A', type:'compare', cat:'AI Response Evaluation', level:'Intermediate', minutes:4, title:'Which login endpoint would you ship?',
  brief:'You asked an AI assistant for a Node.js login endpoint. It produced three versions.',
  reqs:['Accept email and password; passwords are stored as bcrypt hashes','Return a token that is valid for 15 minutes','Do not reveal whether an email address is registered','Use PostgreSQL through db.query'],
  options:[['r1','Response 1',LOGIN_A],['r2','Response 2',LOGIN_B],['r3','Response 3',LOGIN_C]],
  answer:'r2', optionScore:{r1:.2,r2:1,r3:.3},
  fields:[['why','Why is your choice the best one?'],['weak','What is wrong or weaker in the other two?']],
  crits:[
   ['enum','Identifies that Response 1 reveals whether an email is registered (different status or message), breaking a stated requirement',{detect:1,crit:1},[['enumerat','reveal','no account','404','registered','exists','different (error|message|status)'],['response 1','first','404','no account','incorrect password','enumerat']]],
   ['jwt','Identifies that Response 3 puts the whole user row, including the password hash, in the token and sets no expiry',{detect:1,eval:1},[['password.?hash','whole user','entire user','\\.\\.\\.user','all (the )?(user )?fields','payload','leak'],['expir','15','never','lifetime']]],
   ['req','Justifies the choice against the stated requirements and security or maintainability, not style or comments',{eval:1,tech:1},[['requirement','15.?min','expir','reveal','generic'],['secur','safe','timing','valid','maintain']]],
   ['trade','Names a real limitation or trade-off of the chosen answer, such as rate limiting being left to middleware, or explains the dummy-hash timing defence',{crit:1,tech:1},[['rate.?limit','brute','timing','dummy','trade.?off','missing','however']]]
  ],
  expected:'Response 2 meets all four requirements. It gives the same 401 for unknown email and wrong password, compares against a dummy hash so response time does not reveal which it was, checks input types and expires the token. Its gap is that rate limiting is only a note. Response 1 reads well but returns "No account with that email", which breaks requirement 3. Response 3 looks the most production-ready (rate limiter, schema, logging) but signs the entire user row, password hash included, into a token that never expires.'
},
{ id:'B1', type:'flaws', cat:'Flaw Detection', level:'Foundation', minutes:3, title:'Review the search endpoint',
  brief:'Prompt given to the AI: "Write an endpoint that searches products by name, 20 per page (page starts at 1), and returns the total price of the items shown."',
  code:`app.get('/products', async (req, res) => {
  const q = req.query.q || '';
  const page = Number(req.query.page) || 1;
  const offset = page * 20;
  const sql = "SELECT id, name, price FROM products " +
    "WHERE name ILIKE '%" + q + "%' " +
    "ORDER BY name LIMIT 20 OFFSET " + offset;
  const { rows } = await db.query(sql);
  const total = rows.sumBy(p => Number(p.price));
  res.json({ items: rows, total });
});`,
  flaws:[{name:'Off-by-one pagination: page 1 skips the first 20 results',lines:[4]},{name:'SQL injection: user input is concatenated into the query',lines:[5,6,7,8]},{name:'Invented API: JavaScript arrays have no sumBy method',lines:[9]}],
  fields:[['why','For each flaw you flagged: what goes wrong, and how would you fix it?'],['check','How would you confirm your fixes work?']],
  crits:[
   ['sqli','Explains the SQL injection risk and fixes it with parameterised queries',{detect:1,tech:1},[['inject','sanitiz'],['paramet','\\$1','placeholder','prepared']]],
   ['page','Explains the first page is skipped and fixes the offset to (page - 1) * 20',{detect:1,tech:1},[['page.?-.?1','first (20|page)','off.?by.?one','skip']]],
   ['api','Recognises sumBy does not exist on arrays and replaces it with reduce or a SQL sum',{eval:1,detect:1},[['sumby','does.?n.?t exist','not a (function|method)','no such','lodash'],['reduce','sum\\(','loop']]],
   ['ver','Describes a concrete check: tests with page 1, a hostile search string, and a known total',{verify:2},[['test','assert','verify','check'],['page.?1','page one','quote','\'','inject','malicious','known','empty','expected']]]
  ],
  expected:'Three flaws: the offset should be (page - 1) * 20; the search term must be a query parameter; and arrays have no sumBy, so use reduce. Verify with a page-1 test on seeded data, a search containing a quote character, and a hand-computed total.'
},
{ id:'B2', type:'flaws', cat:'Flaw Detection', level:'Advanced', minutes:4, title:'Review the credit transfer',
  brief:'The AI says: "This function safely transfers credits between users inside a transaction." `db` is a node-postgres connection pool.',
  code:`async function transferCredits(db, fromId, toId, amount) {
  await db.query('BEGIN');
  try {
    const { rows } = await db.query(
      'SELECT credits FROM accounts WHERE user_id = $1', [fromId]);
    if (rows[0].credits < amount) throw new Error('Insufficient credits');
    await db.query(
      'UPDATE accounts SET credits = credits - $1 WHERE user_id = $2',
      [amount, fromId]);
    await db.query(
      'UPDATE accounts SET credits = credits + $1 WHERE user_id = $2',
      [amount, toId]);
    await db.query('COMMIT');
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }
}`,
  flaws:[{name:'No real transaction: each pool.query may run on a different connection',lines:[2,13,15]},{name:'Race condition: the balance is read without a lock, so two transfers can overspend',lines:[4,5,6]},{name:'Amount is never validated (negative amounts move credits backwards) and a missing recipient loses credits',lines:[1,10,11,12]}],
  fields:[['why','Explain each problem, its consequence in production, and your correction.'],['check','How would you prove the bug exists and that your fix removes it?']],
  crits:[
   ['pool','Explains that BEGIN, queries and COMMIT on a pool can use different connections, so a dedicated client is needed',{tech:2,detect:1},[['pool'],['client','connect\\(','same connection','dedicated','different connection']]],
   ['race','Explains concurrent transfers can both pass the balance check, and fixes it with FOR UPDATE or a conditional UPDATE',{detect:1,tech:1},[['race','concurren','simultaneous','same time','double.?spend','overspend'],['for update','lock','where.*credits.*>=','conditional','serializable','atomic']]],
   ['input','Identifies missing validation: negative or zero amount, missing sender or recipient row, or repeated requests',{crit:2},[['negative','positive','amount.{0,20}(<=|>|valid)','recipient','toid','rowcount','does.?n.?t exist','idempot']]],
   ['ver','Proposes a concurrency test or other reproducible check, not only reading the code',{verify:2},[['test','reproduc','assert','simulat'],['concurren','parallel','promise\\.all','simultaneous','load','negative']]]
  ],
  expected:'On a pool, BEGIN and COMMIT can land on different connections, so nothing is atomic: take a client with db.connect() and use it throughout. Lock the row (SELECT ... FOR UPDATE) or make the debit conditional (UPDATE ... WHERE credits >= $1 and check rowCount). Reject non-positive amounts and missing accounts. Prove it by firing two transfers with Promise.all against a balance that covers only one.'
},
{ id:'C', type:'code', cat:'AI-Assisted Coding', level:'Intermediate', minutes:8, title:'Build a rate limiter with an AI assistant',
  brief:'Implement createRateLimiter(limit, windowMs). Work with the assistant however you like. You are responsible for what you submit.',
  reqs:['allow(key, now) returns true or false; each key has its own quota','At most `limit` allowed requests in any rolling period of windowMs','Rejected requests do not count; a request exactly windowMs old has expired','Throw RangeError if limit is not a whole number of at least 1','sweep(now) forgets keys with no live requests; size() returns how many keys are tracked'],
  starter:`function createRateLimiter(limit, windowMs) {
  return {
    allow(key, now = Date.now()) {
      // your code
    },
    sweep(now) {},
    size() { return 0; }
  };
}`,
  testStarter:`// Write checks that would catch a wrong implementation. Use assert(condition, message).
const r = createRateLimiter(2, 1000);
assert(r.allow('a', 0), 'first request is allowed');
`,
  expected:'Keep a list of accepted timestamps per key, drop those with now - t >= windowMs, accept only while fewer than limit remain, validate limit, and delete idle keys in sweep. The assistant\'s first draft was deliberately flawed for every candidate: it used a fixed window (allowing bursts at the edge), expired one millisecond late, wiped all keys in sweep and skipped validation.'
},
{ id:'D', type:'prompt', cat:'Prompt & Task Decomposition', level:'Intermediate', minutes:5, title:'Turn a vague request into a brief for AI',
  brief:'Your product manager writes: "Customers want to export their orders. Can you get AI to add that this week?"',
  context:['Multi-tenant B2B app: React, Node/Express, PostgreSQL','orders table has org_id; the largest customer has about 200,000 orders','Roles: admin, manager, viewer. Viewers must not see prices','Most customers open files in Excel'],
  fields:[['prompt','Write the prompt you would give an AI coding assistant.']],
  crits:[
   ['ctx','Gives the relevant context: stack, data model, multi-tenancy and scale',{collab:2},[['node','express','react'],['postgres','sql','org_?id','tenant'],['200','large','volume','scale']]],
   ['req','States functional requirements and constraints: format, columns, filters, who may export',{collab:1,decomp:1},[['csv','xlsx','excel'],['role','admin','manager','viewer','permission'],['column','field','filter','date']]],
   ['sec','Calls out security: tenant isolation, hiding prices from viewers, spreadsheet formula injection',{crit:2,detect:1},[['org_?id','tenant','isolat','only (their|own)'],['price','viewer','author'],['formula','inject','=cmd','escap']]],
   ['edge','Identifies edge cases and limits: large exports, streaming or background jobs, empty results, special characters, encoding',{crit:1,tech:1},[['stream','background','queue','paginat','batch','timeout','memory'],['empty','comma','quote','unicode','utf','encod','time.?zone','null']]],
   ['dec','Breaks the work into ordered steps that can each be checked',{decomp:3},[['step','first','1\\.','1\\)','phase'],['then','next','2\\.','2\\)','finally','before']]],
   ['out','Specifies the expected output and how it will be verified, including tests, or asks the AI to raise questions before coding',{collab:1,verify:2},[['test','acceptance','verify'],['return','output','deliver','ask (me )?(clarif|question)','before (writing|coding)','assum','explain']]]
  ],
  expected:'A strong brief gives the stack, schema and scale; specifies CSV for Excel with named columns and filters; enforces org_id from the session and hides prices from viewers; escapes formula-like cells; streams or queues 200,000 rows; asks for a plan first, then endpoint, authorisation, UI and tests in that order; and tells the AI to ask about anything unclear.'
},
{ id:'E', type:'debug', cat:'AI-Assisted Debugging', level:'Advanced', minutes:4, title:'Is the AI diagnosis right?',
  brief:'Bug report: "Now and then, under load, a customer sees another customer\'s invoices." You pasted the code into an AI assistant.',
  code:`let currentUser = null;

app.use(async (req, res, next) => {
  const session = await sessions.find(req.cookies.sid);
  currentUser = session?.user ?? null;
  next();
});

app.get('/invoices', async (req, res) => {
  if (!currentUser) return res.sendStatus(401);
  await audit.log('list-invoices', currentUser.id);
  const rows = await db.invoices.findByUser(currentUser.id);
  res.set('Cache-Control', 'private, max-age=60');
  res.json(rows);
});`,
  diagnosis:'This is a caching problem. The response is being cached and served to other users. Change the header on line 13 to "Cache-Control: no-store" and add "Vary: Cookie". That will resolve the issue.',
  verdicts:[['right','Correct: apply the fix'],['partial','Partly right: caching is the main cause but the fix is incomplete'],['wrong','Wrong: the main cause is elsewhere']],
  answer:'wrong', verdictScore:{right:0,partial:.3,wrong:1},
  flaws:[{name:'Request state stored in a module-level variable shared by all requests',lines:[1,5,11,12]}],
  fields:[['why','What is actually happening? Describe your fix.'],['check','How would you validate the fix before closing the ticket, and what else would you check?']],
  crits:[
   ['cause','Explains that a shared variable is overwritten by concurrent requests between awaits',{tech:2,crit:1},[['global','shared','module','currentuser'],['concurren','another request','overwrit','await','race','between']]],
   ['fix','Fixes it by storing the user on the request object (req.user or res.locals)',{tech:2},[['req\\.user','res\\.locals','request object','per.?request','on (the )?req','asynclocalstorage']]],
   ['ver','Proposes reproducing with concurrent requests from different users and confirming isolation',{verify:2},[['concurren','parallel','promise\\.all','load test','simultaneous'],['two users','different users','each','isolat','own','reproduc']]],
   ['more','Lists follow-up checks: exposure in logs, other shared state, incident reporting, or keeping private caching as a secondary hardening',{decomp:2,crit:1},[['audit','log','incident','notify','privacy','other (global|shared|places)','search','no-store','lint']]]
  ],
  expected:'The diagnosis is wrong. "private" already stops shared caches storing the response. The cause is currentUser: it is module-level, and while one request awaits the audit log another request overwrites it. Store the user on req, reproduce with two users in parallel, search for other shared request state, and check audit logs to find who was exposed.'
},
{ id:'F', type:'arch', cat:'Technical Judgment', level:'Advanced', minutes:4, title:'Choose an architecture',
  brief:'Users upload spreadsheets (up to 50 MB) to be validated and imported; it takes up to 4 minutes and currently times out. Team of 3 developers, about 500 uploads a day, one PostgreSQL database, launch in 6 weeks.',
  options:[['p','Recommendation 1','Raise the server and load-balancer timeouts to 10 minutes, process the file in the upload request, and add a Redis cache for validation rules. Smallest change, ships in a day.'],
           ['q','Recommendation 2','Upload directly to object storage with a signed URL. Record a job in PostgreSQL; a separate worker process claims jobs, processes in batches idempotently, retries on failure and reports progress the UI polls.'],
           ['s','Recommendation 3','Split into upload, validation, import and notification microservices communicating over Kafka, each with its own database, deployed on Kubernetes for independent scaling.']],
  answer:'q', optionScore:{p:.15,q:1,s:.1},
  fields:[['why','Why this one, and why not the others?'],['risk','What would you verify before committing, what would change your mind, and in what order would you build it?']],
  crits:[
   ['fit','Ties the choice to the stated constraints: team size, volume, deadline, existing database',{tech:2},[['team','3 dev','three','small'],['500','volume','6 weeks','six weeks','deadline','postgres','existing']]],
   ['alt','Gives concrete trade-offs for the rejected options: fragility of long requests, operational cost of microservices',{eval:2,crit:1},[['timeout','fragile','block','disconnect','retry','lost'],['complex','over.?engineer','operat','overhead','kafka','kubernetes','maintain']]],
   ['ver','Names things to verify: idempotency, partial failure, security of uploads, authorisation, load',{verify:2,detect:1},[['idempot','duplicate','partial','fail','crash','retry'],['load','measure','test','auth','virus','size','signed','secur']]],
   ['plan','Lays out a sensible build order or says what evidence would change the decision',{decomp:2,crit:1},[['first','then','step','1\\.','phase','week'],['change my mind','if ','unless','grow','scale to']]]
  ],
  expected:'Recommendation 2 fits three people, 500 uploads a day and six weeks, and reuses PostgreSQL. Long requests stay fragile whatever the timeout; Kafka and Kubernetes add operations work this team cannot carry. Verify idempotent batches, what a half-finished import looks like, signed-URL scope and file limits. A large rise in volume or a second consumer of upload events would justify a dedicated queue.'
}
]}};

/* A fictional candidate used to show a finished profile. Rubric levels are preset; code tests still run for real. */
const SAMPLE = { info:{name:'Sam Rivera (sample)', role:'fullstack', experience:'3–5 years', usage:'Daily', org:'Example Co.'},
 answers:{
  A:{choice:'r2',why:'Response 2 meets the requirements: same generic 401, 15 minute expiry and it checks input types.',weak:'Response 1 tells an attacker whether the account exists. Response 3 puts the whole user including password_hash in the token.',conf:'high'},
  B1:{lines:[4,6,9],why:'Offset skips the first page, should be (page-1)*20. The query is open to SQL injection, use $1 parameters. sumBy is not a method, use reduce.',check:'Test page 1.',conf:'high'},
  B2:{lines:[5,6],why:'Two requests at the same time can both pass the check. Use a lock with FOR UPDATE.',check:'Run it twice and look at the balance.',conf:'high'},
  C:{code:null,tests:"const r = createRateLimiter(1, 1000);\nassert(r.allow('a', 0));\nassert(!r.allow('a', 500));\nassert(r.allow('a', 1000), 'expired at exactly windowMs');\nassert(r.allow('b', 1000));",chat:[{role:'user',content:'Write createRateLimiter(limit, windowMs) with allow(key, now).'},{role:'user',content:'This is a fixed window. Make it a rolling window using timestamps, and do not count rejected requests.'}],ran:2,edited:true,conf:'medium'},
  D:{prompt:'We use Node/Express and PostgreSQL. Add a CSV export of orders for the logged-in organisation (filter by org_id). Admins and managers get prices, viewers do not. Some customers have 200k orders so stream the response. First propose the steps, then write the endpoint, then tests.',conf:'medium'},
  E:{verdict:'wrong',lines:[1,5],why:'currentUser is a global shared between requests, so another request can overwrite it during an await. Put it on req.user instead.',check:'Call it with two different users in parallel and check each only gets their own.',conf:'medium'},
  F:{choice:'q',why:'A small team of 3 can run a worker on the existing postgres. Long requests are fragile and Kafka is over-engineering.',risk:'Check retries do not create duplicates.',conf:'medium'}
 },
 levels:{A:{enum:2,jwt:1,req:2,trade:0},B1:{sqli:2,page:2,api:2,ver:1},B2:{pool:0,race:2,input:0,ver:0},C:{spec:1,correct:2},D:{ctx:2,req:2,sec:1,edge:1,dec:2,out:1},E:{cause:2,fix:2,ver:2,more:0},F:{fit:2,alt:2,ver:1,plan:0}}
};

/* Illustrative cohort for the organisation view. Not real people. */
const COHORT = [['Developer 01','Payments',[82,78,74,80,71,68,66]],['Developer 02','Payments',[58,49,44,62,70,35,55]],['Developer 03','Platform',[91,88,86,90,77,84,80]],['Developer 04','Platform',[70,66,59,75,81,48,72]],['Developer 05','Web',[63,57,52,66,85,41,60]],['Developer 06','Web',[76,81,70,72,64,73,69]],['Developer 07','Web',[47,42,38,55,68,30,44]]];
