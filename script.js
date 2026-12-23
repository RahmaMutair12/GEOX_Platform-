const SUPABASE_URL = "https://siyvgydnbgkvntriexev.supabase.co";
const SUPABASE_KEY = "sb_publishable_Zdfe3NdiDG4W6F9N0G_hQg_wO2oOfXI";

const TEACHER_EMAIL = "mhmdbdr741979@gmail.com";

const $ = id => document.getElementById(id);

let db = null;
let user = null;
let profile = null;
let items = [];
let filter = "all";

const types = {
  lecture: "محاضرة",
  map: "خريطة",
  test: "اختبار",
  note: "مذكرة"
};

const icons = {
  lecture: "📚",
  map: "🗺️",
  test: "📝",
  note: "📖"
};

function showMsg(id, message, error = false) {
  $(id).textContent = message;
  $(id).classList.remove("hidden", "error");
  if (error) $(id).classList.add("error");
}

function init() {
  if (db) return true;

  if (
    SUPABASE_URL.includes("PUT_") ||
    SUPABASE_KEY.includes("PUT_")
  ) {
    showMsg("authMsg", "لازم نربط المنصة بقاعدة البيانات أولاً.", true);
    return false;
  }

  if (!window.supabase) {
    showMsg("authMsg", "تأكدي من اتصال الإنترنت.", true);
    return false;
  }

  db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );

  return true;
}

function homePage() {
  $("auth").classList.add("hidden");
  $("dashboard").classList.add("hidden");
  $("home").classList.remove("hidden");
  window.scrollTo(0, 0);
}

function setMode(mode) {
  const signup = mode === "signup";

  $("authTitle").textContent =
    signup ? "إنشاء حساب جديد" : "تسجيل الدخول";

  $("signup").classList.toggle("hidden", !signup);
  $("login").classList.toggle("hidden", signup);

  $("switchLabel").textContent =
    signup ? "عندك حساب بالفعل؟" : "أول مرة تدخل المنصة؟";

  $("switchBtn").textContent =
    signup ? "تسجيل الدخول" : "إنشاء حساب";

  $("authMsg").classList.add("hidden");
}

function authPage(mode) {
  $("home").classList.add("hidden");
  $("dashboard").classList.add("hidden");
  $("auth").classList.remove("hidden");

  setMode(mode);
  window.scrollTo(0, 0);
}

function switchAuth() {
  const signupHidden = $("signup").classList.contains("hidden");
  setMode(signupHidden ? "signup" : "login");
}

$("grade").addEventListener("change", () => {
  const second = $("grade").value === "تانية ثانوي";

  $("systemBox").classList.toggle("hidden", !second);
  $("system").required = second;

  if (!second) $("system").value = "";
});

function subjectsFor(grade, system) {
  if (grade === "أولى ثانوي") {
    return ["التاريخ"];
  }

  if (grade === "تانية ثانوي") {
    if (system === "بكالوريا") return ["التاريخ"];
    if (system === "عام") return ["التاريخ", "الجغرافيا"];
  }

  if (grade === "تالتة ثانوي") {
    return ["الجغرافيا"];
  }

  return [];
}

$("signup").addEventListener("submit", async e => {
  e.preventDefault();

  if (!init()) return;

  const button = e.submitter;
  button.disabled = true;

  try {
    const { data, error } = await db.auth.signUp({
      email: $("email").value.trim().toLowerCase(),
      password: $("password").value,
      options: {
        data: {
          full_name: $("name").value.trim(),
          grade: $("grade").value,
          system: $("system").value
        }
      }
    });

    if (error) throw error;

    if (data.session) {
      await dashboard(data.user);
    } else {
      showMsg(
        "authMsg",
        "تم إنشاء الحساب. افتحي بريدك الإلكتروني وأكدي الحساب ثم سجلي الدخول."
      );
    }
  } catch (error) {
    showMsg("authMsg", error.message, true);
  } finally {
    button.disabled = false;
  }
});

$("login").addEventListener("submit", async e => {
  e.preventDefault();

  if (!init()) return;

  const button = e.submitter;
  button.disabled = true;

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email: $("loginEmail").value.trim().toLowerCase(),
      password: $("loginPassword").value
    });

    if (error) throw error;

    await dashboard(data.user);
  } catch (error) {
    showMsg("authMsg", error.message, true);
  } finally {
    button.disabled = false;
  }
});

async function dashboard(u) {
  user = u;

  profile = {
    full_name: u.user_metadata?.full_name || u.email,
    grade: u.user_metadata?.grade || "",
    system: u.user_metadata?.system || ""
  };

  $("home").classList.add("hidden");
  $("auth").classList.add("hidden");
  $("dashboard").classList.remove("hidden");

  $("welcome").textContent = "أهلاً يا " + profile.full_name;

  $("meta").textContent =
    "الصف الدراسي: " + profile.grade +
    (profile.system ? " · النظام: " + profile.system : "");

  $("subjects").textContent =
    "المواد: " +
    subjectsFor(profile.grade, profile.system).join(" — ");

  const isTeacher =
    u.email?.toLowerCase() === TEACHER_EMAIL.toLowerCase();

  $("admin").classList.toggle("hidden", !isTeacher);

  await load();
  window.scrollTo(0, 0);
}

async function load() {
  $("materials").textContent = "جاري تحميل المحتوى...";

  const { data, error } = await db
    .from("materials")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    $("materials").textContent =
      "تعذر تحميل المحتوى. تأكدي من إعداد جدول materials.";
    return;
  }

  items = data || [];
  render();
}

function render() {
  const subjects = subjectsFor(profile.grade, profile.system);

  const list = items.filter(x =>
    (x.grade === "كل الصفوف" || x.grade === profile.grade) &&
    subjects.includes(x.subject) &&
    (!x.system || x.system === profile.system) &&
    (filter === "all" || x.type === filter)
  );

  $("materials").innerHTML = "";

  if (!list.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "لا يوجد محتوى مضاف حالياً.";
    $("materials").append(empty);
    return;
  }

  list.forEach(x => {
    const card = document.createElement("article");
    card.className = "card";

    const title = document.createElement("h3");
    title.textContent = (icons[x.type] || "📘") + " " + x.title;

    const info = document.createElement("p");
    info.textContent =
      types[x.type] + " · " + x.subject + " · " + x.grade;

    const desc = document.createElement("p");
    desc.textContent = x.description || "محتوى تعليمي من GEOX";

    card.append(title, info, desc);

    try {
      const url = new URL(x.url);

      if (url.protocol === "https:" || url.protocol === "http:") {
        const link = document.createElement("a");
        link.className = "btn";
        link.textContent = "فتح المحتوى";
        link.href = url.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.style.display = "inline-block";
        link.style.textDecoration = "none";
        card.append(link);
      }
    } catch (error) {}

    $("materials").append(card);
  });
}

$("tabs").addEventListener("click", e => {
  const button = e.target.closest("[data-type]");
  if (!button) return;

  filter = button.dataset.type;

  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle("active", tab === button);
  });

  render();
});

$("materialForm").addEventListener("submit", async e => {
  e.preventDefault();

  if (!user || user.email.toLowerCase() !== TEACHER_EMAIL.toLowerCase()) {
    showMsg("adminMsg", "غير مصرح.", true);
    return;
  }

  const button = e.submitter;
  button.disabled = true;

  const item = {
    type: $("type").value,
    subject: $("subject").value,
    grade: $("targetGrade").value,
    system: $("targetSystem").value || null,
    title: $("matTitle").value.trim(),
    description: $("description").value.trim(),
    url: $("url").value.trim(),
    created_by: user.id
  };

  try {
    const { error } = await db.from("materials").insert(item);

    if (error) throw error;

    e.target.reset();
    showMsg("adminMsg", "تم نشر المحتوى بنجاح.");
    await load();
  } catch (error) {
    showMsg("adminMsg", error.message, true);
  } finally {
    button.disabled = false;
  }
});

async function logout() {
  if (db) await db.auth.signOut();

  user = null;
  profile = null;
  items = [];
  homePage();
}

(async function restoreSession() {
  if (
    SUPABASE_URL.includes("PUT_") ||
    SUPABASE_KEY.includes("PUT_")
  ) return;

  if (!init()) return;

  const { data, error } = await db.auth.getSession();

  if (!error && data.session) {
    await dashboard(data.session.user);
  }
})();
