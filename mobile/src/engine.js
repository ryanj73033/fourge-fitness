// FORGE engine: food data, targets, meal planner, weight trend, expenditure and recovery.
// Pure JavaScript, no UI. Reads app state from DB (src/store.js).
import { DB } from './store';

/* ---------- small helpers ---------- */
export const r0 = n => Math.round(+n || 0);
export const r1 = n => Math.round((+n || 0) * 10) / 10;
export const iso = d => { const z = new Date(d); z.setMinutes(z.getMinutes() - z.getTimezoneOffset()); return z.toISOString().slice(0, 10); };
export const today = () => iso(new Date());
export const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
export const dow = s => (new Date(s + 'T12:00:00').getDay() + 6) % 7;
export const mondayOf = s => addDays(s, -dow(s));
export const nice = s => new Date(s + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const toMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
export const fmtT = m => { m = ((Math.round(m / 5) * 5) % 1440 + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60; return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
export const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const LB = 2.20462;
export const DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function h32(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const sum = list => list.reduce((a, x) => ({ k: a.k + (+x.k || 0), p: a.p + (+x.p || 0), c: a.c + (+x.c || 0), f: a.f + (+x.f || 0), fb: a.fb + (+x.fb || 0) }), { k: 0, p: 0, c: 0, f: 0, fb: 0 });

/* ---------- food database (per 100 g, cooked weight unless noted) ---------- */
const FD=[
['chicken','Chicken breast','chicken',165,31,0,3.6,0,'Proteins','meat',null,[1.33,'raw']],
['turkey93','Ground turkey 93%','turkey',176,23,0,9,0,'Proteins','meat',null,[1.3,'raw']],
['beef90','Ground beef 90/10','beef',217,26,0,11.7,0,'Proteins','meat',null,[1.3,'raw']],
['steak','Sirloin steak','steak',190,29,0,7.5,0,'Proteins','meat',null,[1.3,'raw']],
['deli','Deli turkey breast','turkey',104,17,4,1.7,0,'Proteins','meat',[28,'slice#'],null],
['salmon','Salmon','salmon',206,22,0,12,0,'Proteins','fish',null,[1.25,'raw']],
['cod','Cod','cod',105,23,0,0.9,0,'Proteins','fish',null,[1.25,'raw']],
['shrimp','Shrimp','shrimp',99,24,0.2,0.3,0,'Proteins','fish',null,[1.2,'raw']],
['tuna','Tuna, canned in water','tuna',116,25.5,0,0.8,0,'Proteins','fish',[113,'can#'],null],
['tofu','Extra-firm tofu','tofu',144,17.3,2.8,8.7,2.3,'Proteins','veg',[397,'block#'],null],
['eggs','Eggs','eggs',143,12.6,0.7,9.5,0,'Dairy & eggs','veg',[50,'large egg#'],null],
['whites','Egg whites','egg whites',52,10.9,0.7,0.2,0,'Dairy & eggs','veg',[33,'egg white#'],null],
['yogurt','Greek yogurt, nonfat','Greek yogurt',59,10.2,3.6,0.4,0,'Dairy & eggs','veg',[170,'single cup#'],null],
['cottage','Cottage cheese 2%','cottage cheese',84,11,4.3,2.3,0,'Dairy & eggs','veg',[226,'cup#'],null],
['milk','Milk 2%','milk',50,3.3,4.8,2,0,'Dairy & eggs','veg',[244,'cup#'],null],
['cheddar','Cheddar','cheddar',403,25,1.3,33,0,'Dairy & eggs','veg',[28,'oz'],null],
['mozz','Mozzarella, part-skim','mozzarella',254,24,2.8,16,0,'Dairy & eggs','veg',[28,'oz'],null],
['feta','Feta','feta',264,14,4,21,0,'Dairy & eggs','veg',[28,'oz'],null],
['parm','Parmesan','parmesan',431,38,4,29,0,'Dairy & eggs','veg',[5,'tbsp'],null],
['whey','Whey protein','protein',400,80,8,6,0,'Pantry','veg',[30,'scoop#'],null],
['rice','White rice','rice',130,2.7,28,0.3,0.4,'Grains & bread','veg',[158,'cup# cooked'],[0.36,'dry']],
['brice','Brown rice','brown rice',123,2.7,25.6,1,1.6,'Grains & bread','veg',[195,'cup# cooked'],[0.38,'dry']],
['quinoa','Quinoa','quinoa',120,4.4,21.3,1.9,2.8,'Grains & bread','veg',[185,'cup# cooked'],[0.36,'dry']],
['pasta','Pasta','pasta',158,5.8,31,0.9,1.8,'Grains & bread','veg',[140,'cup# cooked'],[0.43,'dry']],
['oats','Rolled oats (dry)','oats',379,13,67.7,6.5,10.1,'Grains & bread','veg',[80,'cup#'],null],
['granola','Granola','granola',471,10,64,20,5,'Grains & bread','veg',[120,'cup#'],null],
['bread','Whole wheat bread','toast',252,12.4,42.7,3.5,6,'Grains & bread','veg',[32,'slice#'],null],
['bagel','Plain bagel','bagel',257,10,50,1.6,2.3,'Grains & bread','veg',[105,'bagel#'],null],
['tortilla','Flour tortilla','tortilla',304,8,50,8,2.4,'Grains & bread','veg',[45,'tortilla#'],null],
['ricecake','Rice cakes','rice cakes',387,8,81,3,3.2,'Grains & bread','veg',[9,'cake#'],null],
['potato','Potatoes','potatoes',93,2.5,21,0.1,2.2,'Produce','veg',[173,'medium potato#es'],null],
['sweetpot','Sweet potato','sweet potato',90,2,20.7,0.2,3.3,'Produce','veg',[150,'sweet potato#es'],null],
['beans','Black beans','black beans',132,8.9,23.7,0.5,8.7,'Pantry','veg',[172,'cup#'],null],
['banana','Banana','banana',89,1.1,22.8,0.3,2.6,'Produce','veg',[118,'banana#'],null],
['apple','Apple','apple',52,0.3,13.8,0.2,2.4,'Produce','veg',[182,'apple#'],null],
['blueb','Blueberries','blueberries',57,0.7,14.5,0.3,2.4,'Produce','veg',[148,'cup#'],null],
['strawb','Strawberries','strawberries',32,0.7,7.7,0.3,2,'Produce','veg',[152,'cup#'],null],
['broccoli','Broccoli','broccoli',35,2.4,7.2,0.4,3.3,'Produce','veg',[156,'cup#'],null],
['gbeans','Green beans','green beans',35,1.9,7.9,0.3,3.2,'Produce','veg',[125,'cup#'],null],
['spinach','Spinach','spinach',23,2.9,3.6,0.4,2.2,'Produce','veg',[30,'cup#'],null],
['greens','Mixed greens','greens',20,1.5,3.5,0.2,2,'Produce','veg',[35,'cup#'],null],
['pepper','Bell pepper','pepper',31,1,6,0.3,2.1,'Produce','veg',[120,'pepper#'],null],
['onion','Onion','onion',40,1.1,9.3,0.1,1.7,'Produce','veg',[110,'onion#'],null],
['tomato','Tomato','tomato',18,0.9,3.9,0.2,1.2,'Produce','veg',[123,'tomato#es'],null],
['cucumber','Cucumber','cucumber',15,0.7,3.6,0.1,0.5,'Produce','veg',[300,'cucumber#'],null],
['avocado','Avocado','avocado',160,2,8.5,14.7,6.7,'Produce','veg',[150,'avocado#'],null],
['crushed','Crushed tomatoes','crushed tomatoes',32,1.6,7.3,0.3,1.9,'Pantry','veg',[240,'cup#'],null],
['salsa','Salsa','salsa',36,1.5,7,0.2,1.8,'Pantry','veg',[16,'tbsp'],null],
['soy','Soy sauce, low-sodium','soy sauce',53,8,4.9,0.6,0.8,'Pantry','veg',[16,'tbsp'],null],
['honey','Honey','honey',304,0.3,82,0,0.2,'Pantry','veg',[21,'tbsp'],null],
['hummus','Hummus','hummus',166,7.9,14.3,9.6,6,'Pantry','veg',[15,'tbsp'],null],
['oil','Olive oil','olive oil',884,0,0,100,0,'Pantry','veg',[13.5,'tbsp'],null],
['pb','Peanut butter','peanut butter',588,25,20,50,6,'Pantry','veg',[16,'tbsp'],null],
['almonds','Almonds','almonds',579,21,21.6,49.9,12.5,'Pantry','veg',[28,'oz'],null]];
export const F = Object.fromEntries(FD.map(([id, n, sh, k, p, c, f, fb, cat, t, u, b]) => [id, { id, n, sh, k, p, c, f, fb, cat, t, u, b }]));
export const FOODS = FD.map(r => F[r[0]]);
export const BYNAME = Object.fromEntries(FD.map(r => [r[1].toLowerCase(), r[0]]));
const CAPS = { ricecake: 60, honey: 40, tortilla: 135, bread: 128, bagel: 210, oats: 160, granola: 120, banana: 240, apple: 364, blueb: 300, strawb: 400 };
const FCAP = { oil: 30, pb: 48, almonds: 56, cheddar: 56, feta: 60, mozz: 84, parm: 20, avocado: 150 };
export const AISLES = ['Proteins', 'Dairy & eggs', 'Grains & bread', 'Produce', 'Pantry'];
export const COOK={
chicken:'Chicken: pound to an even thickness, season (salt, pepper, garlic powder, paprika) and sear in a hot oiled skillet 5–7 min per side, or bake at 425°F / 220°C for 18–22 min, until it reads 165°F / 74°C. Rest 5 min, then slice.',
turkey93:'Turkey: brown in a hot pan 7–9 min, breaking it up, until no pink remains (165°F / 74°C). Season with salt, pepper and garlic.',
beef90:'Beef: brown in a hot pan 7–9 min, breaking it up, to 160°F / 71°C; drain the fat.',
steak:'Steak: pat dry, season generously and sear in a very hot pan 3–4 min per side. USDA safe minimum is 145°F / 63°C with a 3-min rest. Slice against the grain.',
salmon:'Salmon: season and bake at 400°F / 200°C for 12–15 min (or air-fry 8–10 min) until it flakes and reaches 145°F / 63°C.',
cod:'Cod: season with lemon, garlic and paprika; bake at 400°F / 200°C for 10–12 min until opaque and flaky (145°F / 63°C).',
shrimp:'Shrimp: pat dry, season and sauté in a hot pan 2–3 min per side until pink and opaque.',
tuna:'Tuna: drain well and flake with a fork.',
tofu:'Tofu: press 10–15 min, cube, toss with 1 tsp cornstarch and salt, then pan-fry or air-fry at 400°F / 200°C for 12–15 min until golden.',
whites:'Eggs: whisk the whole eggs and egg whites together and cook in a nonstick pan over medium-low heat, stirring gently, until just set.',
rice:'Rice: rinse, then simmer 1 part rice to 1¼ parts water, covered, 15 min; rest 10 min. Weigh after cooking.',
brice:'Brown rice: simmer 1 part rice to 2 parts water, covered, 40–45 min; rest 10 min. Weigh after cooking.',
quinoa:'Quinoa: rinse, then simmer 1 part quinoa to 2 parts water, covered, 15 min; fluff with a fork.',
pasta:'Pasta: boil in well-salted water per the package (usually 9–11 min), drain and weigh.',
potato:'Potatoes: cube, toss with a little of the oil and roast at 425°F / 220°C for 25–30 min, or microwave whole 6–8 min.',
sweetpot:'Sweet potato: cube and roast at 425°F / 220°C for 25 min, or microwave whole 6–8 min until soft.',
oats:'Oats: simmer with water (and the milk, if listed) 2–3 min, stirring, or microwave 90 sec.',
broccoli:'Broccoli: steam 4–5 min until bright green, or roast at 425°F / 220°C for 15–18 min.',
gbeans:'Green beans: steam 5 min or sauté with garlic 5–6 min.'};
export const R=[
{id:'oats',s:'B',n:'Protein power oats',t:8,P:['whey','yogurt'],C:['oats'],X:[['blueb',75],['milk',120]],Fa:['pb','almonds'],a:['Off the heat, let the oats cool a minute, then stir in the {p} so it doesn’t clump.','Top with the blueberries and {fa}. Overnight version: mix everything cold and refrigerate.']},
{id:'scramble',s:'B',n:'Loaded egg scramble & {C}',t:12,P:['whites'],C:['bread','bagel','potato'],X:[['eggs',100],['spinach',40],['pepper',60]],Fa:['avocado','cheddar'],a:['Dice the pepper and sauté 3 min; add the spinach until wilted, then add the eggs.','Serve with the {c} and {fa}. Hot sauce is free.']},
{id:'parfait',s:'B S',n:'{P} crunch bowl',t:3,P:['yogurt','cottage'],C:['granola','oats'],X:[['strawb',100]],Fa:['almonds','pb'],a:['Layer the {p}, strawberries and {c} in a bowl or jar.','Top with the {fa}; cinnamon on top.']},
{id:'burrito',s:'B',n:'Breakfast burritos',t:12,P:['whites','deli'],C:['tortilla'],X:[['eggs',50],['beans',60],['salsa',40]],Fa:['cheddar','avocado'],a:['Warm the beans in a small pan; cook the {p} with the eggs.','Fill the warm tortillas with eggs, beans, {fa} and salsa; roll tight.','Batch tip: wrap each in foil, refrigerate up to 4 days and reheat 60–90 sec.']},
{id:'bagelsand',s:'B',n:'Turkey & egg breakfast sandwich',t:10,P:['deli'],C:['bagel','bread'],X:[['eggs',50],['spinach',20]],Fa:['cheddar'],a:['Toast the {c}; fry the egg in a nonstick pan and warm the turkey alongside 30 sec.','Stack egg, turkey, spinach and {fa}.']},
{id:'pre1',s:'PRE',n:'Rice cakes, banana & shake',t:3,P:['whey'],C:['ricecake','bagel'],X:[['banana',100]],a:['Shake the protein with water.','Top the {c} with sliced banana. Eat 60–90 min before training.']},
{id:'pre2',s:'PRE',n:'Yogurt, berries & honey',t:2,P:['yogurt'],C:['honey'],X:[['blueb',100]],a:['Stir the honey into the yogurt and top with berries.']},
{id:'pre3',s:'PRE',n:'Banana toast & shake',t:4,P:['whey'],C:['bread'],X:[['banana',118]],a:['Toast the bread and top with sliced banana; shake the protein with water.']},
{id:'post',s:'POST',n:'Recovery shake',t:3,P:['whey'],C:['banana','oats'],X:[['milk',240]],a:['Blend the protein, milk and {c} with ice until smooth.']},
{id:'bowl',s:'L D',n:'{P} burrito bowl',t:20,P:['chicken','steak','turkey93','shrimp','tofu'],C:['rice','brice'],X:[['beans',80],['salsa',60],['greens',40]],Fa:['avocado','cheddar'],a:['Warm the beans with a pinch of cumin.','Build the bowl: greens, {c}, beans, {p}, salsa and {fa}. Finish with lime.']},
{id:'glazed',s:'L D',n:'Soy-glazed {P} & {C}',t:25,P:['salmon','chicken','tofu','shrimp'],C:['rice','brice'],X:[['broccoli',150],['soy',15]],Fa:['oil'],a:['In the last 2 min, brush the {p} with soy sauce plus grated garlic and ginger.','Toss the broccoli with the {fa} and a pinch of salt.','Serve over the {c}.']},
{id:'plate',s:'L D',n:'{P}, {C} & green beans',t:30,P:['steak','chicken','salmon','cod','turkey93'],C:['sweetpot','potato'],X:[['gbeans',150]],Fa:['oil'],a:['Sauté the green beans in the {fa} with garlic.','Plate with the {p} and {c}; squeeze of lemon over the beans.']},
{id:'bolo',s:'L D',n:'{P} bolognese',t:25,P:['turkey93','beef90'],C:['pasta'],X:[['crushed',150],['onion',50],['spinach',30]],Fa:['parm'],a:['Cook the diced onion with the {p} for its last 3 min.','Add crushed tomatoes, garlic and Italian seasoning; simmer 10 min; stir in the spinach.','Toss with the pasta and top with {fa}.']},
{id:'greek',s:'L D',n:'Greek {P} bowl',t:20,P:['chicken','shrimp','tofu'],C:['quinoa','rice'],X:[['cucumber',80],['tomato',80],['hummus',30]],Fa:['feta','oil'],a:['Marinate the {p} for 10 min in lemon, oregano and garlic before cooking if you have time.','Bowl it: {c}, chopped cucumber and tomato, {p}, hummus and {fa}.']},
{id:'stirfry',s:'L D',n:'{P} veggie stir-fry',t:20,P:['shrimp','chicken','tofu','steak'],C:['rice','brice'],X:[['pepper',100],['broccoli',100],['soy',15]],Fa:['oil'],a:['Heat the {fa} in a wok over high heat; stir-fry the sliced pepper and broccoli 3–4 min.','Add the cooked {p}, soy sauce, garlic and ginger; toss 1 min.','Serve over the {c}.']},
{id:'wrap',s:'L',n:'{P} wrap',t:8,P:['tuna','chicken','deli'],C:['tortilla','bread'],X:[['greens',40],['tomato',60]],Fa:['avocado','cheddar'],a:['Mash or slice the {fa} and mix with the {p}, lemon, salt and pepper.','Fill the {c} with greens, tomato and the filling; roll and halve.']},
{id:'sheet',s:'L D',n:'Sheet-pan {P} & {C}',t:35,P:['chicken','salmon','tofu'],C:['potato','sweetpot'],X:[['pepper',100],['onion',60]],Fa:['oil'],a:['Toss the sliced pepper and onion with the {fa} and seasoning; roast on the same tray as the {c} for its last 15 min.','Add the {p} to the tray for its cook time above. One tray, minimal cleanup — easy to double for prep.']},
{id:'bake',s:'L D',n:'{P} pasta bake',t:30,P:['cottage','chicken','turkey93'],C:['pasta'],X:[['spinach',60],['crushed',120]],Fa:['mozz'],a:['Mix the cooked pasta with the {p}, crushed tomatoes, spinach and Italian seasoning.','Top with {fa}; bake at 400°F / 200°C for 15 min until bubbling.']},
{id:'friedrice',s:'L D',n:'{P} fried rice',t:15,P:['whites','shrimp','chicken'],C:['rice'],X:[['eggs',100],['pepper',80],['soy',15]],Fa:['oil'],a:['Use cold, day-old rice if you can — it fries instead of steaming.','Heat the {fa} in a wok; cook the eggs and {p}, push aside, add the diced pepper 2 min.','Add the rice and soy sauce; toss over high heat 3 min.']},
{id:'snack1',s:'S',n:'{P} & {C}',t:2,P:['cottage','yogurt'],C:['apple','strawb','blueb'],Fa:['almonds'],a:['Serve the {p} with the {c} and {fa}; cinnamon on top.']},
{id:'snack2',s:'S',n:'Shake & {C}',t:2,P:['whey'],C:['banana','apple'],X:[['milk',200]],Fa:['pb'],a:['Shake the protein with the milk; eat the {c} with the {fa}.']},
{id:'snack3',s:'S',n:'Turkey roll-ups & rice cakes',t:5,P:['deli'],C:['ricecake'],X:[['cucumber',80]],Fa:['cheddar'],a:['Roll the turkey around strips of {fa} and cucumber; serve with the rice cakes.']}];
export const SLOT = { B: 'Breakfast', L: 'Lunch', D: 'Dinner', S: 'Snack', PRE: 'Pre-workout', POST: 'Post-workout shake' };

/* ---------- restaurants ---------- */
export const CHIP=[
['chicken','Chicken',180,32,0,7,'Protein'],['steak','Steak',150,21,1,6,'Protein'],['barbacoa','Barbacoa',170,24,2,7,'Protein'],['carnitas','Carnitas',210,23,0,12,'Protein'],['sofritas','Sofritas',150,8,9,10,'Protein'],
['wrice','White rice',210,4,40,4,'Base'],['brice','Brown rice',210,4,36,6,'Base'],['sgreens','Supergreens',15,1,3,0,'Base'],['romaine','Romaine',5,0,1,0,'Base'],['tortilla','Flour tortilla (burrito)',320,9,49,9,'Base'],
['bbeans','Black beans',130,8,22,1.5,'Beans & veg'],['pbeans','Pinto beans',130,8,21,1.5,'Beans & veg'],['fajita','Fajita veggies',20,1,5,0,'Beans & veg'],
['tsalsa','Fresh tomato salsa',25,0,4,0,'Toppings'],['csalsa','Roasted chili-corn salsa',80,3,16,1.5,'Toppings'],['gsalsa','Tomatillo-green salsa',15,0,4,0,'Toppings'],
['cheese','Cheese',110,6,1,8,'Toppings'],['sour','Sour cream',110,2,2,9,'Toppings'],['guac','Guacamole',230,2,8,22,'Toppings']].map(([id,n,k,p,c,f,g])=>({id,n,k,p,c,f,g}));
export const CH=Object.fromEntries(CHIP.map(x=>[x.id,x]));
export const ORDERS=[
{ch:'Chick-fil-A',n:'12-ct Grilled Nuggets',how:'Dip in Zesty Buffalo (25 kcal) or Barbeque (45 kcal) instead of Chick-fil-A Sauce (140 kcal).',k:200,p:38,c:2,f:4.5},
{ch:'Chick-fil-A',n:'12-ct + 8-ct Grilled Nuggets',how:'Two entrées, one big post-workout protein hit for a light-sauce day.',k:330,p:63,c:3,f:7.5},
{ch:'Chick-fil-A',n:'8-ct Grilled Nuggets',how:'The lightest protein on the menu; good as a snack.',k:130,p:25,c:1,f:3},
{ch:'Chick-fil-A',n:'8-ct Nuggets (breaded)',how:'Still high protein if you want the classic; skip the fries.',k:250,p:27,c:11,f:11},
{ch:'Chipotle',n:'Double-chicken salad bowl',how:'Supergreens, double chicken, black beans, fajita veggies, fresh tomato + tomatillo-green salsa.',chip:{chicken:2,sgreens:1,bbeans:1,fajita:1,tsalsa:1,gsalsa:1}},
{ch:'Chipotle',n:'Classic chicken bowl',how:'White rice, chicken, black beans, fajita veggies, fresh tomato salsa.',chip:{chicken:1,wrice:1,bbeans:1,fajita:1,tsalsa:1}},
{ch:'Chipotle',n:'Steak bowl, light rice',how:'Light brown rice, steak, pinto beans, fajita veggies, fresh tomato salsa.',chip:{steak:1,brice:.5,pbeans:1,fajita:1,tsalsa:1}},
{ch:'Panda Express',n:'Grilled Teriyaki Chicken + Super Greens',how:'Order a plate with Super Greens as the side instead of rice or chow mein.',k:430,p:47,c:24,f:16},
{ch:'Panda Express',n:'Grilled Teriyaki Chicken (entrée)',how:'Add it à la carte to an extra side of Super Greens on a cut.',k:340,p:41,c:14,f:13},
{ch:'Subway',n:'Footlong Pro Rotisserie-Style Chicken',how:'Pro = double protein. Load the veggies; mustard or red wine vinegar instead of mayo.',k:790,p:75,c:79,f:19},
{ch:'Subway',n:'Rotisserie-Style Chicken Protein Bowl',how:'No bread: all the protein and veggies, low carb.',k:220,p:30,c:8,f:8},
{ch:'Subway',n:'6" Rotisserie-Style Chicken',how:'Standard veggies, no cheese or mayo.',k:310,p:24,c:40,f:6},
{ch:'CAVA',n:'Greens + double grilled chicken',how:'SuperGreens, double grilled chicken, tzatziki, cucumber, tomato, red onion, pickled onions, feta.',k:560,p:62,c:18,f:25,est:true},
{ch:'CAVA',n:'Black lentils + steak bowl',how:'Black lentil base, steak, light toppings, yogurt dill dressing.',k:550,p:46,c:45,f:24,est:true},
{ch:'Starbucks',n:'Egg White & Roasted Red Pepper Egg Bites ×2',how:'Two orders = a 24 g protein breakfast. Add a banana on training days.',k:340,p:24,c:22,f:16},
{ch:'Starbucks',n:'Egg White & Roasted Red Pepper Egg Bites',how:'Lightest high-protein breakfast on the menu.',k:170,p:12,c:11,f:8},
{ch:'McDonald\'s',n:'Egg McMuffin',how:'The most protein-dense breakfast sandwich there; skip the hash brown.',k:310,p:17,c:30,f:13}];
export function chipSum(sel) { return Object.entries(sel).reduce((a, [id, q]) => { const x = CH[id]; if (!x || !q) return a; a.k += x.k * q; a.p += x.p * q; a.c += x.c * q; a.f += x.f * q; return a; }, { k: 0, p: 0, c: 0, f: 0 }); }
ORDERS.forEach(o => { if (o.chip) Object.assign(o, chipSum(o.chip)); });

/* ---------- days & weeks ---------- */
export function getDay(d) { if (!DB.days[d]) DB.days[d] = { foods: [], water: 0, rec: null }; return DB.days[d]; }
export function getWeek(m) { if (!DB.weeks[m]) DB.weeks[m] = { days: {}, got: {}, seed: 0 }; return DB.weeks[m]; }

/* ---------- targets ---------- */
export const PHASE = { '-500': 'Cut', '-250': 'Slow cut', '0': 'Maintain', '250': 'Lean bulk', '500': 'Bulk' };
export function calc(p) {
  const bmr = 10 * p.wKg + 6.25 * p.hCm - 5 * p.age + (p.sex === 'm' ? 5 : -161), tdee = bmr * p.act;
  let k = tdee + (+p.goal); const floor = p.sex === 'm' ? 1500 : 1200, floored = k < floor; if (floored) k = floor;
  const P = p.wKg * (+p.goal < 0 ? 2.2 : 1.8), Fg = Math.max(p.wKg * 0.8, (k * 0.25) / 9), C = Math.max(50, (k - P * 4 - Fg * 9) / 4);
  return { bmr: r0(bmr), tdee: r0(tdee), k: r0(k), p: r0(P), c: r0(C), f: r0(Fg), floored };
}
export const base = () => { const p = DB.profile; return p.custom && p.ct ? { ...p.ct } : calc(p); };
export const isTrain = d => (DB.profile.trainDays || []).includes(dow(d));
export function targetsFor(d) {
  const p = DB.profile, b = base(), nt = (p.trainDays || []).length, tr = isTrain(d); let c = b.c;
  if (p.cycle !== false && nt > 0 && nt < 7) c = tr ? b.c * 1.15 : Math.max(b.c * 0.6, b.c * (1 - (0.15 * nt) / (7 - nt)));
  const k = r0(b.k + 4 * (c - b.c));
  return { k, p: r0(b.p), c: r0(c), f: r0(b.f), fb: r0((14 * k) / 1000), water: r1(p.wKg * 0.035 + (tr ? 0.5 : 0)), train: tr };
}

/* ---------- food preferences ---------- */
function avoidTerms() { const t = []; String(DB.profile.notes || '').toLowerCase().replace(/(?:no|avoid|hate|without|allergic to|don'?t like)\s+([a-z][a-z -]{2,20}?)(?=[,.;!]|\s+and\b|\s+or\b|$)/g, (m, w) => { t.push(w.trim().replace(/e?s$/, '')); }); return t; }
export function allowed(id) {
  const f = F[id], p = DB.profile; if (!f) return false;
  if (p.diet === 'veg' && f.t !== 'veg') return false;
  if (p.diet === 'pesc' && f.t === 'meat') return false;
  if ((p.prefs || {})[id] === -1) return false;
  const nm = f.n.toLowerCase(); if (avoidTerms().some(w => w.length > 2 && nm.includes(w))) return false;
  return true;
}
function pickFrom(pool, rnd) { const al = pool.filter(allowed); if (!al.length) return null; const fav = al.filter(id => DB.profile.prefs?.[id] === 1); const src = fav.length && rnd() < 0.75 ? fav : al; return src[Math.floor(rnd() * src.length)]; }
const canMake = r => (!r.P || r.P.some(allowed)) && (!r.C || r.C.some(allowed));

/* ---------- planner ---------- */
export function schedule(d) {
  const P = DB.profile, n = +P.meals || 4, tr = isTrain(d), W = toMin(P.wake || '06:30'), T = toMin(P.trainTime || '17:30');
  const lunch = Math.max(W + 240, 750);
  const sl = [{ code: 'B', t: W + 30 }, { code: 'L', t: lunch }, { code: 'D', t: 1110 }];
  if (n >= 4) sl.push({ code: 'S', t: 930 });
  if (n >= 5) sl.push({ code: 'S', t: Math.round((W + 30 + lunch) / 30) * 15 });
  if (tr) {
    const mains = sl.filter(s => 'BLD'.includes(s.code));
    const preMain = mains.find(s => s.t >= T - 150 && s.t <= T - 45);
    if (preMain) preMain.role = 'pre';
    else {
      const pre = Math.max(W + 10, T - 75);
      if (n >= 4) { let bi = -1, bd = 1e9; sl.forEach((s, i) => { if (s.code === 'S') { const dd = Math.abs(s.t - pre); if (dd < bd) { bd = dd; bi = i; } } }); if (bi >= 0) sl.splice(bi, 1); }
      sl.push({ code: 'PRE', t: pre, role: 'pre' });
    }
    const post = mains.filter(s => s.role !== 'pre').sort((a, b) => a.t - b.t).find(s => s.t >= T - 30);
    if (post) { post.role = 'post'; post.t = Math.max(post.t, T + 90); } else sl.push({ code: 'POST', t: T + 90, role: 'post' });
  }
  sl.sort((a, b) => a.t - b.t);
  const W8 = { B: 3, L: 3.5, D: 3.5, S: 1.5, PRE: 1.5, POST: 1.5 };
  const w = sl.map(s => { const b = W8[s.code]; if (s.code === 'PRE') return { p: b * 0.7, c: b * 2.2, f: b * 0.15 }; if (s.code === 'POST') return { p: b * 1.3, c: b * 1.6, f: b * 0.2 };
    if (s.role === 'pre') return { p: b, c: b * 1.15, f: b * 0.6 }; if (s.role === 'post') return { p: b, c: b * 1.35, f: b * 0.7 }; return { p: b, c: b, f: b }; });
  const tot = k => w.reduce((a, x) => a + x[k], 0), sp = tot('p'), sc = tot('c'), sf = tot('f');
  return sl.map((s, i) => ({ ...s, sh: { p: w[i].p / sp, c: w[i].c / sc, f: w[i].f / sf } }));
}
function whyFor(s, tr) {
  if (s.code === 'PRE') return 'Fast carbs and some protein 60–90 min before training; low in fat and fiber so it digests quickly.';
  if (s.code === 'POST') return 'Training runs past dinner, so a quick shake covers recovery protein and carbs.';
  if (s.role === 'pre') return 'Pre-training meal: carb-forward and lighter on fat so it’s digested by the time you start.';
  if (s.role === 'post') return 'Post-workout: the biggest carb serving of the day to refill glycogen, plus a full protein dose.';
  if (s.code === 'B') return 'Opens the day with a real protein dose. Spreading protein across meals supports muscle growth.';
  if (s.code === 'S') return 'Bridges the gap between meals and tops up protein.';
  return tr ? 'Balanced plate: lean protein, slow carbs and vegetables.' : 'Rest day: carbs trimmed, protein stays high for recovery.';
}
function itemOf(id, gr) { const f = F[id], m = gr / 100; return { id, food: f.n, g: gr, k: f.k * m, p: f.p * m, c: f.c * m, f: f.f * m, fb: f.fb * m, cat: f.cat }; }
function cookMeal(r, tgt, rnd) {
  const p = r.P ? pickFrom(r.P, rnd) : null; if (r.P && !p) return null;
  const c = r.C ? pickFrom(r.C, rnd) : null; if (r.C && !c) return null;
  const fa = r.Fa ? pickFrom(r.Fa, rnd) : null;
  const g = {}; (r.X || []).forEach(([id, gr]) => { if (allowed(id)) g[id] = (g[id] || 0) + gr; });
  const tot = () => Object.entries(g).reduce((a, [id, gr]) => { const f = F[id], m = gr / 100; a.p += f.p * m; a.c += f.c * m; a.f += f.f * m; return a; }, { p: 0, c: 0, f: 0 });
  const t0 = tot(), rp = Math.max(0, tgt.p - t0.p), rc = Math.max(0, tgt.c - t0.c); let pg = 0, cg = 0;
  if (p && c) { const A = F[p].p / 100, B = F[c].p / 100, C2 = F[p].c / 100, D = F[c].c / 100, det = A * D - B * C2;
    pg = det ? (rp * D - B * rc) / det : rp / A; cg = det ? (A * rc - C2 * rp) / det : rc / D; if (pg < 0) { pg = 0; cg = rc / D; } if (cg < 0) { cg = 0; pg = rp / A; } }
  else if (p) pg = rp / (F[p].p / 100); else if (c) cg = rc / (F[c].c / 100);
  const main = /[LD]/.test(r.s) && p && F[p].cat === 'Proteins';
  if (main && pg < 100) { const extra = ((100 - pg) * F[p].p) / 100; pg = 100; if (c) cg = Math.max(0, cg - extra / (F[c].c / 100)); }
  if (!main && p && pg < 12 && c) { pg = 0; cg = rc / (F[c].c / 100); }
  if (p) g[p] = (g[p] || 0) + Math.min(pg, 500); if (c) g[c] = (g[c] || 0) + Math.min(cg, CAPS[c] || 650);
  if (fa) { const t1 = tot(); g[fa] = (g[fa] || 0) + Math.min(Math.max(0, (tgt.f - t1.f) / (F[fa].f / 100)), FCAP[fa] || 120); }
  const items = Object.entries(g).map(([id, gr]) => [id, Math.round(gr / 5) * 5]).filter(([, gr]) => gr >= 5).map(([id, gr]) => itemOf(id, gr));
  const shp = p ? F[p].sh : '', shc = c ? F[c].sh : '', shf = fa ? F[fa].sh : 'toppings';
  const fill = s => s.replace(/\{P\}/g, cap(shp)).replace(/\{C\}/g, shc).replace(/\{p\}/g, shp).replace(/\{c\}/g, shc).replace(/\{fa\}/g, shf);
  const steps = [...[p, c, ...Object.keys(g)].filter((id, i, a) => id && COOK[id] && a.indexOf(id) === i).map(id => COOK[id]), ...r.a.map(fill)];
  if ((c && F[c].b) || (p && F[p].b)) steps.push('Weigh meat, fish and grains after cooking; the amounts are cooked weights.');
  const swaps = [];
  if (p) { const alt = r.P.filter(x => x !== p && allowed(x)); if (alt.length) swaps.push(`${cap(F[p].sh)} → ${alt.map(x => F[x].sh).join(', ')}`); }
  if (c) { const alt = r.C.filter(x => x !== c && allowed(x)); if (alt.length) swaps.push(`${cap(F[c].sh)} → ${alt.map(x => F[x].sh).join(', ')}`); }
  return { rid: r.id, name: fill(r.n).replace(/\s+/g, ' ').trim(), prep: r.t, items, steps, swaps };
}
function pickRecipe(slot, d, seed, used, wc) {
  const code = slot.code; let list = R.filter(r => r.s.split(' ').includes(code) && canMake(r));
  if (DB.profile.cook === 'quick') { const q = list.filter(r => r.t <= 15); if (q.length >= 2) list = q; }
  if (!list.length) return null;
  const fresh = list.filter(r => !used.has(r.id)); if (fresh.length) list = fresh;
  if (wc) { const rare = list.filter(r => (wc[r.id] || 0) < 2); if (rare.length) list = rare; }
  let key = d + code + seed; if (DB.profile.cook === 'prep' && code === 'L') key = mondayOf(d) + 'L' + Math.floor(seed / 100);
  const rnd = rng(h32(key)); return { r: list[Math.floor(rnd() * list.length)], rnd };
}
export function buildMeal(slot, d, tg, seed, used, wc) {
  const tgt = { p: tg.p * slot.sh.p, c: tg.c * slot.sh.c, f: tg.f * slot.sh.f };
  for (let tries = 0; tries < 6; tries++) {
    const pk = pickRecipe(slot, d, seed + tries * 31, used, wc); if (!pk) break;
    const m = cookMeal(pk.r, tgt, pk.rnd);
    if (m) { used.add(m.rid); if (wc) wc[m.rid] = (wc[m.rid] || 0) + 1; return { ...m, code: slot.code, slot: SLOT[slot.code], t: slot.t, role: slot.role || '', why: whyFor(slot, tg.train) }; }
    used.add(pk.r.id);
  }
  return { code: slot.code, slot: SLOT[slot.code], t: slot.t, role: slot.role || '', name: 'No recipe fits your food choices', why: 'Unmark a few “never” foods so the planner has options.', items: [], steps: [], swaps: [], prep: 0 };
}
export function buildDay(d, seed, wc) { const tg = targetsFor(d), used = new Set(); return { type: tg.train ? 'train' : 'rest', seed, meals: schedule(d).map(s => buildMeal(s, d, tg, seed, used, wc)) }; }
export function buildWeek(m) {
  const w = getWeek(m), seed = (w.seed || 0) + 1; w.seed = seed; const wc = {};
  for (let i = 0; i < 7; i++) { const d = addDays(m, i), old = w.days[d];
    if (old && old.meals.some(x => x.logged) && d < today()) { old.meals.forEach(x => { if (x.rid) wc[x.rid] = (wc[x.rid] || 0) + 1; }); continue; }
    w.days[d] = buildDay(d, seed * 7 + i, wc); }
  w.got = {};
}
export function swapMeal(d, i) {
  const w = getWeek(mondayOf(d)), pl = w.days[d], old = pl.meals[i];
  const slot = schedule(d).find(s => s.code === old.code && Math.abs(s.t - old.t) < 200) || schedule(d)[i];
  const used = new Set(pl.meals.map(x => x.rid).filter(Boolean));
  pl.meals[i] = buildMeal(slot, d, targetsFor(d), h32(uid()) % 100000, used);
  return pl.meals[i];
}
export function household(id, g) {
  const f = F[id]; if (!f || !f.u) return ''; const n = g / f.u[0]; if (n < 0.2) return '';
  const q = n < 3 ? Math.round(n * 4) / 4 : Math.round(n * 2) / 2, w = Math.floor(q), fr = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[q - w] || '';
  return `≈ ${(w || '') + fr || '¼'} ${f.u[1].replace(/#(\w*)/, (m, s) => (q > 1 ? s || 's' : ''))}`;
}
export const wt = g => (DB.profile.units === 'imp' ? (g >= 454 ? `${r1(g / 453.6)} lb` : `${r1(g / 28.35)} oz`) : g >= 1000 ? `${r1(g / 1000)} kg` : `${r0(g)} g`);
export function grocery(m) {
  const w = getWeek(m), tot = {}, other = {};
  for (let i = 0; i < 7; i++) { const pl = w.days[addDays(m, i)]; if (!pl) continue;
    pl.meals.forEach(ml => ml.items.forEach(it => { if (it.id && F[it.id]) tot[it.id] = (tot[it.id] || 0) + it.g; else { other[it.food] = other[it.food] || { g: 0, cat: it.cat || 'Other' }; other[it.food].g += it.g; } })); }
  const rows = {};
  Object.entries(tot).forEach(([id, g]) => { const f = F[id], buy = f.b ? g * f.b[0] : g; (rows[f.cat] = rows[f.cat] || []).push({ key: id, name: f.n, amt: `${wt(buy)}${f.b ? ' ' + f.b[1] : ''}`, hh: household(id, g) }); });
  Object.entries(other).forEach(([n, o]) => { const c = AISLES.includes(o.cat) ? o.cat : 'Other'; (rows[c] = rows[c] || []).push({ key: 'x:' + n, name: n, amt: wt(o.g), hh: '' }); });
  return [...AISLES, 'Other'].filter(c => rows[c]).map(c => ({ cat: c, items: rows[c].sort((a, b) => a.name.localeCompare(b.name)) }));
}
export function prepSessions(m) {
  const w = getWeek(m);
  return [{ name: 'Prep 1', when: nice(addDays(m, -1)), days: [0, 1, 2] }, { name: 'Prep 2', when: nice(addDays(m, 2)) + ' evening', days: [3, 4, 5, 6] }].map(s => {
    const ds = s.days.map(i => addDays(m, i)).filter(d => w.days[d]), batch = {}, boxes = [];
    ds.forEach(d => w.days[d].meals.forEach(ml => { const ck = ml.items.filter(it => it.id && COOK[it.id]); if (!ck.length) return; ck.forEach(it => { batch[it.id] = (batch[it.id] || 0) + it.g; }); boxes.push({ d, ml }); }));
    return { ...s, ds, batch: Object.keys(batch).map(id => ({ id, f: F[id], g: batch[id] })), boxes };
  });
}

/* ---------- weight trend & adaptive expenditure ---------- */
export function trendSeries() {
  const list = [...(DB.profile.bw || [])].sort((a, b) => a.d.localeCompare(b.d)); if (!list.length) return [];
  const out = []; let t = list[0].kg, prev = list[0].d;
  list.forEach((x, i) => { if (i) { const gap = Math.max(1, Math.round((new Date(x.d + 'T12:00:00') - new Date(prev + 'T12:00:00')) / 864e5)); t = t + (1 - Math.pow(0.9, gap)) * (x.kg - t); prev = x.d; } out.push({ d: x.d, w: x.kg, t }); });
  return out;
}
export function trendAt(ser, d) { let v = null; for (const x of ser) { if (x.d <= d) v = x.t; else break; } return v; }
export function expenditure() {
  const ser = trendSeries(), end = addDays(today(), -1), start = addDays(end, -20), ws = ser.filter(x => x.d >= start && x.d <= end), ks = [];
  for (let i = 0; i < 21; i++) { const v = DB.days[addDays(start, i)]; if (v && v.foods && sum(v.foods).k > 800) ks.push(sum(v.foods).k); }
  if (ks.length < 10 || ws.length < 6) return { ready: false, days: ks.length, w: ws.length };
  const t0 = trendAt(ser, ws[0].d), t1 = trendAt(ser, ws[ws.length - 1].d), span = Math.max(7, (new Date(ws[ws.length - 1].d + 'T12:00:00') - new Date(ws[0].d + 'T12:00:00')) / 864e5);
  const avg = ks.reduce((a, b) => a + b, 0) / ks.length;
  return { ready: true, tdee: r0(avg - ((t1 - t0) * 7700) / span), avg: r0(avg) };
}

/* ---------- recovery ---------- */
export function readiness(d) {
  const day = DB.days[d] || { foods: [] }, rec = day.rec || null, yd = addDays(d, -1), prev = DB.days[yd] || { foods: [] }, pt = targetsFor(yd), ps = sum(prev.foods);
  const q = rec?.q || 3, sl = rec && rec.sleep != null && rec.sleep !== '' ? +rec.sleep : null;
  const parts = {
    sleep: sl == null ? 18 : Math.min(30, Math.max(0, (sl - 4) / 4) * 30 * (0.7 + 0.075 * q)),
    body: rec ? ((5 - (rec.sore || 3)) / 4) * 15 + ((5 - (rec.stress || 3)) / 4) * 10 + (((rec.energy || 3) - 1) / 4) * 10 : 17.5,
    fuel: prev.foods.length ? Math.min(1, ps.p / pt.p) * 15 + Math.max(0, Math.min(1, (ps.k / pt.k - 0.6) / 0.3)) * 10 : 15,
    load: (n => (n <= 1 ? 10 : n === 2 ? 6 : 2))(DB.workouts.filter(w => w.date >= addDays(d, -2) && w.date < d).length),
  };
  return { score: r0(parts.sleep + parts.body + parts.fuel + parts.load), parts, rec, fed: prev.foods.length > 0 };
}
export const readinessBand = s => (s >= 80 ? ['Primed to push.', 'Everything lines up. A good day to chase a top set or a PR.'] : s >= 65 ? ['Ready to train.', 'Train as planned; keep your warm-ups honest.'] : s >= 45 ? ['Train, but dial it back.', 'Keep the session, trim a set or two, or cap effort at RPE 7–8.'] : ['Today is for recovery.', 'Go light, walk or do mobility. Fuel and sleep will do more than another hard session.']);
export function recoveryTips() {
  const d = today(), tm = addDays(d, 1), day = getDay(d), t = targetsFor(d), tt = targetsFor(tm), s = sum(day.foods), rec = day.rec || {}, hr = new Date().getHours(), imp = DB.profile.units === 'imp', tips = [];
  const add = (ic, title, body, tag) => tips.push({ ic, title, body, tag });
  if (!day.foods.length) add('!', 'Log today’s food first', 'Tips get specific once FORGE knows what you ate. Snap a meal, scan a barcode or log a planned meal.', 'Setup');
  else {
    const pl = t.p - s.p;
    if (pl > 20) add('P', `Close your protein gap: ${r0(pl)} g left`, 'Protein drives muscle repair. 250 g Greek yogurt ≈ 26 g, one scoop whey ≈ 24 g, 170 g chicken breast ≈ 53 g. Cottage cheese before bed digests slowly.', 'Tonight');
    else add('P', 'Protein target hit', 'Repair is covered. Tomorrow keep spreading protein across meals, roughly 25–50 g each.', 'Done');
    if (tt.train && s.c < t.c * 0.85) add('C', `Top off carbs for tomorrow: +${r0(t.c - s.c)} g`, 'Tomorrow is a training day and carbs tonight refill glycogen. 1 cup cooked rice ≈ 45 g, a medium potato ≈ 37 g, a banana ≈ 27 g.', 'Tonight');
    if (s.k < t.k * 0.7 && hr >= 17) add('kcal', `${r0(t.k - s.k)} kcal under target`, 'A gap this big slows recovery and hurts tomorrow’s session. Eat a full, balanced dinner.', 'Tonight');
    if (s.k > t.k * 1.15) add('kcal', `${r0(s.k - t.k)} kcal over target`, 'One day doesn’t move your trend. Get back to plan tomorrow; no need to make up for it.', 'Mindset');
  }
  const wml = day.water || 0, wtg = t.water * 1000;
  if (wml < wtg * 0.8) add('H₂O', `Drink ${imp ? r0((wtg - wml) / 29.57) + ' oz' : r1((wtg - wml) / 1000) + ' L'} more water`, 'Mild dehydration hurts strength and recovery. Spread it out and taper in the last hour before bed.', 'Tonight');
  if (rec.sleep != null && rec.sleep < 7) add('Zz', `Only ${rec.sleep} h of sleep last night`, 'Aim for 7–9 h tonight: consistent bedtime, cool dark room, screens off 30–60 min before bed, no caffeine in the 8 h before sleep.', 'Tonight');
  else add('Zz', 'Protect tonight’s sleep', 'Most recovery happens while you sleep. Keep a consistent bedtime and a cool, dark room.', 'Tonight');
  if ((rec.sore || 0) >= 4) add('↻', 'High soreness', 'A 20–30 min walk or easy bike plus 10 min of mobility on sore areas. Add extra warm-up sets tomorrow.', 'Tomorrow');
  if ((rec.stress || 0) >= 4) add('~', 'Stress is running high', 'A 10-minute walk outside or slow breathing (4 s in, 6 s out). Keep tomorrow’s intensity moderate.', 'Tonight');
  if (DB.workouts.filter(w => w.date > addDays(d, -3) && w.date <= d).length >= 3) add('!', '3 sessions in 3 days', 'You adapt during rest. If lifts are slipping, take a rest day or a lighter session.', 'Tomorrow');
  if (tt.train) add('⏱', 'Pre-workout timing tomorrow', `Session at ${fmtT(toMin(DB.profile.trainTime))}: eat a carb-forward meal 2–3 h before, or a light snack 60–90 min before.`, 'Tomorrow');
  return tips;
}
export const e1rm = (w, r) => (r > 0 && w > 0 ? (r === 1 ? w : w * (1 + r / 30)) : 0);
export const EXS = ['Bench press', 'Incline dumbbell press', 'Overhead press', 'Lateral raise', 'Tricep pushdown', 'Dips', 'Deadlift', 'Barbell row', 'Pull-up', 'Lat pulldown', 'Seated cable row', 'Face pull', 'Bicep curl', 'Hammer curl', 'Back squat', 'Front squat', 'Leg press', 'Romanian deadlift', 'Bulgarian split squat', 'Leg curl', 'Leg extension', 'Hip thrust', 'Calf raise'];
