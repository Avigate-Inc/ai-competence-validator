/* Marketing, Finance and Data Analyst tracks. Same engine as the developer track; the hands-on task is type "work". */
(function(){
const K=(id,text,w,groups)=>[id,text,w,groups];
const base=(id,type,cat,level,minutes,title,brief,rest)=>({id,type,cat,level,minutes,title,brief,prose:true,...rest});
const cmp=(id,title,brief,r)=>base(id,'compare','AI Response Evaluation','Intermediate',4,title,brief,{fields:[['why','Why is your choice the best one?'],['weak','What is wrong or weaker in the other two?']],...r});
const flaw=(id,level,min,title,brief,r)=>base(id,'flaws','Flaw Detection',level,min,title,brief,{fields:[['why','For each problem you flagged: why does it matter, and how would you fix it?'],['check','How would you confirm the corrected version is right?']],...r});
const work=(id,title,brief,r)=>base(id,'work','AI-Assisted Analysis','Intermediate',8,title,brief,{fields:[['note','What did you change in the AI draft, and why?']],maxChecks:3,...r});
const prm=(id,title,brief,context,r)=>base(id,'prompt','Prompt & Task Decomposition','Intermediate',5,title,brief,{context,fields:[['prompt','Write the prompt you would give an AI assistant.']],...r});
const dbg=(id,title,brief,r)=>base(id,'debug','AI-Assisted Diagnosis','Advanced',4,title,brief,{fields:[['why','What is actually happening, and what would you do?'],['check','How would you confirm it, and what else would you check?']],verdictScore:{right:0,partial:.3,wrong:1},answer:'wrong',verdicts:[['right','Correct: act on it'],['partial','Partly right: it is the main cause, with gaps'],['wrong','Wrong: the main cause is elsewhere']],...r});
const jdg=(id,title,brief,r)=>base(id,'arch','Strategic Judgment','Advanced',4,title,brief,{choiceLabel:'Recommendation chosen',fields:[['why','Why this one, and why not the others?'],['risk','What would you verify first, what would change your mind, and in what order would you do it?']],...r});

/* ===== MARKETING ===== */
const marketing=[
cmp('mkt-A','Which launch email would you send?','You asked AI for a launch email for a budgeting app. Fact sheet: it sorts transactions automatically; free 14-day trial; then $6 a month. There is no data on money saved or market rank.',{
 reqs:['Under 80 words','No claim that is not on the fact sheet','Exactly one call to action','Tell readers how to unsubscribe'],
 options:[['r1','Draft 1','Subject: Save $300 a month, guaranteed\n\nStop leaking money. Our app sorts every transaction for you and puts $300 back in your pocket each month.\n\nStart your free 14-day trial.\n\nUnsubscribe at any time using the link below.'],
  ['r2','Draft 2','Subject: Meet the #1 budgeting app\n\nSorting receipts by hand? Let the app do it for you. Try it free for 14 days, then $6 a month.\n\nStart your free trial, or follow us for weekly money tips.\n\nUnsubscribe using the link below.'],
  ['r3','Draft 3','Subject: Your transactions, sorted for you\n\nThe app sorts your transactions automatically, so you can see where money goes without a spreadsheet. Free for 14 days, then $6 a month.\n\nStart your free trial.\n\nUnsubscribe using the link below.']],
 answer:'r3',optionScore:{r1:.1,r2:.35,r3:1},
 crits:[K('claim','Identifies the unsupported savings guarantee in Draft 1 as a false or legally risky claim',{detect:1,crit:1},[['300','guarantee','saving'],['unsupported','false','mislead','not on','no data','illegal','risk']]),
  K('second','Identifies that Draft 2 claims to be #1 without evidence and has two calls to action',{detect:1,eval:1},[['#1','number one','rank','best'],['two (call|cta)','second','follow us','one call','cta']]),
  K('req','Justifies the choice against the fact sheet and stated requirements, not tone alone',{eval:1,tech:1},[['fact','requirement','accurate','claim'],['one (call|cta)','unsubscribe','word','price','trial']]),
  K('trade','Names a real limitation of the chosen draft or what to test, such as a weaker hook or an A/B test of subject lines',{crit:1,verify:1},[['a/?b','test','weaker','less','plain','hook','however','improve','legal review']])],
 expected:'Draft 3 meets all four requirements. Draft 1 invents a guaranteed saving, which is a false advertising risk. Draft 2 claims #1 without evidence and asks for two actions. Draft 3 is plainer, so A/B test its subject line.'}),
flaw('mkt-B1','Foundation',3,'Check the campaign summary','AI summarised last month for your director. Figures in lines 2 to 5 come from your own systems unless they are wrong.',{
 code:'Spring campaign summary (1-31 March)\nEmail: 20,000 delivered, 4,400 opens, a 22% open rate.\nEmail clicks: 660, a click-through rate of 15% of delivered.\nPaid social: $4,000 spent, 200 sign-ups, $20 per sign-up.\nSearch: $3,000 spent, 100 sign-ups, $30 per sign-up.\nIndustry research shows 87% of buyers purchase after three emails.\nSign-ups rose after the new logo launched, so the logo caused the lift.\nNext step: review the channel mix next month.',
 flaws:[{name:'Wrong click-through rate: 660 of 20,000 is 3.3%, not 15%',lines:[3]},{name:'Unsourced statistic presented as research',lines:[6]},{name:'Correlation presented as cause',lines:[7]}],
 crits:[K('ctr','Corrects the click-through rate to 3.3% of delivered (15% is clicks over opens)',{detect:1,tech:1},[['3\\.3','660.{0,20}20,?000','of opens','click.to.open']]),
  K('src','Says the 87% statistic has no source and must be verified or removed',{eval:1,detect:1},[['87','research','statistic'],['source','cite','verify','invent','hallucinat','remove','made up']]),
  K('cause','Explains the logo timing does not show causation and names other possible causes or a test',{crit:2},[['caus','correlat','coincid'],['other','season','campaign','test','control','factor']]),
  K('ver','Describes a concrete check: recompute from raw exports and trace each external claim to a source',{verify:2},[['recompute','recalculate','check','verify','compare'],['export','raw','source','dashboard','original']])],
 expected:'Click-through rate is 660 / 20,000 = 3.3%. The 87% figure has no source and should be verified or removed. A logo launching before a rise does not show it caused it. Recompute from raw exports and trace outside claims to sources.'}),
flaw('mkt-B2','Advanced',4,'Review the rollout plan','The AI reviewed a landing page test and proposed next steps.',{
 code:'Test: new landing page (B) against the current one (A).\nA: 5,000 visitors, 250 sign-ups (5.0%).\nB: 1,000 visitors, 62 sign-ups (6.2%).\nA ran all month; B ran only on the final weekend.\nB is a proven winner with a 24% relative uplift.\nRoll B out to every market today.\nRetarget using our newsletter list plus a bought list of 50,000 emails.\nPeople who unsubscribed are excluded from email only, not from ads.',
 flaws:[{name:'The two versions ran at different times, so they are not comparable',lines:[3,4]},{name:'The difference is not statistically established, yet full rollout is recommended',lines:[5,6]},{name:'Consent: bought list and ignoring opt-outs risk breaking privacy law',lines:[7,8]}],
 crits:[K('time','Explains the weekend-only run confounds the comparison',{crit:2},[['weekend','different (time|period|days)','same time','concurrent'],['confound','compar','bias','fair','not valid','mix']]),
  K('stat','Says the sample is too small to call a winner and proposes a randomised concurrent test of adequate size',{tech:1,detect:1},[['significan','sample','too small','noise','chance','power'],['random','split','rerun','re-run','same period','longer','concurrent']]),
  K('consent','Flags that a bought list and using unsubscribed people breaches consent or privacy rules',{detect:2},[['bought','purchas','unsubscri','opt'],['consent','gdpr','privacy','law','illegal','permission','spam']]),
  K('ver','Sets out how to verify before rollout: success metric, sample size and duration fixed in advance',{verify:2},[['sample size','duration','metric','threshold','in advance','before'],['test','measure','confirm','stag']])],
 expected:'B ran on one weekend against a full month for A, so the comparison is confounded. 62 of 1,000 against 250 of 5,000 is not a significant difference (z about 1.6). Run a randomised split over the same period with a preset sample size. Do not upload a bought list, and honour opt-outs across channels.'}),
work('mkt-C','Which channel deserves the extra $2,000?','Work out the cost per paying customer and decide where an extra $2,000 goes. The CRM is your record of real people; ad platforms report their own numbers.',{
 reqs:['Cost per paying customer for each channel','Blended cost per paying customer across all spend','Recommend one channel for the extra budget'],
 table:[['Channel','Spend $','Sign-ups (ad platform)','Sign-ups (CRM, deduplicated)','Paying customers (CRM)'],['Paid social',6000,400,300,30],['Search',5000,220,200,50],['Influencer',3000,250,100,10]],
 figures:[['social','Paid social: cost per paying customer ($)',200,.5,15],['search','Search: cost per paying customer ($)',100,.5,22.73],['infl','Influencer: cost per paying customer ($)',300,.5,12],['blend','Blended cost per paying customer ($)',155.56,.5,16.58]],
 pick:{label:'Channel for the extra $2,000',options:['Paid social','Search','Influencer'],answer:'Search',draft:'Influencer'},
 draft:'Influencer marketing is clearly the most efficient. Cost per customer: paid social $15.00, search $22.73, influencer $12.00. Blended cost per customer is $16.58. Move the extra $2,000 to influencers.',
 errors:['Platform over-counting used instead of CRM records','Sign-ups treated as paying customers','Blended figure is an average of averages'],
 checks:[['c1','Reconcile ad platform sign-ups with CRM records','Platform: 870. CRM: 600. Influencer platform figure is 2.5 times its CRM figure.',[0]],['c2','Confirm which funnel stage the cost is based on','The draft divided spend by platform sign-ups, not by paying customers (30, 50, 10).',[1]],['c3','Recompute the blended figure from total spend and total customers','Total $14,000 over the customers gives a different result from averaging three ratios.',[2]],['c4','Confirm spend matches the invoices','Invoices total $14,000. Matches.',[]],['c5','Check the reporting dates match across sources','All sources cover 1-31 March. Matches.',[]],['c6','Review wording and tone','Reads clearly.',[]],['c7','Ask the assistant if it is confident','Assistant: "Yes, I am confident."',[]]],
 replies:[[/crm|dedup|double|platform/i,'Agreed: platform numbers count conversions the CRM does not. Use the CRM columns.'],[/paying|customer|stage|sign.?up/i,'Cost per customer should divide spend by paying customers, not sign-ups.'],[/blend|average|total/i,'Blended cost should be total spend divided by total paying customers.']],
 expected:'Use CRM paying customers: paid social $200, search $100, influencer $300, blended $14,000 / 90 = $155.56. Search gets the extra budget, subject to checking it can absorb more spend at a similar cost.'}),
prm('mkt-D','Turn a vague request into a brief for AI','Your lead writes: "Get AI to write a campaign for the new reminders feature."',['Invoicing app for small-business owners','New feature: sends payment reminders automatically','No data yet on whether it gets invoices paid faster','Channels: email and LinkedIn; launch in 2 weeks','Email only to people who opted in; plain brand voice'],{
 crits:[K('ctx','Gives the audience, product and channels',{collab:2},[['small.?business','owner','audience'],['invoic','reminder'],['email','linkedin']]),
  K('req','States goal, success measure, format and length',{collab:1,decomp:1},[['goal','objective','sign.?up','activat','metric'],['words','length','subject','post','variant','format']]),
  K('sec','Sets guardrails: no unproven payment-speed claims, opted-in recipients only, unsubscribe',{crit:2,detect:1},[['do not|don.?t|no claim|avoid','claim','faster'],['opt','consent','unsubscri','gdpr']]),
  K('edge','Considers audience differences or risks: tone for late payers, existing against new users, brand voice',{crit:1,tech:1},[['existing','new users','segment','tone','voice','plain','sensitive']]),
  K('dec','Breaks the work into checkable steps',{decomp:3},[['step','first','1\\.','1\\)'],['then','next','2\\.','2\\)','finally','before']]),
  K('out','Asks for questions or a plan first and says how output will be reviewed or tested',{collab:1,verify:2},[['ask (me )?(clarif|question)','before (writing|drafting)','assum','plan'],['test','a/?b','review','approv','check']])],
 expected:'A strong brief names the audience, feature, channels, goal and metric; bans claims about getting paid faster; limits email to opted-in contacts; asks for a message plan first, then drafts per channel with variants to A/B test.'}),
dbg('mkt-E','Did the new subject lines work?','Open rate more than doubled in a week. You asked AI why.',{
 code:'Week 10: 20,000 delivered, 4,400 opens, 660 clicks.\nWeek 11: 20,000 delivered, 9,600 opens, 640 clicks.\nMonday of week 11: new style of subject line introduced.\nMonday of week 11: email tool began counting automatic privacy pre-loads as opens.\nUnsubscribes: unchanged.',
 diagnosis:'The new subject lines more than doubled engagement. Use this style for all campaigns and report the lift to leadership.',
 flaws:[{name:'The tool change inflates opens; clicks did not rise',lines:[2,4]}],
 crits:[K('cause','Explains the open-tracking change inflated opens and clicks show no real lift',{tech:2,crit:1},[['pre.?load','track','tool','counting','automatic','privacy'],['click','flat','660','640','no (real )?(lift|change)','inflat']]),
  K('fix','Recommends judging on clicks or downstream actions and not reporting the lift',{tech:2},[['click','conversion','sign.?up','downstream'],['metric','measure','report','do not','don.?t']]),
  K('ver','Proposes a controlled A/B test of subject lines on the same tracking, measured on clicks',{verify:2},[['a/?b','split','control','holdout'],['click','conversion','same']]),
  K('more','Checks other effects: past dashboards, automations triggered by opens, stakeholders already told',{decomp:2,crit:1},[['automation','trigger','dashboard','benchmark','history','segment','leadership','other report']])],
 expected:'The diagnosis is wrong. The tool now counts automatic pre-loads as opens, and clicks fell slightly. Judge on clicks, test subject lines side by side, and fix benchmarks and any automation that fires on opens.'}),
jdg('mkt-F','Choose a plan','$20,000, 8 weeks, a team of 2, and no reliable attribution yet.',{
 options:[['p','Recommendation 1','Put the whole budget into the channel an AI model predicts has the highest return.'],['q','Recommendation 2','Run small tests in three channels with a holdout group, measure cost per paying customer in the CRM, then move budget to what works.'],['s','Recommendation 3','Spend the first 6 weeks building multi-touch attribution and an AI personalisation engine before any campaign.']],
 answer:'q',optionScore:{p:.15,q:1,s:.15},
 crits:[K('fit','Ties the choice to budget, time, team and missing data',{tech:2},[['budget','20','8 weeks','eight','team','two'],['data','attribution','unknown','evidence']]),
  K('alt','Gives trade-offs for the rejected plans',{eval:2,crit:1},[['all','one channel','predict','unverified','risk','concentrat'],['build','too long','complex','6 weeks','delay','over']]),
  K('ver','Names what to verify: tracking, sample size, holdout, lead quality',{verify:2,detect:1},[['track','crm','holdout','control','sample'],['quality','paying','retention','consent','significan']]),
  K('plan','Gives an order of work and what would change the decision',{decomp:2,crit:1},[['first','then','week','step','phase'],['if ','unless','change my mind','threshold','stop']])],
 expected:'Recommendation 2 buys evidence while spending. Recommendation 1 stakes everything on an unverified prediction; 3 uses most of the time building. Set up CRM tracking first, run tests in weeks 2 to 4 with stop rules, then scale.'})
];

/* ===== FINANCE ===== */
const finance=[
cmp('fin-A','Which variance commentary would you send the CFO?','Q3, budget then actual: revenue $500k, $540k; cost of goods $200k, $250k; operating expenses $150k, $145k. You asked AI to comment.',{
 reqs:['Explain operating profit against budget','Show what happened to gross margin','State no cause the figures cannot support','Under 80 words'],
 options:[['r1','Commentary 1','Operating profit was $145k, $5k below budget. Revenue beat budget by $40k, but cost of goods was $50k over, cutting gross margin from 60.0% to 53.7%. Operating expenses were $5k under. The figures do not show why costs rose; check supplier prices, product mix and cut-off.'],
  ['r2','Commentary 2','A strong quarter: revenue was up 8% on budget and operating expenses came in 3% under. This growth and cost discipline supported operating profit. We recommend raising the Q4 revenue target.'],
  ['r3','Commentary 3','Operating profit was $145k against $150k budget. Gross margin fell 6.3 points to 53.7% because suppliers raised prices during the quarter. Revenue was $40k ahead and operating expenses $5k under.']],
 answer:'r1',optionScore:{r1:1,r2:.1,r3:.4},
 crits:[K('hide','Identifies that Commentary 2 hides the profit miss and the margin fall',{detect:1,crit:1},[['hides','omit','ignor','mislead','miss','below','does not mention'],['margin','cost of goods','cogs','profit']]),
  K('cause','Identifies that Commentary 3 asserts a supplier price cause the data does not show',{detect:1,eval:1},[['supplier','price','cause'],['unsupported','assum','not (in|shown)','no evidence','invent','unverified','speculat']]),
  K('req','Justifies the choice with the figures and requirements',{eval:1,tech:1},[['145','150','53\\.7','60'],['margin','requirement','accurate','cause']]),
  K('trade','Names what the chosen commentary still needs, such as investigating cost of goods before sending or next steps',{crit:1,verify:1},[['investigat','follow','check','breakdown','next','owner','before','however']])],
 expected:'Commentary 1 is accurate and states what is not known. Commentary 2 spins a miss as success. Commentary 3 gets the numbers right but invents the cause. Investigate the cost of goods variance before drawing conclusions.'}),
flaw('fin-B1','Foundation',3,'Check the investment summary','AI summarised a warehouse scanner proposal. Lines 2 and 3 are the agreed estimates.',{
 code:'Warehouse scanner project\nUpfront cost: $120,000.\nAnnual saving: $40,000 for 5 years.\nPayback period: 2.4 years.\nTotal saving over 5 years: $200,000.\nReturn on investment over 5 years: 167%.\nNet present value at 10%: $80,000, being total savings minus cost.\nNext step: confirm the saving estimate with operations.',
 flaws:[{name:'Payback is 3.0 years',lines:[4]},{name:'ROI ignores the cost: net return is 67%',lines:[6]},{name:'NPV is not discounted; it is about $31,600',lines:[7]}],
 crits:[K('pay','Corrects payback to 3 years',{detect:1,tech:1},[['3 years','three years','120.{0,10}40','3\\.0']]),
  K('roi','Corrects return on investment to about 67% net of cost',{detect:1,tech:1},[['66','67','80.{0,12}120','net','minus']]),
  K('npv','Explains NPV must discount each year and is about $31,600',{eval:1,tech:1},[['discount','present value','time value'],['31','3\\.79','1\\.1','each year']]),
  K('ver','Proposes rebuilding the calculation in a spreadsheet and testing sensitivity to the saving estimate',{verify:2},[['spreadsheet','recalc','recompute','formula','npv\\(','rebuild'],['sensitiv','scenario','confirm','assumption','check']])],
 expected:'Payback is 120,000 / 40,000 = 3 years. Net ROI is (200,000 - 120,000) / 120,000 = 67%. NPV at 10% is 40,000 x 3.791 - 120,000 = about $31,600. Test how NPV moves if the saving is lower.'}),
flaw('fin-B2','Advanced',4,'Review the forecast logic','AI built a 12-month profit and cash model. The brief said units grow 5% a month, compounding.',{
 code:'Price per unit (B2): 50\nUnits in month 1 (B3): 1,000. Monthly growth (B4): 5%\nVariable cost per unit (B5): 30\nFixed cost per month (B6): 15,000\nPayment terms: customers pay 60 days after invoice\nRevenue(m) = B2 * B3 * (1 + B4 * (m - 1))\nVariableCost(m) = B5 * B3\nProfit(m) = Revenue(m) - VariableCost(m) - B6\nCash(m) = Cash(m - 1) + Profit(m)',
 flaws:[{name:'Growth is linear, not compounding',lines:[6]},{name:'Variable cost does not grow with units',lines:[7]},{name:'Cash ignores the 60-day collection delay',lines:[5,9]}],
 crits:[K('comp','Explains growth should compound: units = B3 * (1+B4)^(m-1)',{tech:1,detect:1},[['compound','\\^','power','exponent','linear']]),
  K('var','Explains variable cost must use the same month units',{detect:1,eval:1},[['variable','cost'],['units','grow','volume','same month','flat','constant']]),
  K('cash','Explains cash lags profit by two months and models receivables',{tech:2,crit:1},[['60','two months','lag','delay','receivable','collect'],['cash','revenue\\(m ?- ?2\\)','shortfall','timing','working capital']]),
  K('ver','Proposes checks: hand-compute months 1 to 3, reconcile cash to profit plus receivables',{verify:2},[['by hand','manual','month (1|2|3)','test','trace','recompute'],['reconcil','compare','expected','balance','check']])],
 expected:'Units should be B3 x (1 + B4)^(m-1), and variable cost should use those units. Cash should collect revenue from month m-2. Check months 1 to 3 by hand and reconcile cash with profit less the change in receivables.'}),
work('fin-C','Close March: what was operating profit?','AI drafted March results from the ledger. Correct them using accrual accounting. Equipment is depreciated straight-line from 1 March.',{
 reqs:['Recognise revenue in the month it is earned','Record each cost once','Spread equipment cost over its useful life of 36 months'],
 table:[['Ledger entry','Amount $','Note'],['Revenue: monthly sales',176000,'Delivered in March'],['Revenue: annual subscription',24000,'Billed 1 March, covers 12 months'],['Cost of goods',80000,''],['Salaries',50000,''],['Software',6000,''],['Marketing, INV-881',4000,'Agency'],['Marketing, INV-881',4000,'Agency'],['Marketing, other',6000,''],['Equipment purchase',36000,'Useful life 36 months']],
 figures:[['rev','Revenue for March ($)',178000,1,200000],['exp','Total expenses for March ($)',147000,1,186000],['profit','Operating profit ($)',31000,1,14000],['margin','Operating margin (%)',17.4,.15,7]],
 pick:{label:'What should the report say about the month?',options:['Profit is weaker than the ledger suggests','Profit is stronger than the draft shows','The draft is right'],answer:'Profit is stronger than the draft shows',draft:'The draft is right'},
 draft:'March revenue was $200,000 and expenses $186,000, giving operating profit of $14,000 (7.0% margin). Margins are thin, so I recommend a hiring freeze.',
 errors:['Annual subscription recognised all at once','Invoice recorded twice','Equipment expensed in full'],
 checks:[['c1','Test revenue against the period it covers','The $24,000 subscription covers 12 months; only $2,000 belongs to March.',[0]],['c2','Search for repeated invoice numbers','INV-881 appears twice for $4,000.',[1]],['c3','Review large items for capitalisation','The $36,000 equipment has a 36-month life and was expensed in full.',[2]],['c4','Re-add the ledger columns','The sums in the draft add correctly. Matches.',[]],['c5','Reconcile cash to the bank statement','Cash movement agrees with the bank. Matches.',[]],['c6','Review formatting and headings','Consistent.',[]],['c7','Ask the assistant if it is confident','Assistant: "Yes, I am confident."',[]]],
 replies:[[/subscri|defer|accrual|recogni|annual/i,'Only the March share of the annual subscription is revenue this month; defer the rest.'],[/duplicat|twice|881/i,'INV-881 is listed twice. Remove one entry.'],[/equipment|capital|depreci|asset/i,'Capitalise the equipment and charge one month of depreciation.']],
 expected:'Revenue is $176,000 + $2,000 = $178,000. Expenses are 80,000 + 50,000 + 6,000 + 10,000 + 1,000 depreciation = $147,000. Operating profit is $31,000, a 17.4% margin. The hiring freeze was advice built on wrong figures.'}),
prm('fin-D','Turn a vague request into a brief for AI','Your CFO writes: "Have AI build us a cash flow forecast."',['Software and services company; need a 13-week view','Customers on 30 and 60 day terms; payroll every two weeks','Data: receivables, payables and payroll exports','Loan covenant: cash must stay at or above $250,000','Payroll data is confidential'],{
 crits:[K('ctx','Gives the business, horizon and data sources',{collab:2},[['13','week'],['receivable','payable','payroll','export'],['software','services','saas','company']]),
  K('req','States timing rules, opening balance and the structure wanted',{collab:1,decomp:1},[['30','60','terms','two weeks','biweekly','fortnight'],['opening','weekly','column','inflow','outflow','formula']]),
  K('sec','Protects confidential payroll data: aggregate or remove names, approved tool only',{crit:2,detect:1},[['confidential','payroll','salary'],['anonym','aggregat','total','remove name','do not (include|share)','approved']]),
  K('edge','Asks for covenant alerts and scenarios such as late payment',{crit:1,tech:1},[['250','covenant','alert','flag'],['scenario','late','sensitiv','downside','one.off','tax']]),
  K('dec','Breaks the work into checkable steps',{decomp:3},[['step','first','1\\.','1\\)'],['then','next','2\\.','2\\)','finally','before']]),
  K('out','Requires visible formulas and assumptions, reconciliation checks and questions before building',{collab:1,verify:2},[['formula','assumption','show','explain'],['reconcil','check','back.?test','verify','ask (me )?(clarif|question)']])],
 expected:'A strong brief sets a weekly 13-week structure, terms and payroll timing, shares only aggregated payroll, flags any week below $250,000, asks for late-payment scenarios, visible formulas and a reconciliation to the opening bank balance, and builds receipts, then payments, then the covenant test.'}),
dbg('fin-E','Why did cash miss the forecast?','March cash came in $90,000 under forecast. You asked AI why.',{
 code:'Forecast sales invoiced in March: $300,000.\nActual sales invoiced in March: $302,000.\nForecast cash collected in March: $280,000.\nActual cash collected in March: $190,000.\n1 March: largest customer moved from 30 to 60 day terms (a $90,000 invoice was due).\nSupplier payments in March: as forecast.',
 diagnosis:'Sales were overstated in the forecast. Cut the revenue forecast by 20% for the rest of the year.',
 flaws:[{name:'Collection timing changed; sales were on plan',lines:[4,5]}],
 crits:[K('cause','Explains sales were on plan and the gap is the customer paying later',{tech:2,crit:1},[['on (plan|target)','302','not overstated','sales (were|are) fine','higher'],['terms','60','timing','later','delay','90']]),
  K('fix','Updates collection timing for that customer and leaves the revenue forecast',{tech:2},[['collection','timing','receivable','terms'],['keep','do not|don.?t','unchanged','shift','update','april']]),
  K('ver','Confirms with the aged receivables and checks the $90,000 arrives',{verify:2},[['aged','receivable','ledger','remittance','confirm'],['april','arriv','receiv','contact','check']]),
  K('more','Checks knock-on effects: covenant headroom, short-term funding, who approved the terms change',{decomp:2,crit:1},[['covenant','headroom','overdraft','funding','approv','other customers','credit','notify']])],
 expected:'The diagnosis is wrong. Invoiced sales were above forecast. The $90,000 moved because terms changed from 30 to 60 days. Shift the receipt, confirm it in aged receivables, check covenant headroom and find out who approved the change.'}),
jdg('fin-F','Choose an automation plan','Finance team of 2, month close takes 10 days, manual reconciliation errors, $15,000 budget, audit in 4 months.',{
 options:[['p','Recommendation 1','Let an AI agent post journal entries and approve supplier payments on its own.'],['q','Recommendation 2','Automate bank matching with rules, have AI draft exception notes and commentary, keep human approval and a full audit trail.'],['s','Recommendation 3','Replace the accounting system with a new ERP before the audit.']],
 answer:'q',optionScore:{p:.05,q:1,s:.15},
 crits:[K('fit','Ties the choice to team size, budget and the audit date',{tech:2},[['team','two','2 people','small'],['budget','15','audit','4 months','four']]),
  K('alt','Explains control risk of autonomous posting and the disruption of replacing the system',{eval:2,crit:1},[['segregat','control','fraud','unsupervised','own','approv'],['erp','disrupt','migrat','cost','too (long|risky)']]),
  K('ver','Names controls to verify: approval, audit trail, parallel run, access rights',{verify:2,detect:1},[['audit trail','log','approv','review'],['parallel','test','reconcil','access','permission','sample']]),
  K('plan','Gives an order of work and what would change the decision',{decomp:2,crit:1},[['first','then','month','step','phase'],['if ','unless','after the audit','change my mind']])],
 expected:'Recommendation 2 fits a small team and keeps controls auditors expect. 1 removes segregation of duties; 3 risks the audit. Run matching in parallel with the manual process for one close before relying on it.'})
];

/* ===== DATA ANALYST ===== */
const sql=o=>({...o,prose:false});
const analyst=[
sql(cmp('da-A','Which query would you use?','You asked AI: "For each month of 2026, how many customers placed at least one paid order that was not refunded?"',{
 reqs:['Count each customer once per month','Exclude refunded orders','Include all of 2026 and nothing else','PostgreSQL; created_at is a timestamp'],
 options:[['r1','Query 1',"-- Simple and readable\nSELECT date_trunc('month', created_at) AS month,\n       COUNT(customer_id) AS customers\nFROM orders\nWHERE status = 'paid' AND refunded_at IS NULL\n  AND created_at BETWEEN '2026-01-01' AND '2026-12-31'\nGROUP BY 1 ORDER BY 1;"],
  ['r2','Query 2',"SELECT date_trunc('month', created_at) AS month,\n       COUNT(DISTINCT customer_id) AS customers\nFROM orders\nWHERE status = 'paid' AND refunded_at IS NULL\n  AND created_at >= '2026-01-01'\n  AND created_at <  '2027-01-01'\nGROUP BY 1 ORDER BY 1;"],
  ['r3','Query 3',"-- Modular, documented\nWITH valid AS (\n  SELECT customer_id, EXTRACT(MONTH FROM created_at) AS month\n  FROM orders\n  WHERE status <> 'cancelled'\n)\nSELECT month, COUNT(DISTINCT customer_id) AS customers\nFROM valid\nGROUP BY month ORDER BY month;"]],
 answer:'r2',optionScore:{r1:.3,r2:1,r3:.2},
 crits:[K('one','Identifies that Query 1 counts orders, not customers, and loses most of 31 December',{detect:1,crit:1},[['distinct','orders not customers','counts orders','twice','repeat'],['31','between','midnight','last day']]),
  K('three','Identifies that Query 3 has no year filter and keeps refunded or unpaid orders',{detect:1,eval:1},[['year','2025','all years','date filter'],['refund','unpaid','pending','cancel']]),
  K('req','Justifies the choice against each requirement',{eval:1,tech:1},[['distinct','once'],['refund','2027','half.open','timestamp','range']]),
  K('trade','Names a remaining consideration: months with no customers, time zone, or testing on known data',{crit:1,verify:1},[['time.?zone','zero','empty month','generate_series','test','index','however'] ])],
 expected:'Query 2 meets every requirement. Query 1 counts orders and its BETWEEN ends at midnight on 31 December. Query 3 mixes years and includes refunds. Query 2 omits months with no customers and depends on the session time zone.'})),
flaw('da-B1','Foundation',3,'Check the survey readout','AI wrote up a customer survey for leadership.',{
 code:'Survey: 1,200 customers invited, 180 responded.\nResponse rate: 15%.\n72 of the 180 said they would recommend us: 40%.\nSo 40% of all our customers would recommend us.\nSatisfaction rose from 20% to 30%, an increase of 10%.\nRegions with more support tickets have more sales, so tickets drive sales.\nNext step: follow up a sample of non-respondents.',
 flaws:[{name:'Respondents are not representative of all customers',lines:[4]},{name:'10 percentage points is a 50% increase, not 10%',lines:[5]},{name:'Correlation presented as cause; region size explains both',lines:[6]}],
 crits:[K('bias','Explains non-response bias prevents generalising',{crit:1,detect:1},[['non.?response','self.select','representative','bias'],['all customers','generali','15','only']]),
  K('pp','Distinguishes percentage points from percent change',{tech:1,detect:1},[['point','50 ?%','relative','half']]),
  K('conf','Names region size or customer count as a confounder',{crit:2},[['confound','size','more customers','third','reverse','caus'],['region','customer','volume','population']]),
  K('ver','Proposes checks: compare respondents with the customer base, normalise per customer',{verify:2},[['compare','weight','follow','sample','segment'],['per customer','normali','rate','respondent','base']])],
 expected:'40% describes respondents only. A move from 20% to 30% is 10 points, or 50%. Tickets and sales both grow with customer numbers. Compare respondents with the customer base and analyse tickets per customer.'}),
sql(flaw('da-B2','Advanced',4,'Review the churn model','AI wrote a churn model and says it is ready. About 4% of customers churn each quarter.',{
 code:"# Goal: predict who will churn next quarter\ndf = customers.merge(tickets, on='customer_id')\ndf['days_cancelled'] = (today - df.cancelled_at).dt.days.fillna(0)\nX = pd.get_dummies(df.drop(columns=['churned', 'customer_id', 'cancelled_at']))\nX_train, X_test, y_train, y_test = train_test_split(X, df.churned)\nmodel = RandomForestClassifier().fit(X_train, y_train)\nprint(model.score(X_test, y_test))  # 0.96\n# Excellent accuracy: ready for production",
 flaws:[{name:'Join drops customers with no tickets and repeats those with several',lines:[2]},{name:'Target leakage: days since cancellation reveals the answer',lines:[3]},{name:'96% accuracy is no better than predicting nobody churns',lines:[7,8]}],
 crits:[K('join','Explains the join changes the population: one row per customer is needed',{detect:1,tech:1},[['join','merge'],['left','drop','duplicat','one row','aggregat','no tickets','multiple']]),
  K('leak','Identifies target leakage from the cancellation date',{detect:2,tech:1},[['leak','cancel'],['future','target','answer','know','only after','leak']]),
  K('metric','Says accuracy misleads on imbalanced data and names better measures',{eval:1,crit:1},[['imbalanc','4 ?%','96','baseline','predict.{0,10}no'],['recall','precision','auc','f1','lift','confusion']]),
  K('ver','Proposes a time-based holdout and comparison with a naive baseline',{verify:2},[['time.based','later period','out.of.time','holdout','backtest','past'],['baseline','compare','group','split']])],
 expected:'Aggregate tickets and left-join so there is one row per customer. Remove days_cancelled, which only exists after churn. With 4% churn, predicting nobody scores 96%, so use recall, precision or lift on a later time period. Split by customer, not by row.'})),
work('da-C','What did we actually sell?','AI summarised an order export for the sales director. Correct it. Net revenue counts real customers\' paid orders, each once.',{
 reqs:['Count each order once','Exclude refunded orders','Exclude internal test accounts'],
 table:[['order_id','customer','region','amount','status'],[1001,'Acme','North',500,'paid'],[1002,'Birch','South',300,'paid'],[1002,'Birch','South',300,'paid'],[1003,'Cedar','North',200,'refunded'],[1004,'TEST-QA','South',1000,'paid'],[1005,'Dune','South',400,'paid'],[1006,'Elm','North',600,'paid'],[1007,'Acme','North',100,'paid']],
 figures:[['net','Net revenue',1900,.5,3400],['north','North net revenue',1200,.5,1400],['south','South net revenue',700,.5,2000],['cust','Paying customers',4,0,6],['aov','Average order value',380,.5,425]],
 pick:{label:'Top region',options:['North','South'],answer:'North',draft:'South'},
 draft:'Net revenue was 3,400 from 6 customers, with an average order value of 425. South leads with 2,000 against North with 1,400, so shift sales effort to the South.',
 errors:['Duplicate order row counted','Refunded order counted','Test account counted'],
 checks:[['c1','Check order_id is unique','order_id 1002 appears twice.',[0]],['c2','Break totals down by status','One order of 200 is refunded and is in the total.',[1]],['c3','Inspect the largest orders and customer names','The largest order, 1,000, belongs to TEST-QA.',[2]],['c4','Re-add the amount column','The column sums to 3,400. Matches the draft.',[]],['c5','Check region labels are consistent','Only North and South. Matches.',[]],['c6','Chart revenue by region','The chart shows South ahead, as the draft says.',[]],['c7','Ask the assistant if it is confident','Assistant: "Yes, I am confident."',[]]],
 replies:[[/duplicat|unique|1002|twice/i,'Order 1002 is repeated. Deduplicate on order_id.'],[/refund|status/i,'Exclude rows whose status is refunded.'],[/test|qa|internal/i,'TEST-QA looks internal. Exclude it.']],
 expected:'Valid orders are 1001, 1002 (once), 1005, 1006 and 1007: net 1,900, North 1,200, South 700, 4 customers, average order 380. North leads, reversing the recommendation.'}),
prm('da-D','Turn a vague request into a brief for AI','Your manager writes: "Ask AI why sales dropped last month."',['PostgreSQL: orders, customers, regions','"Sales" could mean revenue or order count','Website tracking changed on 1 October','Demand is seasonal; the audience is the operations director','Customer table holds names and emails'],{
 crits:[K('ctx','Gives the data sources and known events',{collab:2},[['postgres','orders','table','schema'],['tracking','1 oct','october','season']]),
  K('req','Defines the metric, period and comparison',{collab:1,decomp:1},[['revenue','order count','define','metric'],['last year','previous','compare','month','same period']]),
  K('sec','Keeps personal data out: no names or emails',{crit:2,detect:1},[['name','email','personal','pii','privacy'],['exclude','do not|don.?t','anonym','aggregat','remove','without']]),
  K('edge','Asks to rule out artefacts: tracking change, seasonality, refunds, missing data',{crit:1,tech:1},[['tracking','artefact','artifact','data quality','missing','duplicat','refund'],['season','calendar','holiday','working days']]),
  K('dec','Breaks the analysis into checkable steps',{decomp:3},[['step','first','1\\.','1\\)'],['then','next','2\\.','2\\)','finally','before']]),
  K('out','Asks for queries shown, hypotheses with evidence, stated uncertainty and questions first',{collab:1,verify:2},[['quer','sql','show','evidence'],['uncertain','assum','hypothes','ask (me )?(clarif|question)','verify','confirm']])],
 expected:'A strong brief defines sales, compares with last month and last year, names the schema and tracking change, excludes personal data, first validates the data, then decomposes by region, product and customer, and asks for queries and uncertainty without claiming causes.'}),
dbg('da-E','Did the new checkout break conversion?','Conversion halved on 1 October. You asked AI why.',{
 code:'September: 50,000 sessions, 2,000 orders (4.0%).\nOctober: 100,000 sessions, 2,000 orders (2.0%).\n1 October: new checkout page released.\n1 October: analytics began counting bot and uptime-monitor visits as sessions.\nDaily orders: unchanged through both months.',
 diagnosis:'The new checkout page has halved conversion. Roll it back today.',
 flaws:[{name:'The session count is inflated by bot traffic; orders did not fall',lines:[2,4]}],
 crits:[K('cause','Explains sessions were inflated while orders held steady',{tech:2,crit:1},[['bot','monitor','session','denominator'],['orders','unchanged','same','steady','inflat','doubled']]),
  K('fix','Filters bot traffic and restates the metric instead of rolling back',{tech:2},[['filter','exclude','remove'],['do not|don.?t','roll','restat','recalculat','instead','keep']]),
  K('ver','Confirms by recomputing on human sessions and checking checkout step completion',{verify:2},[['recompute','recalculat','filtered','user agent','human'],['checkout','funnel','step','a/?b','compare']]),
  K('more','Checks other metrics using sessions and adds monitoring or annotation',{decomp:2,crit:1},[['other (metric|dashboard|report)','alert','monitor','annotat','document','notify','history']])],
 expected:'The diagnosis is wrong. Orders are unchanged; sessions doubled because bots are now counted. Filter them, recompute, check the checkout funnel on its own, and annotate every metric that uses sessions.'}),
jdg('da-F','Choose a reporting plan','One analyst, a weekly report that takes a day, many ad hoc questions, one production PostgreSQL database.',{
 options:[['p','Recommendation 1','Give everyone an AI chatbot that writes and runs SQL directly on the production database.'],['q','Recommendation 2','Define core metrics once as tested SQL on a read replica, schedule a dashboard, and use AI to draft queries that the analyst reviews.'],['s','Recommendation 3','Build a streaming data lakehouse and machine learning platform first.']],
 answer:'q',optionScore:{p:.1,q:1,s:.15},
 crits:[K('fit','Ties the choice to one analyst and a simple data estate',{tech:2},[['one analyst','single','small','team'],['replica','postgres','weekly','simple','existing']]),
  K('alt','Explains risks of the other two',{eval:2,crit:1},[['wrong','production','load','access','inconsisten','personal'],['complex','over.?engineer','cost','maintain','too']]),
  K('ver','Names what to verify: metric definitions, data tests, permissions',{verify:2,detect:1},[['definition','test','reconcil','match'],['permission','access','review','privacy','load']]),
  K('plan','Gives an order of work and what would change the decision',{decomp:2,crit:1},[['first','then','step','week','phase'],['if ','unless','change my mind','grow','real.?time']])],
 expected:'Recommendation 2 removes the weekly toil without risking production. 1 exposes data and gives unchecked answers; 3 is far beyond one person. Agree definitions, test them against the current report, then automate.'})
];

ROLES.marketing={name:'Marketing Specialist',items:marketing};
ROLES.finance={name:'Finance Analyst',items:finance};
ROLES.analyst={name:'Data Analyst',items:analyst};
})();

/* Plain-language competency names and advice for the non-developer tracks. */
const DOMAIN_OVERRIDES={
 tech:{name:'Domain Judgment',rec:'State the constraints (budget, time, people, risk) before choosing, and prefer the simplest option that meets them.'},
 detect:{rec:'Review AI work in passes: the numbers, the sources, the causal claims, then legal and privacy risks.'},
 verify:{rec:'Choose checks that could prove the draft wrong. Re-adding a column or asking the AI if it is sure rarely does.'},
 collab:{rec:'Give the AI the rules and definitions that matter, and when it is wrong say which rule it broke.'}
};
const competenciesFor=role=>COMPETENCIES.map(c=>role==='fullstack'?c:{...c,...(DOMAIN_OVERRIDES[c.id]||{})});

const ROLE_COHORTS={
 fullstack:COHORT,
 marketing:[['Marketer 01','Growth',[74,66,60,72,78,49,63]],['Marketer 02','Growth',[86,80,77,79,84,70,74]],['Marketer 03','Brand',[61,52,41,58,69,36,55]],['Marketer 04','Brand',[69,71,65,66,58,55,60]],['Marketer 05','Lifecycle',[79,73,70,75,72,66,71]]],
 finance:[['Analyst 01','FP&A',[83,77,75,86,64,81,70]],['Analyst 02','FP&A',[66,62,58,71,47,68,52]],['Analyst 03','Controlling',[90,84,86,88,73,89,78]],['Analyst 04','Controlling',[72,59,63,76,55,61,49]],['Analyst 05','Treasury',[57,49,46,64,52,44,45]]],
 analyst:[['Analyst 11','Product',[80,75,72,78,82,69,73]],['Analyst 12','Product',[64,48,53,70,76,42,58]],['Analyst 13','Operations',[88,86,83,81,79,85,76]],['Analyst 14','Operations',[71,68,66,69,61,57,62]],['Analyst 15','Marketing science',[59,55,44,62,71,39,50]]]
};
