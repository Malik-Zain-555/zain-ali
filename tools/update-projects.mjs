// Refreshes js/projects.js from GitHub. Run: node tools/update-projects.mjs   (needs the gh CLI, signed in)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const USER = "Malik-Zain-555";
const HIDDEN = new Set([USER, `${USER}.github.io`, "register", "peregrine-releases"]);
// These addresses answer, but show an API message or a sign-in page instead of the app.
const NOT_A_DEMO = new Set(["Habit-Tracker", "Hisaab"]);

// Streamlit sends visitors without cookies through its sign-in page first, so the check below fails.
const ALWAYS = new Set(["churn-prediction-pipeline"]);

const GROUPS = {
  "AI and Python": "Zocker Python_Internship_HexSoftwares Python-Projects Vgsales-Exploratory-Analysis EDA-Titanic EDA-Heart_Disease Assignments-FlyRank churn-prediction-pipeline resume-category-classifier fake_news_style_detector sahi-daam-fair-price-detector",
  "Rust apps": "kinoro swoop halka tombolo",
  "Games and mobile": "Bubble-Game Flutter-Lab Unity-Essentials FlutterWithGambe Last-Walker Todo-Flutter Challenges-Flutter GP-Assignment-01 GP-Project Everything Habit-Tracker Chakkar-Game",
  University: "RestaurantManagementSystem Cpp-DSA-LabTask-Sems-3 LMS Huffman-Compression ATM COAL-LabTask-Sems-3 Analysis-of-Algorithm CA-Lab-Tasks Git-Class MUDABBIR SecureStego Riphah-DDB_ADBMS-Project",
};
const groupOf = {};
for (const [group, names] of Object.entries(GROUPS)) for (const n of names.split(" ")) groupOf[n] = group;

// For repos with no description on GitHub. A description there wins.
const ABOUT = {
  "Riphah-DDB_ADBMS-Project": "A MongoDB cluster over three campuses, tested by killing its servers under load. Team project.",
  "Nova-Launcher": "A home screen launcher for Android.",
  MUDABBIR: "Study the Quran by subject. Final-year team project.",
  "Assignments-FlyRank": "Notebooks from my machine learning internship at FlyRank.",
  "EDA-Heart_Disease": "Exploring heart disease data.",
  "EDA-Titanic": "Exploring the Titanic passenger list.",
  "InventoryOS_POS-System": "Stock and checkout system with an offline mobile app.",
  "nodejs-k8s-app": "A small Node.js app, run with Docker and Kubernetes.",
  "Habit-Tracker": "Habit tracker with a streak that survives one bad day.",
  Zocker: "A tiny imitation of Docker that uses folders instead of containers.",
  "Challenges-Flutter": "Flutter practice screens.",
  Everything: "A Flutter app project.",
  "GP-Assignment-01": "Game programming assignment in Unity.",
  "GP-Project": "Game programming semester project in Unity.",
  "Git-Class": "A small website for practising Git.",
  "Todo-Flutter": "A to-do app in Flutter.",
  "Flutter-Lab": "Flutter lab tasks.",
  FlutterWithGambe: "A Flutter practice project.",
  "Unity-Essentials": "Learning the basics of Unity.",
  WiseMail: "An email app in Next.js.",
  Blog: "A blog in React.",
  "InteractiveTourGuide-React": "An interactive tour guide in React.",
  "MultiPages-TourGuide": "A tour guide website in Next.js.",
  EMS: "A React practice app.",
  "CA-Lab-Tasks": "Counters, registers and adders: computer architecture lab circuits.",
  "Everything-about-React": "Notes and practice from learning React.",
  "MZ-Chat": "A chat app in React and Tailwind.",
  "MZ-Player": "A music player in plain JavaScript.",
  "Notes-App": "A notes app in plain JavaScript.",
  "WeThinkElastic-Clone": "A copy of the We Think Elastic website, made to learn from.",
  "COAL-LabTask-Sems-3": "Assembly language lab tasks, 3rd semester.",
  "Waseem-Bhai-Project-No.1": "A website in plain HTML, CSS and JavaScript.",
};

const DEMOS = {
  MUDABBIR: "https://mudabbir.onrender.com",
  "churn-prediction-pipeline": "https://churn-prediction-zain.streamlit.app/",
};

const repos = JSON.parse(
  execFileSync("gh", ["repo", "list", USER, "--visibility", "public", "--limit", "300", "--json", "name,description,isFork,primaryLanguage,createdAt,url,homepageUrl"], { encoding: "utf8" }),
).filter((r) => !HIDDEN.has(r.name));

async function works(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    // A redirect to another site is a login page, not a demo.
    return r.ok && new URL(r.url).hostname === new URL(url).hostname;
  } catch {
    return false;
  }
}

const list = await Promise.all(
  repos.map(async (r) => {
    let demo = DEMOS[r.name] ?? r.homepageUrl ?? "";
    if (demo && !ALWAYS.has(r.name) && (NOT_A_DEMO.has(r.name) || !(await works(demo)))) {
      console.log(`no demo link for ${r.name}: ${demo}`);
      demo = "";
    }
    return {
      name: r.name,
      about: (r.description || ABOUT[r.name] || "").replace(/\s+/g, " ").trim(),
      lang: r.primaryLanguage?.name ?? "",
      group: groupOf[r.name] ?? "Web",
      date: r.createdAt.slice(0, 7),
      fork: r.isFork,
      url: r.url,
      demo,
    };
  }),
);
list.sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
writeFileSync(new URL("../js/projects.js", import.meta.url), `globalThis.PROJECTS=${JSON.stringify(list, null, 1)};\n`);
console.log(`${list.length} projects written`);
