'use client';

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle, RefreshCw, Save, Dumbbell, Salad, Pill, Flame, Calendar, Clock } from "lucide-react";

// ---------- Types ----------
interface TimeSlots {
  wake: string;
  matcha: string;
  lunch: string;
  snack: string;
  preworkout: string;
  gym: string; 
  postworkout: string;
  sleep: string;
}

interface WorkoutBlock {
  h: string;
  items: string[];
}

interface DayWorkout {
  title: string;
  blocks: WorkoutBlock[];
}

interface MealPlan {
  breakfast: string[];
  matcha: string[];
  lunch: string[];
  snack: string[];
  dinner: string[];
}

interface AppState {
  times: TimeSlots;
  kcal: number;
  day: string;
  checks: Record<string, boolean>;
}

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

interface SectionTitleProps {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  right?: React.ReactNode;
}

interface MealSection {
  t: string;
  at: string;
  items: string[];
  slug: string;
}

interface SupplementSection {
  t: string;
  items: string[];
  slug: string;
}

// ---------- Helper: localStorage (with Next.js safety) ----------
const LS_KEY = "daily-cut-planner-v1";

const loadState = (): AppState | null => {
  if (typeof window === 'undefined') return null;
  try {
    const s = localStorage.getItem(LS_KEY);
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
};

const saveState = (data: AppState): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch {
    // Handle error silently
  }
};

// ---------- Default Data ----------
const defaultTimes: TimeSlots = {
  wake: "07:30",
  matcha: "09:00",
  lunch: "12:00",
  snack: "16:00",
  preworkout: "18:30",
  gym: "19:00",
  postworkout: "20:30",
  sleep: "23:00",
};

const workoutPlan: Record<string, DayWorkout> = {
  Mon: { title: "อก + ท้อง + เดินชัน", blocks: [
    { h: "Chest", items: [
      "Bench Press 4×10–12",
      "Incline DB Press 3×12",
      "Chest Fly 3×12",
      "Push-ups 3×15–20",
    ]},
    { h: "Core", items: [
      "Plank 3×1 นาที",
      "Hanging Knee Raise 3×12–15",
    ]},
    { h: "Cardio", items: ["เดินชัน 20–30 นาที (ชัน 8–12, 4–5 km/h)"]},
  ]},
  Wed: { title: "หลัง + ท้อง + เดินชัน", blocks: [
    { h: "Back", items: [
      "Lat Pulldown 4×10–12",
      "Seated Row 3×12",
      "DB Deadlift 3×12",
      "Face Pull 3×12–15",
    ]},
    { h: "Core", items: ["Russian Twist 3×20", "Mountain Climber 3×30 วิ"]},
    { h: "Cardio", items: ["เดินชัน 20–30 นาที"]},
  ]},
  Fri: { title: "ขา + ท้อง + เดินชัน", blocks: [
    { h: "Legs", items: [
      "Squat 4×10",
      "Leg Press 3×12",
      "Lunge 3×12/ข้าง",
      "Leg Curl 3×12",
      "Standing Calf Raise 3×20",
    ]},
    { h: "Core", items: ["Sit-up (มีน้ำหนัก) 3×15", "Side Plank 3×30 วิ/ข้าง"]},
    { h: "Cardio", items: ["เดินชัน 25–30 นาที"]},
  ]},
  Weekend: { title: "อก + ไหล่ (เสริม) + เดินชัน", blocks: [
    { h: "Upper", items: [
      "Incline Bench Press 4×10",
      "DB Shoulder Press 3×12",
      "Lateral Raise 3×12",
      "Chest Dips 3×10–12",
      "Cable Crossover 3×12",
    ]},
    { h: "Cardio", items: ["HIIT เดิน–วิ่งเบา 15–20 นาที" ]},
  ]},
};

const mealsTemplate: Record<string, MealPlan> = {
  Mon: {
    breakfast: ["ไข่ต้ม 2 ฟอง", "น้ำเปล่า 1 แก้วใหญ่"],
    matcha: ["มัทฉะเพียว"],
    lunch: ["ข้าวมันปูอกไก่ย่าง", "ไข่ลวก 2 ฟอง", "ผักลวก"],
    snack: ["Whey Isolate 1 scoop", "อัลมอนด์ 10 เม็ด / มันหวานญี่ปุ่นเล็ก 1 หัว"],
    dinner: ["สลัดโรล", "น้ำเต้าหู้ไม่หวาน + เม็ดแมงลัก + ฟองเต้าหู้"],
  },
  Tue: {
    breakfast: ["ไข่ต้ม 2 ฟอง", "น้ำเปล่า 1 แก้วใหญ่"],
    matcha: ["มัทฉะเพียว"],
    lunch: ["ข้าวมันปูอกไก่ย่าง", "ไข่ลวก 2 ฟอง", "ผักลวก"],
    snack: ["Whey Isolate 1 scoop", "อัลมอนด์ 10 เม็ด / มันหวานญี่ปุ่นเล็ก 1 หัว"],
    dinner: ["สลัดโรล", "น้ำเต้าหู้ไม่หวาน + เม็ดแมงลัก + ฟองเต้าหู้"],
  },
  Wed: {
    breakfast: ["ไข่ต้ม 2 ฟอง", "น้ำเปล่า 1 แก้วใหญ่"],
    matcha: ["มัทฉะเพียว"],
    lunch: ["ข้าวมันปูอกไก่ย่าง", "ไข่ลวก 2 ฟอง", "ผักลวก"],
    snack: ["Whey Isolate 1 scoop", "อัลมอนด์ 10 เม็ด / มันหวานญี่ปุ่นเล็ก 1 หัว"],
    dinner: ["สลัดโรล", "น้ำเต้าหู้ไม่หวาน + เม็ดแมงลัก + ฟองเต้าหู้"],
  },
  Thu: {
    breakfast: ["ไข่ต้ม 2 ฟอง", "น้ำเปล่า 1 แก้วใหญ่"],
    matcha: ["มัทฉะเพียว"],
    lunch: ["ข้าวไรซ์เบอร์รี่ + ปลาทูน้ำพริกกะปิ + ชะอมทอด + ผัก"],
    snack: ["Whey Isolate 1 scoop", "อัลมอนด์ 10 เม็ด / มันหวานญี่ปุ่นเล็ก 1 หัว"],
    dinner: ["สลัดโรล", "น้ำเต้าหู้ไม่หวาน + เม็ดแมงลัก + ฟองเต้าหู้"],
  },
  Fri: {
    breakfast: ["ไข่ต้ม 2 ฟอง", "น้ำเปล่า 1 แก้วใหญ่"],
    matcha: ["มัทฉะเพียว"],
    lunch: ["ข้าวไรซ์เบอร์รี่ + ปลาทูน้ำพริกกะปิ + ชะอมทอด + ผัก"],
    snack: ["Whey Isolate 1 scoop", "อัลมอนด์ 10 เม็ด / มันหวานญี่ปุ่นเล็ก 1 หัว"],
    dinner: ["สลัดโรล", "น้ำเต้าหู้ไม่หวาน + เม็ดแมงลัก + ฟองเต้าหู้"],
  },
};

const supplements = {
  morning: [
    "Magnesium",
    "Zinc 50 mg",
    "Vitamin D3 5000 IU",
    "EGCg (Green Tea Extract)",
    "Super Omega-3",
  ],
  noon: ["B-Complex", "CoQ10"],
  preworkout: ["L-Arginine 1000 mg"],
  evening_optional: ["Green Tea Extract (ถ้าทนคาเฟอีนได้)"]
};

// ---------- UI primitives ----------
const Card: React.FC<CardProps> = ({ children, className = "" }) => (
  <div className={`rounded-2xl shadow-lg p-5 bg-white/80 backdrop-blur border border-gray-100 ${className}`}>
    {children}
  </div>
);

const SectionTitle: React.FC<SectionTitleProps> = ({ icon: Icon, title, right }) => (
  <div className="flex items-center justify-between mb-3">
    <div className="flex items-center gap-2">
      {Icon && <Icon className="w-5 h-5" />}
      <h3 className="text-lg font-semibold">{title}</h3>
    </div>
    {right}
  </div>
);

// ---------- Main Component ----------
export default function DailyCutPlanner(): React.JSX.Element {
  // Initialize state with safe defaults
  const [mounted, setMounted] = useState(false);
  const [times, setTimes] = useState<TimeSlots>(defaultTimes);
  const [kcal, setKcal] = useState<number>(1700);
  const [day, setDay] = useState<string>("Mon");
  const [checks, setChecks] = useState<Record<string, boolean>>({});

  // Handle hydration and load stored state
  useEffect(() => {
    setMounted(true);
    const stored = loadState();
    if (stored) {
      setTimes(stored.times || defaultTimes);
      setKcal(stored.kcal || 1700);
      setDay(stored.day || "Mon");
      setChecks(stored.checks || {});
    } else {
      // Set current day if no stored data
      const currentDay = new Intl.DateTimeFormat("th-TH", { weekday: "short" }).format(new Date());
      setDay(currentDay);
    }
  }, []);

  // Save state whenever it changes (but only after mounting)
  useEffect(() => {
    if (mounted) {
      saveState({ times, kcal, day, checks });
    }
  }, [times, kcal, day, checks, mounted]);

  const dayKey = useMemo(() => {
    const map: Record<string, string> = { 
      "จ.": "Mon", "อ.": "Tue", "พ.": "Wed", "พฤ.": "Thu", "ศ.": "Fri", 
      "ส.": "Weekend", "อา.": "Weekend", Mon: "Mon", Tue: "Tue", Wed: "Wed", 
      Thu: "Thu", Fri: "Fri" 
    };
    return map[day] || "Mon";
  }, [day]);

  const todayMeals = mealsTemplate[dayKey] || mealsTemplate.Mon;
  const todayWorkout = workoutPlan[dayKey] || workoutPlan.Weekend;

  const toggleCheck = (key: string): void => {
    setChecks((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  
  const resetToday = (): void => {
    const prefix = `${new Date().toDateString()}-${dayKey}`;
    const next = { ...checks };
    Object.keys(next).forEach((k) => { 
      if (k.startsWith(prefix)) delete next[k]; 
    });
    setChecks(next);
  };

  const key = (slug: string): string => `${new Date().toDateString()}-${dayKey}-${slug}`;

  const handleTimeChange = (timeSlot: keyof TimeSlots, value: string): void => {
    setTimes({ ...times, [timeSlot]: value });
  };

  const handleSave = (): void => {
    saveState({ times, kcal, day, checks });
    // You could add a toast notification here
  };

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-emerald-100 flex items-center justify-center">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-emerald-100 text-gray-800">
      <div className="max-w-6xl mx-auto px-5 py-8">
        <header className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
            <Flame className="w-7 h-7" /> Daily Cut Planner — เวิร์กเอาต์ + โภชนาการ + วิตามิน
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            เป้าหมาย: ขาดดุล 300–500 kcal จาก TDEE 2133 → แนะนำช่วง 1600–1800 kcal/วัน, โปรตีน 120–140 g/วัน
          </p>
        </header>

        {/* Controls */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <Card>
            <SectionTitle icon={Calendar} title="เลือกวัน" />
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "จ", val: "Mon" },
                { label: "อ", val: "Tue" },
                { label: "พ", val: "Wed" },
                { label: "พฤ", val: "Thu" },
                { label: "ศ", val: "Fri" },
                { label: "ส/อา", val: "Weekend" },
              ].map((d) => (
                <button 
                  key={d.val} 
                  onClick={() => setDay(d.val)} 
                  className={`px-3 py-2 rounded-xl border text-sm transition-colors ${
                    dayKey === d.val 
                      ? "bg-emerald-600 text-white border-emerald-600" 
                      : "bg-white hover:bg-gray-50"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <SectionTitle icon={Flame} title="เป้าหมายแคลอรีวันนี้" />
            <div className="flex items-center gap-3">
              <input 
                type="range" 
                min={1600} 
                max={1800} 
                step={50} 
                value={kcal} 
                onChange={(e) => setKcal(parseInt(e.target.value))} 
                className="w-full accent-emerald-600"
              />
              <div className="font-semibold w-20 text-right">{kcal} kcal</div>
            </div>
          </Card>

          <Card>
            <SectionTitle icon={Clock} title="ปรับเวลา (24 ชม.)" />
            <div className="grid grid-cols-2 gap-2 text-sm">
              {(Object.entries(times) as [keyof TimeSlots, string][]).map(([k, v]) => (
                <label key={k} className="flex items-center justify-between gap-2 bg-white rounded-xl px-3 py-2 border">
                  <span className="capitalize">{k}</span>
                  <input 
                    type="time" 
                    value={v} 
                    onChange={(e) => handleTimeChange(k, e.target.value)} 
                    className="bg-transparent" 
                  />
                </label>
              ))}
            </div>
          </Card>
        </div>

        {/* Meals */}
        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <SectionTitle 
              icon={Salad} 
              title={`โภชนาการวันนี้ (${dayKey})`} 
              right={<span className="text-xs text-gray-500">ช่วงโปรตีน 120–140g</span>} 
            />
            <div className="space-y-3">
              {([
                { t: "เช้า ", at: times.wake, items: todayMeals.breakfast, slug: "breakfast" },
                { t: "มัทฉะ ", at: times.matcha, items: todayMeals.matcha, slug: "matcha" },
                { t: "เที่ยง ", at: times.lunch, items: todayMeals.lunch, slug: "lunch" },
                { t: "บ่าย ", at: times.snack, items: todayMeals.snack, slug: "snack" },
                { t: "เย็น ", at: times.postworkout, items: todayMeals.dinner, slug: "dinner" },
                { t: "ดึก(ถ้าหิว)", at: times.sleep, items: ["Greek Yogurt ไขมันต่ำ หรือ ไข่ต้ม 1 ฟอง"], slug: "late" },
              ] as MealSection[]).map((m) => (
                <div key={m.slug} className="rounded-xl border p-3">
                  <div className="flex items-center justify-between">
                    <div className="font-medium">
                      {m.t}<span className="text-gray-500">{m.at}</span>
                    </div>
                    <button 
                      onClick={() => toggleCheck(key(`meal-${m.slug}`))} 
                      className={`flex items-center gap-1 text-sm px-2 py-1 rounded-lg transition-colors ${
                        checks[key(`meal-${m.slug}`)] 
                          ? "bg-emerald-600 text-white" 
                          : "bg-gray-100 hover:bg-gray-200"
                      }`}
                    >
                      <CheckCircle className="w-4 h-4" /> เสร็จ
                    </button>
                  </div>
                  <ul className="list-disc ml-5 text-sm mt-2 space-y-1">
                    {m.items.map((x, i) => (<li key={i}>{x}</li>))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>

          {/* Supplements */}
          <Card>
            <SectionTitle 
              icon={Pill} 
              title="วิตามินวันนี้" 
              right={<span className="text-xs text-gray-500">ติ๊กเพื่อเช็ค</span>} 
            />
            <div className="space-y-3">
              {([
                { t: `เช้า ${times.matcha}`, items: supplements.morning, slug: "supp-am" },
                { t: `กลางวัน ${times.lunch}`, items: supplements.noon, slug: "supp-noon" },
                { t: `ก่อนออกกำลัง ${times.preworkout}`, items: supplements.preworkout, slug: "supp-pre" },
                { t: `เย็น (ตัวเลือก) ${times.postworkout}`, items: supplements.evening_optional, slug: "supp-pm" },
              ] as SupplementSection[]).map((s) => (
                <div key={s.slug} className="rounded-xl border p-3">
                  <div className="flex items-center justify-between">
                    <div className="font-medium">{s.t}</div>
                    <button 
                      onClick={() => toggleCheck(key(s.slug))} 
                      className={`flex items-center gap-1 text-sm px-2 py-1 rounded-lg transition-colors ${
                        checks[key(s.slug)] 
                          ? "bg-emerald-600 text-white" 
                          : "bg-gray-100 hover:bg-gray-200"
                      }`}
                    >
                      <CheckCircle className="w-4 h-4" /> เสร็จ
                    </button>
                  </div>
                  <ul className="list-disc ml-5 text-sm mt-2 space-y-1">
                    {s.items.map((x, i) => (<li key={i}>{x}</li>))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Workout */}
        <div className="mt-4">
          <Card>
            <SectionTitle 
              icon={Dumbbell} 
              title={`เวิร์กเอาต์วันนี้ (${dayKey})`} 
              right={<span className="text-xs text-gray-500">เริ่ม {times.gym}</span>} 
            />
            <div className="mb-3 font-semibold">{todayWorkout.title}</div>
            <div className="grid md:grid-cols-3 gap-3">
              {todayWorkout.blocks.map((b, idx) => (
                <div key={idx} className="rounded-xl border p-3 bg-white">
                  <div className="font-medium mb-2">{b.h}</div>
                  <ul className="list-disc ml-5 text-sm space-y-1">
                    {b.items.map((it, i) => (<li key={i}>{it}</li>))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              {["วอร์มอัป 5–8 นาที", "ยืดเหยียดหลังเวท 5 นาที", "ดื่มน้ำตลอดการซ้อม"].map((tip, i) => (
                <span key={i} className="text-xs bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                  {tip}
                </span>
              ))}
            </div>
          </Card>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 mt-6">
          <button 
            onClick={resetToday} 
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> รีเซ็ตเช็ควันนี้
          </button>
          <button 
            onClick={handleSave} 
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
          >
            <Save className="w-4 h-4" /> บันทึกลงเครื่อง
          </button>
        </div>

        {/* Footer */}
        <footer className="text-xs text-gray-500 mt-6">
          เคล็ดลับ: จำกัดของหวานสัปดาห์ละ 1–2 ครั้ง • ดื่มน้ำ 2–3 ลิตร/วัน • นอน 7–8 ชม. • หากรู้สึกอ่อนเพลียเพิ่มคาร์บเชิงซ้อนเล็กน้อยก่อนเวท
        </footer>
      </div>
    </div>
  );
}