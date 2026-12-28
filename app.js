
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  getIdTokenResult
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { Capacitor } from "@capacitor/core";

import {
  AdMob,
  AdmobConsentStatus,
  BannerAdSize,
  BannerAdPosition
} from "@capacitor-community/admob";
/* Firebase Configuration */
const firebaseConfig = {
  apiKey: "AIzaSyDiko4F-6G7RVDprtw4PqZJPiZewnTjNEk",
  authDomain: "iron-club-4b084.firebaseapp.com",
  projectId: "iron-club-4b084",
  storageBucket: "iron-club-4b084.firebasestorage.app",
  messagingSenderId: "454806991420",
  appId: "1:454806991420:web:4c7959580a7e32402b0939"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUser = null;
let guestMode = false;
let authMode = "login";
let workouts = [];
let lang = localStorage.getItem("ic_lang") || "ar";
let timerSeconds = 90;
let remaining = 90;
let timerInterval = null;
let timerRunning = false;

const GUEST_STORAGE_KEY = "ic_guest_workouts_v1";
/* AdMob Test IDs */
const ADMOB_TEST_BANNER_ID =
  "ca-app-pub-3940256099942544/6300978111";

const ADMOB_TEST_INTERSTITIAL_ID =
  "ca-app-pub-3940256099942544/1033173712";
/* Exercise Library */
const exercises = [
  {
    id: "bench",
    cat: "chest",
    name: { ar: "ضغط الصدر بالبار", en: "Barbell Bench Press" },
    img: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "استلقِ على المقعد وثبّت قدميك على الأرض.",
        "أمسك البار بقبضة أوسع قليلاً من الكتفين مع شد لوحي الكتف.",
        "أنزل البار بتحكم نحو منتصف الصدر ثم ادفعه لأعلى بثبات."
      ],
      en: [
        "Lie on the bench with feet planted firmly.",
        "Grip slightly wider than shoulder width with shoulder blades retracted.",
        "Lower with control to mid-chest, then press up steadily."
      ]
    }
  },
  {
    id: "pushup",
    cat: "chest",
    name: { ar: "تمرين الضغط", en: "Push-up" },
    img: "https://images.unsplash.com/photo-1598971639058-fab3c3109a00?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "ضع اليدين أسفل الكتفين مع شد البطن والجذع.",
        "حافظ على الجسم في خط مستقيم من الرأس للكعبين.",
        "انزل بتحكم ثم ادفع الأرض للعودة."
      ],
      en: [
        "Place hands under shoulders with core braced.",
        "Keep your body in a straight line from head to heels.",
        "Lower under control and push the floor away."
      ]
    }
  },
  {
    id: "incline_db",
    cat: "chest",
    name: { ar: "ضغط الصدر العلوي بالدمبل", en: "Incline Dumbbell Press" },
    img: "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "اضبط المقعد على زاوية مائلة 30 إلى 45 درجة.",
        "ابدأ بالدمبل فوق مستوى الصدر العلوي.",
        "ادفع لأعلى دون تلامس الدمبل بقوة ثم انزل ببطء."
      ],
      en: [
        "Set bench to a 30–45 degree incline.",
        "Start dumbbells above upper chest level.",
        "Press up without clanking weights and lower slowly."
      ]
    }
  },
  {
    id: "row",
    cat: "back",
    name: { ar: "سحب الدمبل", en: "Dumbbell Row" },
    img: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "اسند يدك وركبتك على مقعد ثابت مع استقامة الظهر.",
        "اسحب الدمبل نحو الخصر والمرفق للخلف.",
        "أنزل الوزن ببطء مع تمديد بسيط للكتف."
      ],
      en: [
        "Support one hand and knee on a bench with a neutral spine.",
        "Pull the dumbbell toward your hip driving elbow back.",
        "Lower slowly with a controlled stretch."
      ]
    }
  },
  {
    id: "pulldown",
    cat: "back",
    name: { ar: "السحب العلوي", en: "Lat Pulldown" },
    img: "https://images.unsplash.com/photo-1599058945522-28d584b6f0ff?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "اجلس وثبّت الفخذين أسفل الوسادة.",
        "اسحب البار نحو أعلى الصدر مع خفض الكتفين.",
        "أعد البار ببطء دون تأرجح الجذع."
      ],
      en: [
        "Sit and secure thighs under the pad.",
        "Pull the bar toward upper chest while depressing shoulder blades.",
        "Return slowly without torso swing."
      ]
    }
  },
  {
    id: "barbell_row",
    cat: "back",
    name: { ar: "التجديف بالبار منحنياً", en: "Bent-Over Barbell Row" },
    img: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "انحنِ للأمام من مفصل الورك مع الحفاظ على استقامة الظهر.",
        "اسحب البار نحو أسفل القفص الصدري.",
        "أنزل البار بتحكم مع الحفاظ على ثبات الجذع."
      ],
      en: [
        "Hinge at the hips while keeping your spine neutral.",
        "Row the bar toward the lower ribcage.",
        "Lower with control while keeping torso steady."
      ]
    }
  },
  {
    id: "squat",
    cat: "legs",
    name: { ar: "القرفصاء", en: "Bodyweight Squat" },
    img: "https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "قف والقدمان بعرض الكتفين وأصابع القدم للخارج قليلاً.",
        "ادفع الوركين للخلف واثنِ الركبتين في اتجاه المشط.",
        "ادفع الأرض للعودة إلى الوقوف."
      ],
      en: [
        "Stand shoulder-width apart with toes slightly out.",
        "Push hips back and bend knees tracking over toes.",
        "Drive through the floor to stand tall."
      ]
    }
  },
  {
    id: "lunge",
    cat: "legs",
    name: { ar: "الاندفاع", en: "Lunge" },
    img: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "قف باستقامة وخذ خطوة مريحة للأمام.",
        "اثنِ الركبتين حتى زاوية مريحة مع ثبات الجذع.",
        "ادفع بالقدم الأمامية للعودة وبدّل الساق."
      ],
      en: [
        "Stand tall and step forward into a comfortable stance.",
        "Bend both knees within a pain-free range with torso upright.",
        "Push back through the front foot and switch legs."
      ]
    }
  },
  {
    id: "rdl",
    cat: "legs",
    name: { ar: "الرفعة الرومانية للخلفية", en: "Romanian Deadlift" },
    img: "https://images.unsplash.com/photo-1534368270820-9de3d8053204?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "أمسك البار أو الدمبل أمام الفخذين مع ثنية خفيفة جداً في الركبة.",
        "ادفع الوركين للخلف ببطء حتى تشعر بشد في الخلفية.",
        "شدّ المؤخرة والوركين للعودة للوضع المستقيم."
      ],
      en: [
        "Hold bar or dumbbells in front of thighs with a soft knee bend.",
        "Push hips back slowly until a hamstring stretch is felt.",
        "Engage glutes and hips to return upright."
      ]
    }
  },
  {
    id: "shoulder",
    cat: "shoulders",
    name: { ar: "ضغط الكتف بالدمبل", en: "Dumbbell Shoulder Press" },
    img: "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "اجلس أو قف مع شد البطن وثبات الجذع.",
        "ابدأ بالدمبل قرب مستوى الكتف.",
        "ادفع لأعلى بتحكم ثم انزل ببطء."
      ],
      en: [
        "Sit or stand with core braced and torso stable.",
        "Start with dumbbells near shoulder height.",
        "Press overhead with control and lower slowly."
      ]
    }
  },
  {
    id: "lateral",
    cat: "shoulders",
    name: { ar: "الرفرفة الجانبية", en: "Lateral Raise" },
    img: "https://images.unsplash.com/photo-1532029837206-abbe2b7620e3?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "امسك دمبلين خفيفين بجانب الجسم مع ثنية بسيطة للمرفق.",
        "ارفع الذراعين جانبياً حتى مستوى الكتف تقريباً.",
        "أنزل ببطء وتجنب التأرجح."
      ],
      en: [
        "Hold light dumbbells by your sides with a slight elbow bend.",
        "Raise arms out to roughly shoulder height.",
        "Lower slowly without swinging."
      ]
    }
  },
  {
    id: "bicep_curl",
    cat: "arms",
    name: { ar: "مرجحة البايسبس بالدمبل", en: "Dumbbell Bicep Curl" },
    img: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "ثبّت مرفقيك بجانب جسمك دون تحريكهما للأمام.",
        "ارفع الدمبل لأعلى مع عصر عضلة البايسبس.",
        "أنزل ببطء كامل للوصول لمدى حركة كامل."
      ],
      en: [
        "Keep elbows pinned near your sides without swinging forward.",
        "Curl weights up and squeeze the biceps at the top.",
        "Lower slowly through the full range of motion."
      ]
    }
  },
  {
    id: "tricep_ext",
    cat: "arms",
    name: { ar: "تمديد الترايسبس للخلف", en: "Overhead Tricep Extension" },
    img: "https://images.unsplash.com/photo-1530822847156-5df684618728?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "ارفع الدمبل فوق الرأس وثبّت العضد قريباً من الرأس.",
        "اثنِ المرفقين لإنزال الوزن خلف الرأس بتحكم.",
        "افرد الذراعين بالاعتماد على الترايسبس دون قفل عنيف."
      ],
      en: [
        "Hold dumbbell overhead keeping upper arms steady.",
        "Bend elbows to lower weight behind head with control.",
        "Extend arms using triceps without snapping elbows."
      ]
    }
  },
  {
    id: "plank",
    cat: "core",
    name: { ar: "البلانك (الثبات)", en: "Forearm Plank" },
    img: "https://images.unsplash.com/photo-1566241142559-40e1dab266c6?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "ارتكز على الساعدين وأطراف القدمين.",
        "شدّ البطن والمؤخرة وحافظ على استقامة الظهر.",
        "تنفّس بهدوء واستمر للمدة المطلوبة."
      ],
      en: [
        "Support yourself on forearms and toes.",
        "Brace abs and glutes keeping a straight line.",
        "Breathe steadily and hold for the target time."
      ]
    }
  },
  {
    id: "crunch",
    cat: "core",
    name: { ar: "طاحونة البطن (كرانش)", en: "Core Crunch" },
    img: "https://images.unsplash.com/photo-1548690312-e3b507d8c110?auto=format&fit=crop&w=900&q=80",
    steps: {
      ar: [
        "استلقِ على الظهر واثنِ الركبتين مع تثبيت القدمين.",
        "ارفع الكتفين واللوحين قليلاً عن الأرض بانقباض البطن.",
        "انزل ببطء دون شد الرقبة للأمام."
      ],
      en: [
        "Lie on your back with knees bent and feet planted.",
        "Curl shoulders slightly off the floor by contracting abs.",
        "Lower slowly without pulling on your neck."
      ]
    }
  }
];

/* Translations */
const translations = {
  ar: {
    welcome: "أهلاً بك في",
    splashLine: "خطّط لتمرينك. سجّل تقدمك. استمر بثبات.",
    getStarted: "ابدأ الآن",
    skip: "تخطي",
    accountTitle: "حسابك الرياضي",
    accountSub: "سجّل الدخول لمزامنة تمارينك.",
    login: "تسجيل الدخول",
    register: "إنشاء حساب",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    forgot: "نسيت كلمة المرور؟",
    guest: "تصفح بدون حساب",
    fitnessCompanion: "رفيقك الرياضي",
    logout: "خروج",
    today: "ابدأ يومك بقوة",
    homeEyebrow: "مساحتك الرياضية تبدأ من هنا",
    homeGreeting: "جاهز تحقق إنجاز جديد؟",
    homeSub: "خطوة صغيرة اليوم تصنع فرقاً مع الاستمرار.",
    homeToday: "تحدي نفسك اليوم",
    homeHeroTitle: "قوتك تُبنى<br>جلسة بعد جلسة.",
    homeHeroSub: "سجّل تمرينك، تابع تقدمك، وخلّي كل إنجاز يقربك من هدفك.",
    homeStartWorkout: "ابدأ تمرينك",
    homeYourActivity: "نشاطك الرياضي",
    homeLiveStats: "يتحدث مع تسجيلاتك",
    homeWeeklyGoal: "الاستمرارية تصنع الفرق",
    homeWeeklyTitle: "نشاط هذا الأسبوع",
    homeWeeklyNote: "سجّل جلساتك الرياضية لمتابعة نشاطك الأسبوعي.",
    homeShortcuts: "اختصارات",
    homeExplore: "استكشف IRON CLUB",
    homeFeatureWorkout: "وثّق مجموعاتك وتكراراتك",
    homeFeatureLibrary: "تعلّم الحركات الصحيحة",
    homeFeatureTimer: "نظّم وقت الراحة",
    homeFeatureEnergy: "افهم نشاطك بصورة تقريبية",
    homeViewAll: "عرض السجل",
    trainSmart: "تمرّن بذكاء.<br>تابع تقدمك.",
    heroSub: "كل تمرين تسجّله هو خطوة للأمام.",
    logWorkout: "سجّل تمرينك",
    overview: "نظرة عامة",
    yourProgress: "تقدمك",
    workouts: "التمارين",
    loggedSessions: "جلسات مسجلة",
    thisWeek: "هذا الأسبوع",
    sessions: "جلسات",
    totalMinutes: "الدقائق",
    trainingTime: "وقت التمرين",
    recent: "الأحدث",
    recentWorkouts: "آخر التمارين",
    noWorkouts: "لم تسجل تمارين بعد. ابدأ بأول تمرين!",
    trainingLog: "سجل التدريب",
    addWorkout: "إضافة تمرين",
    workoutSub: "سجّل تفاصيل جلستك للرجوع إليها لاحقاً.",
    exerciseName: "اسم التمرين",
    sets: "المجموعات",
    reps: "التكرارات",
    weight: "الوزن (كجم)",
    duration: "المدة (دقيقة)",
    notes: "ملاحظات",
    saveWorkout: "حفظ التمرين",
    workoutBasics: "تفاصيل التمرين",
    workoutBasicsSub: "اختر الحركة وحدد وقت الجلسة.",
    setsDetails: "تفاصيل المجموعات",
    setsDetailsSub: "سجّل التكرارات والوزن لكل مجموعة.",
    setNumber: "المجموعة",
    addSet: "إضافة مجموعة",
    removeSet: "حذف",
    exercisePlaceholder: "مثال: ضغط الصدر بالبار",
    optional: "اختياري",
    learn: "تعلّم الحركة",
    exerciseLibrary: "مكتبة التمارين",
    librarySub: "اختَر تمريناً واقرأ خطوات الأداء الأساسية.",
    all: "الكل",
    chest: "الصدر",
    back: "الظهر",
    legs: "الأرجل",
    shoulders: "الأكتاف",
    arms: "الذراعين",
    core: "البطن والكور",
    recovery: "استشفاء بين المجموعات",
    restTimer: "مؤقت الراحة",
    restDuration: "مدة الراحة (ثانية)",
    start: "ابدأ",
    pause: "إيقاف مؤقت",
    reset: "إعادة",
    ready: "جاهز عندما تكون مستعداً.",
    timeUp: "انتهى وقت الراحة!",
    activityEstimate: "تقدير النشاط",
    energyCalc: "حاسبة طاقة التمرين",
    calcSub: "تقدير تقريبي للطاقة المستخدمة أثناء نشاط محدد، وليس قياساً طبياً.",
    activity: "النشاط",
    walking: "مشي متوسط",
    weights: "تمارين مقاومة",
    cycling: "دراجة متوسطة",
    running: "جري",
    minutes: "المدة بالدقائق",
    bodyWeight: "الوزن بالكيلوجرام (اختياري للتقدير)",
    calculate: "احسب التقدير",
    calorieNote: "الأرقام تقريبية وتختلف حسب الشخص وشدة النشاط. لا تستخدمها لتقييد الطعام أو الحكم على جسمك.",
    yourJourney: "رحلتك",
    history: "سجل التمارين",
    preferences: "التفضيلات",
    settings: "الإعدادات",
    language: "اللغة",
    appearance: "المظهر",
    toggleTheme: "تغيير المظهر",
    accountStatus: "حالة الحساب",
    guestMode: "تصفح كضيف",
    reportIssue: "الإبلاغ عن مشكلة",
    reportPlaceholder: "اكتب المشكلة التي واجهتك...",
    sendReport: "إرسال البلاغ",
    adminArea: "لوحة الإدارة",
    adminNotice: "إدارة البلاغات ومتابعة أداء التطبيق الخاصة بالمدير.",
    secureSetupNeeded: "لوحة التحكم نشطة",
    home: "الرئيسية",
    workout: "تمرين",
    library: "المكتبة",
    timer: "المؤقت",
    saved: "تم حفظ التمرين.",
    deleted: "تم حذف التمرين.",
    deleteBtn: "حذف",
    saveFailed: "تعذر الحفظ. تحقق من الاتصال أو تسجيل الدخول.",
    authError: "تعذر إتمام العملية. راجع البريد وكلمة المرور.",
    verifySent: "تم إنشاء الحساب وإرسال رسالة تحقق إلى بريدك.",
    resetSent: "تم إرسال رابط إعادة تعيين كلمة المرور.",
    reportSent: "تم إرسال البلاغ.",
    reportFailed: "تعذر إرسال البلاغ.",
    calcResult: "التقدير التقريبي",
    minutesLabel: "دقيقة",
    kg: "كجم",
    setsLabel: "مجموعات",
    repsLabel: "تكرارات",
    volumeLabel: "الحمل",
    noSteps: "حافظ على الحركة ببطء وتحكم، وتوقف إذا شعرت بألم.",
    adminTitle: "إدارة البلاغات (المدير)",
    noReports: "لا يوجد بلاغات حتى الآن.",
    markDone: "تمت المعالجة",
    newStatus: "جديد",
    resolvedStatus: "تمت المعالجة",
    sender: "المرسل",
    reportContent: "محتوى البلاغ",
    reportsLoadFailed: "تعذر تحميل البلاغات.",
    resolveFailed: "تعذر تحديث حالة البلاغ."
  },

  en: {
    welcome: "WELCOME TO",
    splashLine: "Plan your workout. Track your progress. Stay consistent.",
    getStarted: "Get started",
    skip: "Skip",
    accountTitle: "Your fitness account",
    accountSub: "Sign in to sync your workouts.",
    login: "Sign in",
    register: "Create account",
    email: "Email address",
    password: "Password",
    forgot: "Forgot password?",
    guest: "Continue as guest",
    fitnessCompanion: "YOUR FITNESS COMPANION",
    logout: "Log out",
    today: "MAKE TODAY COUNT",
    homeEyebrow: "YOUR FITNESS SPACE STARTS HERE",
    homeGreeting: "Ready for a new achievement?",
    homeSub: "Small steps today make a difference over time.",
    homeToday: "CHALLENGE YOURSELF TODAY",
    homeHeroTitle: "Strength is built<br>one session at a time.",
    homeHeroSub: "Log your workout, track your progress, and let every achievement move you forward.",
    homeStartWorkout: "Start workout",
    homeYourActivity: "Your activity",
    homeLiveStats: "Updates with your logs",
    homeWeeklyGoal: "CONSISTENCY MAKES THE DIFFERENCE",
    homeWeeklyTitle: "This week’s activity",
    homeWeeklyNote: "Log your sessions to follow your weekly activity.",
    homeShortcuts: "QUICK ACCESS",
    homeExplore: "Explore IRON CLUB",
    homeFeatureWorkout: "Record sets and reps",
    homeFeatureLibrary: "Learn exercise movements",
    homeFeatureTimer: "Manage your rest time",
    homeFeatureEnergy: "Get a rough activity estimate",
    homeViewAll: "View history",
    trainSmart: "Train smart.<br>Track progress.",
    heroSub: "Every logged workout is a step forward.",
    logWorkout: "Log a workout",
    overview: "OVERVIEW",
    yourProgress: "Your progress",
    workouts: "Workouts",
    loggedSessions: "Logged sessions",
    thisWeek: "This week",
    sessions: "Sessions",
    totalMinutes: "Minutes",
    trainingTime: "Training time",
    recent: "RECENT",
    recentWorkouts: "Recent workouts",
    noWorkouts: "No workouts yet. Log your first session!",
    trainingLog: "TRAINING LOG",
    addWorkout: "Add workout",
    workoutSub: "Record your session details to review later.",
    exerciseName: "Exercise name",
    sets: "Sets",
    reps: "Reps",
    weight: "Weight (kg)",
    duration: "Duration (minutes)",
    notes: "Notes",
    saveWorkout: "Save workout",
    workoutBasics: "Workout details",
    workoutBasicsSub: "Choose an exercise and set the session duration.",
    setsDetails: "Set details",
    setsDetailsSub: "Record reps and weight for every set.",
    setNumber: "Set",
    addSet: "Add set",
    removeSet: "Remove",
    exercisePlaceholder: "Example: Barbell Bench Press",
    optional: "Optional",
    learn: "LEARN THE MOVEMENT",
    exerciseLibrary: "Exercise library",
    librarySub: "Choose an exercise and read the basic steps.",
    all: "All",
    chest: "Chest",
    back: "Back",
    legs: "Legs",
    shoulders: "Shoulders",
    arms: "Arms",
    core: "Core",
    recovery: "RECOVER BETWEEN SETS",
    restTimer: "Rest timer",
    restDuration: "Rest duration (seconds)",
    start: "Start",
    pause: "Pause",
    reset: "Reset",
    ready: "Ready when you are.",
    timeUp: "Rest time is over!",
    activityEstimate: "ACTIVITY ESTIMATE",
    energyCalc: "Workout energy estimate",
    calcSub: "A rough estimate of energy used during an activity, not a medical measurement.",
    activity: "Activity",
    walking: "Moderate walking",
    weights: "Resistance training",
    cycling: "Moderate cycling",
    running: "Running",
    minutes: "Duration (minutes)",
    bodyWeight: "Weight in kg (optional for estimate)",
    calculate: "Calculate estimate",
    calorieNote: "Values are approximate and vary by person and intensity. Do not use them to restrict food or judge your body.",
    yourJourney: "YOUR JOURNEY",
    history: "Workout history",
    preferences: "PREFERENCES",
    settings: "Settings",
    language: "Language",
    appearance: "Appearance",
    toggleTheme: "Toggle theme",
    accountStatus: "Account status",
    guestMode: "Guest mode",
    reportIssue: "Report an issue",
    reportPlaceholder: "Describe the issue you faced...",
    sendReport: "Send report",
    adminArea: "Admin Area",
    adminNotice: "Admin control dashboard for resolving reports and monitoring.",
    secureSetupNeeded: "Dashboard Active",
    home: "Home",
    workout: "Workout",
    library: "Library",
    timer: "Timer",
    saved: "Workout saved.",
    deleted: "Workout deleted.",
    deleteBtn: "Delete",
    saveFailed: "Could not save. Check your connection.",
    authError: "Could not complete the request. Check your email and password.",
    verifySent: "Account created. A verification email has been sent.",
    resetSent: "Password reset link sent.",
    reportSent: "Report submitted.",
    reportFailed: "Could not submit report.",
    calcResult: "Approximate estimate",
    minutesLabel: "min",
    kg: "kg",
    setsLabel: "sets",
    repsLabel: "reps",
    volumeLabel: "Volume",
    noSteps: "Use slow, controlled movement and stop if you feel pain.",
    adminTitle: "User Reports (Admin)",
    noReports: "No reports submitted yet.",
    markDone: "Mark Resolved",
    newStatus: "New",
    resolvedStatus: "Resolved",
    sender: "Sender",
    reportContent: "Report content",
    reportsLoadFailed: "Could not load reports.",
    resolveFailed: "Could not update report status."
  }
};

/* Helpers */
const t = key => translations[lang][key] || key;
const $ = id => document.getElementById(id);

function setMessage(id, text, good = false) {
  const el = $(id);
  if (el) {
    el.textContent = text;
    el.style.color = good ? "#46c78b" : "var(--red2)";
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

/* Language */
function applyLanguage() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.body.dir = lang === "ar" ? "rtl" : "ltr";

  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (translations[lang][key]) {
      el.innerHTML = translations[lang][key];
    }
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });

  $("langBtn").textContent = lang === "ar" ? "EN" : "عربي";
  $("settingsLang").textContent = lang === "ar" ? "English" : "العربية";
  $("authSubmit").textContent = t(authMode);

  renderLibrary();
  renderWorkouts();
  updateTimerDisplay();
}

function toggleLang() {
  lang = lang === "ar" ? "en" : "ar";
  localStorage.setItem("ic_lang", lang);
  applyLanguage();
}

/* Authentication UI */
function switchAuthMode(mode) {
  authMode = mode;
  $("loginTab").classList.toggle("active", mode === "login");
  $("registerTab").classList.toggle("active", mode === "register");
  $("authSubmit").textContent = t(mode);
}

function showApp() {
  $("splash").classList.add("hidden");
  $("authView").classList.add("hidden");
  $("appView").classList.remove("hidden");

  void startNativeAds();
}

function showAuth() {
  $("splash").classList.add("hidden");
  $("appView").classList.add("hidden");
  $("authView").classList.remove("hidden");
}

/* Navigation */
function goPage(pageId) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.toggle("active", p.id === pageId);
  });

  document.querySelectorAll(".nav-item").forEach(n => {
    n.classList.toggle("active", n.dataset.page === pageId);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-item").forEach(b => {
  b.addEventListener("click", () => goPage(b.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(b => {
  b.addEventListener("click", () => goPage(b.dataset.go));
});

$("enterBtn").addEventListener("click", showAuth);
$("skipBtn").addEventListener("click", showAuth);

/* Guest Mode */
$("guestBtn").addEventListener("click", () => {
  guestMode = true;
  currentUser = null;
  workouts = JSON.parse(localStorage.getItem(GUEST_STORAGE_KEY) || "[]");

  showApp();
  $("accountStatus").textContent = t("guestMode");
  $("adminSection").classList.add("hidden");
  renderWorkouts();
});

/* Login and Register */
$("loginTab").addEventListener("click", () => switchAuthMode("login"));
$("registerTab").addEventListener("click", () => switchAuthMode("register"));

$("authForm").addEventListener("submit", async e => {
  e.preventDefault();

  const email = $("email").value.trim();
  const password = $("password").value;

  setMessage("authMessage", "");

  try {
    if (authMode === "register") {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await sendEmailVerification(cred.user);
      setMessage("authMessage", t("verifySent"), true);
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
  } catch (err) {
    setMessage("authMessage", friendlyAuthError(err));
  }
});

function friendlyAuthError(err) {
  const code = err?.code || "";

  if (code.includes("email-already-in-use")) {
    return lang === "ar"
      ? "هذا البريد مسجل بالفعل. جرّب تسجيل الدخول."
      : "This email is already registered. Try signing in.";
  }

  if (code.includes("weak-password")) {
    return lang === "ar"
      ? "كلمة المرور ضعيفة؛ استخدم 6 أحرف على الأقل."
      : "Password is too weak; use at least 6 characters.";
  }

  if (
    code.includes("invalid-credential") ||
    code.includes("wrong-password") ||
    code.includes("user-not-found")
  ) {
    return lang === "ar"
      ? "البريد أو كلمة المرور غير صحيحة."
      : "Incorrect email or password.";
  }

  if (code.includes("network")) {
    return lang === "ar"
      ? "تحقق من اتصال الإنترنت."
      : "Check your internet connection.";
  }

  return t("authError");
}

/* Password Reset */
$("resetPassword").addEventListener("click", async () => {
  const email = $("email").value.trim();

  if (!email) {
    setMessage(
      "authMessage",
      lang === "ar"
        ? "اكتب بريدك الإلكتروني أولاً."
        : "Enter your email first."
    );
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    setMessage("authMessage", t("resetSent"), true);
  } catch (e) {
    setMessage("authMessage", friendlyAuthError(e));
  }
});

/* Logout */
$("logoutBtn").addEventListener("click", async () => {
  if (currentUser) {
    await signOut(auth);
  }

  guestMode = false;
  currentUser = null;
  workouts = [];
  $("adminSection").classList.add("hidden");
  showAuth();
});

/* Firebase Authentication State + Admin Claim */
onAuthStateChanged(auth, async user => {
  if (!user) {
    currentUser = null;
    $("adminSection").classList.add("hidden");
    return;
  }

  if (!user.emailVerified) {
    currentUser = null;

    setMessage(
      "authMessage",
      lang === "ar"
        ? "فعّل بريدك من رسالة التحقق ثم سجّل الدخول."
        : "Verify your email from the message, then sign in."
    );

    await signOut(auth);
    showAuth();
    return;
  }

  currentUser = user;
  guestMode = false;
  showApp();

  $("accountStatus").textContent = user.email || "Signed in";

  try {
    // Refresh the token and check the secure admin custom claim.
    const tokenResult = await getIdTokenResult(user, true);
    const isAdmin = tokenResult.claims.admin === true;

    if (isAdmin) {
      $("adminSection").classList.remove("hidden");
      await loadAdminReports();
    } else {
      $("adminSection").classList.add("hidden");
    }
  } catch (err) {
    console.error("Admin permission check:", err);
    $("adminSection").classList.add("hidden");
  }

  await loadWorkouts();
});

/* Admin Reports */
async function loadAdminReports() {
  const container = $("adminReportsList");
  if (!container) return;

  container.innerHTML = `<p class="muted">${t("reportsLoadFailed")}</p>`;

  try {
    const reportsQuery = query(
      collection(db, "reports"),
      orderBy("createdAt", "desc")
    );

    const snap = await getDocs(reportsQuery);

    if (snap.empty) {
      container.innerHTML = `<p class="muted">${t("noReports")}</p>`;
      return;
    }

    container.innerHTML = snap.docs.map(d => {
      const data = d.data();
      const isResolved = data.status === "resolved";

      const date = data.createdAt?.toDate
        ? data.createdAt.toDate().toLocaleString()
        : "";

      return `
        <div class="report-card">
          <p>
            <b>${t("sender")}:</b>
            ${escapeHtml(data.userEmail || "Unknown")}
          </p>

          <p>
            <b>${t("reportContent")}:</b>
            ${escapeHtml(data.message || "")}
          </p>

          <p>
            <b>${lang === "ar" ? "الحالة" : "Status"}:</b>
            <span>${isResolved ? t("resolvedStatus") : t("newStatus")}</span>
          </p>

          <small class="muted">${escapeHtml(date)}</small>

          ${
            !isResolved
              ? `
                <button
                  class="btn primary"
                  type="button"
                  data-resolve="${escapeHtml(d.id)}"
                >
                  ${t("markDone")}
                </button>
              `
              : ""
          }
        </div>
      `;
    }).join("");

    container.querySelectorAll("[data-resolve]").forEach(button => {
      button.addEventListener("click", async () => {
        const reportId = button.dataset.resolve;
        button.disabled = true;

        try {
          await updateDoc(doc(db, "reports", reportId), {
            status: "resolved"
          });

          await loadAdminReports();
        } catch (err) {
          console.error("Resolve report:", err);
          button.disabled = false;
          alert(t("resolveFailed"));
        }
      });
    });

  } catch (err) {
    console.error("Load reports:", err);
    container.innerHTML = `<p class="muted">${t("reportsLoadFailed")}</p>`;
  }
}

/* Load Workouts */
async function loadWorkouts() {
  if (!currentUser) {
    if (guestMode) {
      workouts = JSON.parse(localStorage.getItem(GUEST_STORAGE_KEY) || "[]");
    } else {
      workouts = [];
    }

    renderWorkouts();
    return;
  }

  try {
    const workoutsQuery = query(
      collection(db, "users", currentUser.uid, "workouts"),
      orderBy("createdAt", "desc")
    );

    const snap = await getDocs(workoutsQuery);

    workouts = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    renderWorkouts();
  } catch (e) {
    console.error("Load workouts:", e);
    setMessage("workoutMessage", t("saveFailed"));
  }
}

/* Workout set builder */
function addSetRow(reps = 10, weight = 0) {
  const rows = $("setRows");
  if (!rows || rows.children.length >= 20) return;
  const number = rows.children.length + 1;
  const row = document.createElement("div");
  row.className = "set-row";
  row.innerHTML = `
    <span class="set-index">${String(number).padStart(2, "0")}</span>
    <input class="set-reps" type="number" min="1" max="200" value="${reps}" required aria-label="${t("reps")}">
    <input class="set-weight" type="number" min="0" max="500" step="0.5" value="${weight}" aria-label="${t("weight")}">
    <button class="remove-set-btn" type="button" aria-label="${t("removeSet")}" title="${t("removeSet")}">×</button>
  `;
  row.querySelector(".remove-set-btn").addEventListener("click", () => {
    if (rows.children.length <= 1) return;
    row.remove();
    refreshSetRows();
  });
  rows.appendChild(row);
  refreshSetRows();
}

function refreshSetRows() {
  const rows = [...$("setRows").children];
  rows.forEach((row, index) => {
    row.querySelector(".set-index").textContent = String(index + 1).padStart(2, "0");
  });
  $("sets").value = rows.length;
}

function getSetDetails() {
  return [...$("setRows").querySelectorAll(".set-row")].map(row => ({
    reps: Number(row.querySelector(".set-reps").value),
    weight: Number(row.querySelector(".set-weight").value || 0)
  }));
}

function resetSetRows() {
  $("setRows").innerHTML = "";
  addSetRow(10, 0);
  addSetRow(10, 0);
  addSetRow(10, 0);
}

$("addSetBtn").addEventListener("click", () => addSetRow());
resetSetRows();

/* Add Workout */
$("workoutForm").addEventListener("submit", async e => {
  e.preventDefault();

  const setDetails = getSetDetails();
  if (!setDetails.length || setDetails.some(x => !Number.isFinite(x.reps) || x.reps < 1)) {
    setMessage("workoutMessage", t("saveFailed"));
    return;
  }
  const average = key => setDetails.reduce((sum, x) => sum + x[key], 0) / setDetails.length;
  $("sets").value = setDetails.length;
  $("reps").value = Math.round(average("reps"));
  $("weight").value = average("weight");
  const item = {
    name: $("exerciseName").value.trim(),
    sets: setDetails.length,
    reps: Math.round(average("reps")),
    weight: average("weight"),
    setsDetails: setDetails,
    duration: Number($("duration").value),
    notes: $("notes").value.trim(),
    createdAtIso: new Date().toISOString()
  };

  if (guestMode && !currentUser) {
    const localItem = {
      id: "local_" + Date.now(),
      ...item
    };

    workouts = [localItem, ...workouts];

    localStorage.setItem(
      GUEST_STORAGE_KEY,
      JSON.stringify(workouts)
    );

    $("workoutForm").reset();
    $("duration").value = 45;
    resetSetRows();

    setMessage("workoutMessage", t("saved"), true);
    renderWorkouts();
    goPage("historyPage");
    return;
  }

  if (!currentUser) {
    setMessage("workoutMessage", t("saveFailed"));
    return;
  }

  try {
    await addDoc(
      collection(db, "users", currentUser.uid, "workouts"),
      {
        ...item,
        createdAt: serverTimestamp()
      }
    );

    $("workoutForm").reset();
    $("duration").value = 45;
    resetSetRows();

    setMessage("workoutMessage", t("saved"), true);

    await loadWorkouts();
    goPage("historyPage");
  } catch (err) {
    console.error(err);
    setMessage("workoutMessage", t("saveFailed"));
  }
});

/* Delete Workout */
async function deleteWorkout(id) {
  if (guestMode && !currentUser) {
    workouts = workouts.filter(w => w.id !== id);

    localStorage.setItem(
      GUEST_STORAGE_KEY,
      JSON.stringify(workouts)
    );

    renderWorkouts();
    return;
  }

  if (!currentUser) return;

  try {
    await deleteDoc(
      doc(db, "users", currentUser.uid, "workouts", id)
    );

    await loadWorkouts();
  } catch (err) {
    console.error("Delete workout:", err);
  }
}

/* Workout Dates */
function getWorkoutDate(w) {
  if (w.createdAt?.toDate) {
    return w.createdAt.toDate();
  }

  if (w.createdAtIso) {
    return new Date(w.createdAtIso);
  }

  return null;
}

/* Render Workouts */
function renderWorkouts() {
  const recent = $("recentList");
  const history = $("historyList");

  if (!recent || !history) return;

  if (!workouts.length) {
    recent.textContent = t("noWorkouts");
    recent.className = "stack empty-state";

    history.textContent = t("noWorkouts");
    history.className = "stack empty-state";
  } else {
    const buildItem = (w, allowDelete) => {
      const sets = Number(w.sets) || 0;
      const reps = Number(w.reps) || 0;
      const weight = Number(w.weight) || 0;
      const duration = Number(w.duration) || 0;
      const vol = sets * reps * weight;

      return `
        <article class="workout-item">
          <div>
            <b>${escapeHtml(w.name || "Workout")}</b>

            <small>
              ${sets} ${t("setsLabel")} ·
              ${reps} ${t("repsLabel")} ·
              ${duration} ${t("minutesLabel")}
              ${
                vol > 0
                  ? ` · ${t("volumeLabel")}: ${vol} ${t("kg")}`
                  : ""
              }
            </small>

            ${Array.isArray(w.setsDetails) && w.setsDetails.length ? `<small>${w.setsDetails.map((x, i) => `${i + 1}: ${Number(x.reps) || 0} × ${Number(x.weight) || 0} ${t("kg")}`).join("  ·  ")}</small>` : ""}
            ${w.notes ? `<small>${escapeHtml(w.notes)}</small>` : ""}
          </div>

          <div class="workout-meta">
            <strong>${weight} ${t("kg")}</strong>

            ${
              allowDelete
                ? `
                  <button
                    class="del-btn"
                    type="button"
                    data-del="${escapeHtml(w.id)}"
                  >
                    ${t("deleteBtn")}
                  </button>
                `
                : ""
            }
          </div>
        </article>
      `;
    };

    recent.innerHTML = workouts
      .slice(0, 3)
      .map(w => buildItem(w, false))
      .join("");

    history.innerHTML = workouts
      .map(w => buildItem(w, true))
      .join("");

    recent.className = "stack";
    history.className = "stack";

    history.querySelectorAll("[data-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        deleteWorkout(btn.dataset.del);
      });
    });
  }

  $("workoutCount").textContent = workouts.length;

  const now = new Date();
  const start = new Date(now);

  start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  start.setHours(0, 0, 0, 0);

  const week = workouts.filter(w => {
    const d = getWorkoutDate(w);
    return d && d >= start;
  });

  $("weekCount").textContent = week.length;
  const progressCount = $("weekProgressCount");
  const progressBar = $("weekProgressBar");
  if (progressCount) progressCount.textContent = week.length;
  if (progressBar) progressBar.style.width = `${Math.min(100, (week.length / 4) * 100)}%`;

  $("totalMinutes").textContent = workouts.reduce(
    (sum, w) => sum + (Number(w.duration) || 0),
    0
  );
}

/* Exercise Library */
let activeFilter = "all";

function renderLibrary() {
  const grid = $("exerciseGrid");
  if (!grid) return;

  grid.innerHTML = exercises
    .filter(x => activeFilter === "all" || x.cat === activeFilter)
    .map(x => `
      <article class="exercise-card" data-id="${x.id}">
        <img
          loading="lazy"
          src="${x.img}"
          alt="${escapeHtml(x.name[lang])}"
          onerror="this.src='https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=600&q=80'"
        >

        <div>
          <b>${escapeHtml(x.name[lang])}</b>
          <small>${t(x.cat)}</small>
        </div>
      </article>
    `)
    .join("");

  grid.querySelectorAll(".exercise-card").forEach(card => {
    card.addEventListener("click", () => {
      openExercise(card.dataset.id);
    });
  });
}

/* Library Filters */
$("libraryFilters").addEventListener("click", e => {
  const button = e.target.closest("[data-filter]");
  if (!button) return;

  activeFilter = button.dataset.filter;

  document.querySelectorAll(".filter").forEach(x => {
    x.classList.toggle("active", x === button);
  });

  renderLibrary();
});

/* Exercise Details */
function openExercise(id) {
  const ex = exercises.find(x => x.id === id);
  if (!ex) return;

  $("exerciseDetail").innerHTML = `
    <h2>${escapeHtml(ex.name[lang])}</h2>

    <img
      src="${ex.img}"
      alt="${escapeHtml(ex.name[lang])}"
      onerror="this.src='https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=600&q=80'"
    >

    <h3>${lang === "ar" ? "خطوات الأداء" : "How to perform"}</h3>

    <ol>
      ${ex.steps[lang].map(s => `<li>${escapeHtml(s)}</li>`).join("")}
    </ol>

    <p class="fine-print">${t("noSteps")}</p>

    <button class="btn primary" id="useExercise" type="button">
      ${t("logWorkout")}
    </button>
  `;

  $("exerciseDialog").showModal();

  $("useExercise").addEventListener("click", () => {
    $("exerciseName").value = ex.name[lang];
    $("exerciseDialog").close();
    goPage("workoutPage");
  });
}

$("closeDialog").addEventListener("click", () => {
  $("exerciseDialog").close();
});

/* Rest Timer */
function playTimerBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.value = 880;

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + 0.45
    );

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch (e) {}
}

function updateTimerDisplay() {
  const m = Math.floor(remaining / 60);
  const s = remaining % 60;

  $("timerDisplay").textContent =
    `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;

  $("timerSetting").textContent = timerSeconds;
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  timerRunning = false;
}

function startTimer() {
  if (timerRunning) return;

  if (remaining <= 0) {
    remaining = timerSeconds;
  }

  timerRunning = true;
  $("timerStatus").textContent = "";

  timerInterval = setInterval(() => {
    remaining--;
    updateTimerDisplay();

    if (remaining <= 0) {
      stopTimer();
      remaining = 0;
      updateTimerDisplay();

      $("timerStatus").textContent = t("timeUp");

      playTimerBeep();

      try {
        if ("vibrate" in navigator) {
          navigator.vibrate([180, 100, 180]);
        }
      } catch (e) {}
    }
  }, 1000);
}

$("timerStart").addEventListener("click", startTimer);

$("timerPause").addEventListener("click", () => {
  stopTimer();
  $("timerStatus").textContent = t("pause");
});

$("timerReset").addEventListener("click", () => {
  stopTimer();
  remaining = timerSeconds;
  updateTimerDisplay();
  $("timerStatus").textContent = t("ready");
});

$("minusTime").addEventListener("click", () => {
  timerSeconds = Math.max(15, timerSeconds - 15);

  if (!timerRunning) {
    remaining = timerSeconds;
  }

  updateTimerDisplay();
});

$("plusTime").addEventListener("click", () => {
  timerSeconds = Math.min(600, timerSeconds + 15);

  if (!timerRunning) {
    remaining = timerSeconds;
  }

  updateTimerDisplay();
});

/* Activity Estimate */
$("calorieForm").addEventListener("submit", e => {
  e.preventDefault();

  const met = Number($("activity").value);
  const mins = Number($("activityMinutes").value);
  const kg = Number($("activityWeight").value);

  if (!kg || kg < 20) {
    $("calorieResult").textContent = lang === "ar"
      ? "أدخل الوزن للحصول على تقدير تقريبي، أو اترك الحاسبة دون استخدام."
      : "Enter weight for a rough estimate, or leave the calculator unused.";

    $("calorieResult").classList.remove("hidden");
    return;
  }

  const kcal = Math.round(met * 3.5 * kg / 200 * mins);

  $("calorieResult").textContent =
    `${t("calcResult")}: ${kcal} kcal · ${mins} ${t("minutesLabel")}`;

  $("calorieResult").classList.remove("hidden");
});

/* Submit Report */
$("reportForm").addEventListener("submit", async e => {
  e.preventDefault();

  if (!currentUser) {
    setMessage("reportMessage", t("saveFailed"));
    return;
  }

  const message = $("reportText").value.trim();
  if (!message) return;

  try {
    await addDoc(collection(db, "reports"), {
      message,
      userEmail: currentUser.email,
      userId: currentUser.uid,
      createdAt: serverTimestamp(),
      status: "new"
    });

    $("reportText").value = "";
    setMessage("reportMessage", t("reportSent"), true);
  } catch (err) {
    console.error("Submit report:", err);
    setMessage("reportMessage", t("reportFailed"));
  }
});

/* Theme */
function toggleTheme() {
  document.body.classList.toggle("light");

  localStorage.setItem(
    "ic_theme",
    document.body.classList.contains("light") ? "light" : "dark"
  );
}

$("themeBtn").addEventListener("click", toggleTheme);
$("settingsTheme").addEventListener("click", toggleTheme);

/* Language Buttons */
$("langBtn").addEventListener("click", toggleLang);
$("settingsLang").addEventListener("click", toggleLang);
/* AdMob Initialization */
let admobInitialized = false;
let bannerShown = false;

async function startNativeAds() {
  if (
    !Capacitor.isNativePlatform() ||
    Capacitor.getPlatform() !== "android"
  ) {
    return;
  }

  try {
    let consentInfo = await AdMob.requestConsentInfo();

    if (
      consentInfo.isConsentFormAvailable &&
      consentInfo.status === AdmobConsentStatus.REQUIRED
    ) {
      consentInfo = await AdMob.showConsentForm();
    }

    if (!consentInfo.canRequestAds) {
      return;
    }

    if (!admobInitialized) {
      await AdMob.initialize();
      admobInitialized = true;
    }

    if (!bannerShown) {
      await AdMob.showBanner({
        adId: ADMOB_TEST_BANNER_ID,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: true
      });

      bannerShown = true;
      document.body.classList.add("has-admob-banner");
    }

  } catch (error) {
    console.error("AdMob error:", error);
  }
}
/* Initial Setup */
if (localStorage.getItem("ic_theme") === "light") {
  document.body.classList.add("light");
}

applyLanguage();
switchAuthMode("login");
updateTimerDisplay();
renderLibrary();
