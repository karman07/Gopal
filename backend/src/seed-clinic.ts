import './env.js';
import mongoose from 'mongoose';
import { ConcernSchema, DiseaseSchema, DoctorSchema } from './common/models.js';
import { slugify } from './common/security.js';

// Idempotent: diseases A–Z and the doctors panel. Edit everything later from the admin panel.
await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/gopal');
const Concern = mongoose.model('Concern', ConcernSchema);
const Disease = mongoose.model('Disease', DiseaseSchema);
const Doctor = mongoose.model('Doctor', DoctorSchema);
const g = (n: string) => `/generated/${n}.webp`;
const IMG: Record<string, string> = { digestion: 'concern-digestion', immunity: 'concern-immunity', 'joints-mobility': 'concern-joints', 'skin-hair': 'concern-skin-hair', 'stress-sleep': 'concern-sleep', 'womens-wellness': 'concern-womens' };

// name | concern | summary | symptoms | tips
const D: [string, string, string, string[], string[]][] = [
  ['Acidity', 'digestion', 'Excess pitta in the stomach shows up as burning and sour belching.', ['Burning in chest or throat', 'Sour belching', 'Heaviness after meals'], ['Eat at regular times', 'Avoid very spicy and fried food', 'Sip cool water or coconut water']],
  ['Acne', 'skin-hair', 'Ayurveda links acne to aggravated pitta and impure blood.', ['Pimples and blackheads', 'Oily skin', 'Marks after healing'], ['Wash the face twice daily', 'Reduce oily and sugary food', 'Drink plenty of water']],
  ['Allergy', 'immunity', 'A sensitive immune response to dust, pollen or food.', ['Sneezing and watery eyes', 'Itching or rashes', 'Blocked nose'], ['Keep the room dust free', 'Steam inhalation helps', 'Note and avoid your triggers']],
  ['Anxiety', 'stress-sleep', 'A restless vata mind that finds it hard to settle.', ['Racing thoughts', 'Restlessness', 'Palpitations'], ['Daily pranayama', 'Warm oil massage', 'Keep a fixed sleep time']],
  ['Arthritis', 'joints-mobility', 'Stiff, painful joints, often worse in cold weather.', ['Joint pain and swelling', 'Morning stiffness', 'Reduced movement'], ['Gentle daily movement', 'Warm compress', 'Prefer warm, freshly cooked food']],
  ['Asthma', 'immunity', 'Breathlessness and wheeze from a kapha-vata imbalance in the lungs.', ['Wheezing', 'Chest tightness', 'Night-time cough'], ['Avoid cold drinks', 'Practise breathing exercises', 'Stay away from smoke and dust']],
  ['Back Pain', 'joints-mobility', 'Pain in the lower or upper back from strain, posture or vata.', ['Dull or sharp back ache', 'Stiffness on rising', 'Pain on bending'], ['Sit upright', 'Warm oil massage', 'Stretch every hour']],
  ['Bloating', 'digestion', 'A gassy, full feeling when digestion is sluggish.', ['Swollen belly', 'Gas', 'Heaviness'], ['Eat slowly', 'Sip warm water', 'Avoid heavy late dinners']],
  ['Cold & Cough', 'immunity', 'Seasonal kapha build-up in the chest and nose.', ['Runny nose', 'Cough', 'Sore throat'], ['Drink warm tulsi tea', 'Steam inhalation', 'Rest well']],
  ['Constipation', 'digestion', 'Dry, infrequent stools from aggravated vata.', ['Hard stools', 'Straining', 'Bloating'], ['Eat fibre-rich food', 'Drink warm water in the morning', 'Walk daily']],
  ['Dandruff', 'skin-hair', 'Flaking and itching of the scalp.', ['White flakes', 'Itchy scalp', 'Dry hair'], ['Oil the scalp weekly', 'Wash with a gentle shampoo', 'Keep combs clean']],
  ['Depression', 'stress-sleep', 'Persistent low mood and loss of interest.', ['Low mood', 'Poor sleep', 'Loss of energy'], ['Morning sunlight and exercise', 'Stay connected with people', 'Speak to a practitioner early']],
  ['Diabetes', 'digestion', 'High blood sugar, known as madhumeha in Ayurveda.', ['Increased thirst', 'Frequent urination', 'Tiredness'], ['Limit sweets and refined flour', 'Walk after meals', 'Monitor sugar regularly']],
  ['Eczema', 'skin-hair', 'Dry, itchy and inflamed skin patches.', ['Itching', 'Dry red patches', 'Cracking skin'], ['Moisturise often', 'Avoid harsh soaps', 'Wear soft cotton']],
  ['Fatigue', 'immunity', 'Constant tiredness that rest does not fix.', ['Low energy', 'Poor concentration', 'Body ache'], ['Sleep before 11 pm', 'Eat iron-rich food', 'Stay hydrated']],
  ['Fever', 'immunity', 'Raised body temperature as the body fights infection.', ['High temperature', 'Chills', 'Body ache'], ['Rest and drink fluids', 'Eat light, warm food', 'See a doctor if it lasts over 3 days']],
  ['Gas', 'digestion', 'Trapped wind causing discomfort and pain.', ['Abdominal cramps', 'Belching', 'Passing wind'], ['Chew food well', 'Add ajwain and jeera to meals', 'Avoid beans late at night']],
  ['Gout', 'joints-mobility', 'Painful joint swelling from excess uric acid.', ['Sudden joint pain', 'Redness and swelling', 'Warm joint'], ['Cut down red meat and alcohol', 'Drink plenty of water', 'Keep weight healthy']],
  ['Hair Fall', 'skin-hair', 'Thinning hair from stress, nutrition or pitta.', ['Hair on comb or pillow', 'Thinning crown', 'Weak roots'], ['Oil massage twice a week', 'Eat protein and greens', 'Manage stress']],
  ['Hypertension', 'stress-sleep', 'Raised blood pressure, often linked to stress and diet.', ['Headache', 'Dizziness', 'Often no symptoms'], ['Reduce salt', 'Walk daily', 'Check blood pressure regularly']],
  ['Indigestion', 'digestion', 'Weak digestive fire (agni) leaving food undigested.', ['Fullness', 'Nausea', 'Loss of appetite'], ['Eat only when hungry', 'Ginger before meals', 'Avoid cold food']],
  ['Insomnia', 'stress-sleep', 'Difficulty falling or staying asleep.', ['Trouble falling asleep', 'Waking at night', 'Daytime tiredness'], ['Warm oil foot massage', 'Switch off screens early', 'Warm milk at night']],
  ['Irregular Periods', 'womens-wellness', 'Cycles that are late, early or missed.', ['Missed periods', 'Heavy or scanty flow', 'Cramps'], ['Keep regular sleep and meals', 'Gentle yoga', 'Avoid extreme dieting']],
  ['Joint Pain', 'joints-mobility', 'Aching joints from vata imbalance or overuse.', ['Pain on movement', 'Stiffness', 'Cracking sounds'], ['Warm sesame oil massage', 'Keep moving gently', 'Avoid cold exposure']],
  ['Knee Pain', 'joints-mobility', 'Pain around the knee with wear, injury or weight.', ['Pain on stairs', 'Swelling', 'Stiffness'], ['Strengthen thigh muscles', 'Maintain healthy weight', 'Avoid sitting cross-legged for long']],
  ['Leucorrhoea', 'womens-wellness', 'White vaginal discharge, often linked to weakness or infection.', ['White discharge', 'Weakness', 'Lower back ache'], ['Maintain hygiene', 'Wear cotton underwear', 'Eat nourishing food']],
  ['Low Immunity', 'immunity', 'Frequent infections and slow recovery.', ['Frequent colds', 'Slow healing', 'Tiredness'], ['Daily chyawanprash-style tonics', 'Sleep well', 'Eat seasonal fruit']],
  ['Menopause', 'womens-wellness', 'The natural end of periods, with hormonal changes.', ['Hot flushes', 'Mood swings', 'Poor sleep'], ['Eat calcium-rich food', 'Do light exercise', 'Practise relaxation']],
  ['Migraine', 'stress-sleep', 'Recurring one-sided headaches, often with nausea.', ['Throbbing headache', 'Light sensitivity', 'Nausea'], ['Keep regular meals', 'Rest in a dark room', 'Note triggers']],
  ['Obesity', 'digestion', 'Excess weight from slow metabolism and kapha.', ['Weight gain', 'Breathlessness', 'Sluggishness'], ['Walk 45 minutes daily', 'Prefer warm light food', 'Avoid daytime sleep']],
  ['Osteoporosis', 'joints-mobility', 'Weak, brittle bones, common after menopause and with age.', ['Back pain', 'Loss of height', 'Easy fractures'], ['Calcium and vitamin D', 'Weight-bearing exercise', 'Morning sunlight']],
  ['PCOD / PCOS', 'womens-wellness', 'Hormonal imbalance causing cysts and irregular cycles.', ['Irregular periods', 'Weight gain', 'Acne or facial hair'], ['Regular exercise', 'Cut refined sugar', 'Manage stress']],
  ['Pigmentation', 'skin-hair', 'Dark patches from sun, hormones or pitta.', ['Dark patches', 'Uneven tone', 'Melasma'], ['Use sun protection', 'Eat antioxidant-rich food', 'Avoid harsh scrubs']],
  ['Piles', 'digestion', 'Swollen veins at the rectum, often with constipation.', ['Pain or itching', 'Bleeding', 'Straining'], ['Eat plenty of fibre', 'Drink water', 'Do not strain']],
  ['Psoriasis', 'skin-hair', 'Scaly, thick skin patches that come and go.', ['Silvery scales', 'Itching', 'Red patches'], ['Moisturise', 'Manage stress', 'Avoid very spicy and sour food']],
  ['Sciatica', 'joints-mobility', 'Pain travelling from the lower back down the leg.', ['Shooting leg pain', 'Numbness', 'Pain on sitting'], ['Gentle stretches', 'Warm compress', 'Avoid heavy lifting']],
  ['Sinusitis', 'immunity', 'Blocked, painful sinuses with heavy head.', ['Facial pressure', 'Blocked nose', 'Headache'], ['Steam inhalation', 'Nasya with warm oil', 'Avoid cold drinks']],
  ['Stress', 'stress-sleep', 'Mental strain that disturbs body and sleep.', ['Irritability', 'Tension', 'Poor focus'], ['Daily pranayama and meditation', 'Take regular breaks', 'Ashwagandha-style adaptogens (with advice)']],
  ['Thyroid', 'womens-wellness', 'An under- or over-active thyroid affecting metabolism.', ['Weight changes', 'Fatigue', 'Hair loss'], ['Regular check-ups', 'Iodine-adequate diet', 'Reduce stress']],
  ['Ulcer', 'digestion', 'Sores in the stomach lining from excess acid.', ['Burning pain', 'Pain on empty stomach', 'Nausea'], ['Small regular meals', 'Avoid spicy food and alcohol', 'Do not skip meals']],
  ['Weakness', 'immunity', 'General lack of strength and stamina.', ['Low stamina', 'Dizziness', 'Poor appetite'], ['Eat nourishing food', 'Take rest', 'Check haemoglobin and vitamin levels']],
];

const concerns = new Map((await Concern.find().lean()).map((c: any) => [c.slug, c._id]));
let n = 0;
for (const [name, concern, summary, symptoms, tips] of D) {
  const slug = slugify(name);
  await Disease.updateOne(
    { slug },
    { $setOnInsert: { name, slug, concern: concerns.get(concern), image: g(IMG[concern]), summary, description: `${summary} In Ayurveda, care starts with the root cause: the dosha involved, your digestion and your daily routine. The tips below are general guidance. A consultation with our vaidya helps you get a plan that suits your body.`, symptoms, tips, visible: true } },
    { upsert: true },
  );
  n++;
}

const docs = [
  { name: 'Vaid Ramesh Sharma', title: 'BAMS, MD (Ayurveda)', experience: '25+ years', specialities: ['Digestive disorders', 'Diabetes', 'Joint care'], languages: ['Hindi', 'English'], bio: 'Third-generation vaidya who combines classical pulse diagnosis with practical diet and lifestyle guidance.', image: g('team-1'), order: 1 },
  { name: 'Dr. Anjali Verma', title: 'BAMS, PG Diploma in Panchakarma', experience: '14 years', specialities: ['Women’s health', 'PCOD / PCOS', 'Skin & hair'], languages: ['Hindi', 'English', 'Punjabi'], bio: 'Focuses on hormonal balance and skin and hair care using gentle, long-term Ayurvedic plans.', image: g('team-2'), order: 2 },
  { name: 'Dr. Mohit Gupta', title: 'BAMS, MD (Kayachikitsa)', experience: '10 years', specialities: ['Stress & sleep', 'Immunity', 'Lifestyle disorders'], languages: ['Hindi', 'English'], bio: 'Helps patients with stress, sleep and immunity through diet, herbs and daily routine.', image: g('team-3'), order: 3 },
];
for (const d of docs) await Doctor.updateOne({ name: d.name }, { $setOnInsert: { ...d, visible: true } }, { upsert: true });
console.log(`seeded ${n} diseases and ${docs.length} doctors`);
await mongoose.disconnect();
