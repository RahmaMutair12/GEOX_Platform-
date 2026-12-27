const SUPABASE_URL = "https://siyvgydnbgkvntriexev.supabase.co";
const SUPABASE_KEY = "sb_publishable_Zdfe3NdiDG4W6F9N0G_hQg_wO2oOfXI";

const TEACHER_EMAIL = "mhmdbdr741979@gmail.com";
const BUCKET = "geox-materials";
const MAX_FILE_SIZE = 20 * 1024 * 1024;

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

/* إظهار وإخفاء كلمة المرور */

function togglePassword(inputId, button) {
  const input = $(inputId);

  if (!input) return;

  const showing = input.type === "password";

  input.type = showing ? "text" : "password";

  button.textContent = showing ? "🙈" : "👁️";

  button.setAttribute(
    "aria-label",
    showing ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
  );

  button.setAttribute(
    "aria-pressed",
    showing ? "true" : "false"
  );
}

function resetPasswordEyes() {
  ["password", "loginPassword"].forEach(id => {
    const input = $(id);

    if (input) {
      input.type = "password";
    }
  });

  document.querySelectorAll(".toggle-password").forEach(button => {
    button.textContent = "👁️";
    button.setAttribute("aria-label", "إظهار كلمة المرور");
    button.setAttribute("aria-pressed", "false");
  });
}

function showMsg(id, message, error = false) {
  $(id).textContent = message;
  $(id).classList.remove("hidden", "error");

  if (error) {
    $(id).classList.add("error");
  }
}

function init() {
  if (db) return true;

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

/* التنقل بين الصفحات */

function homePage() {
  $("auth").classList.add("hidden");
  $("dashboard").classList.add("hidden");
  $("home").classList.remove("hidden");

  resetPasswordEyes();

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

  resetPasswordEyes();
}

function authPage(mode) {
  $("home").classList.add("hidden");
  $("dashboard").classList.add("hidden");
  $("auth").classList.remove("hidden");

  setMode(mode);

  window.scrollTo(0, 0);
}

function switchAuth() {
  const signupHidden =
    $("signup").classList.contains("hidden");

  setMode(signupHidden ? "signup" : "login");
}

/* اختيار الصف الدراسي */

$("grade").addEventListener("change", () => {
  const second = $("grade").value === "تانية ثانوي";

  $("systemBox").classList.toggle("hidden", !second);
  $("system").required = second;

  if (!second) {
    $("system").value = "";
  }
});

/* المواد حسب الصف والنظام */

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

/* إنشاء حساب طالب */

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
        "تم إنشاء الحساب. قد تحتاجين لتأكيد البريد الإلكتروني حسب إعدادات Supabase."
      );
    }

  } catch (error) {
    showMsg("authMsg", error.message, true);

  } finally {
    button.disabled = false;
  }
});

/* تسجيل الدخول */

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

/* لوحة الطالب والمستر */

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

  $("welcome").textContent =
    "أهلاً يا " + profile.full_name;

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

/* تحميل المحتوى */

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

/* عرض المحتوى للطلاب */

function render() {
  if (!profile) return;

  const subjects = subjectsFor(
    profile.grade,
    profile.system
  );

  const list = items.filter(x =>
    (x.grade === "كل الصفوف" || x.grade === profile.grade) &&
    subjects.includes(x.subject) &&
    (!x.system || x.system === profile.system) &&
    (filter === "all" || x.type === filter)
  );

  $("materials").textContent = "";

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

    title.textContent =
      (icons[x.type] || "📘") + " " + x.title;

    const info = document.createElement("p");

    info.textContent =
      (types[x.type] || "محتوى") +
      " · " + x.subject + " · " + x.grade;

    const desc = document.createElement("p");

    desc.textContent =
      x.description || "محتوى تعليمي من GEOX";

    card.append(title, info, desc);

    if (x.url) {
      try {
        const url = new URL(x.url);

        if (!["https:", "http:"].includes(url.protocol)) {
          throw new Error("رابط غير صالح");
        }

        const isImage =
          /\.(jpg|jpeg|png|webp)(\?|$)/i.test(url.pathname);

        if (isImage) {
          const img = document.createElement("img");

          img.src = url.href;
          img.alt = x.title;
          img.className = "material-image";
          img.loading = "lazy";

          card.append(img);
        }

        const link = document.createElement("a");

        link.className = "btn file-link";

        link.textContent =
          /\.pdf(\?|$)/i.test(url.pathname)
            ? "📄 فتح ملف PDF"
            : "📂 فتح المحتوى";

        link.href = url.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        card.append(link);

      } catch (error) {
        console.warn("رابط محتوى غير صالح:", error);
      }
    }

    $("materials").append(card);
  });
}

/* رفع ملف إلى Supabase Storage */

async function uploadMaterialFile(file) {
  if (!file) return null;

  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("نوع الملف غير مسموح. اختاري PDF أو صورة.");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("حجم الملف أكبر من 20 ميجابايت.");
  }

  const safeName = file.name
    .replace(/[^\w.\-\u0600-\u06FF]/g, "_");

  const path =
    user.id + "/" + Date.now() + "-" + safeName;

  const { data, error } = await db.storage
    .from(BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type
    });

  if (error) throw error;

  const { data: publicData } = db.storage
    .from(BUCKET)
    .getPublicUrl(data.path);

  return {
    url: publicData.publicUrl,
    path: data.path
  };
}

/* نشر محتوى جديد */

$("materialForm").addEventListener("submit", async e => {
  e.preventDefault();

  if (
    !user ||
    user.email?.toLowerCase() !== TEACHER_EMAIL.toLowerCase()
  ) {
    showMsg("adminMsg", "غير مصرح.", true);
    return;
  }

  const button = e.submitter;
  button.disabled = true;

  let uploadedPath = null;

  try {
    const file = $("materialFile").files[0];
    const externalUrl = $("url").value.trim();

    if (!file && !externalUrl) {
      throw new Error("اختاري ملفاً أو اكتبي رابط المحتوى.");
    }

    let finalUrl = externalUrl;

    if (file) {
      showMsg("adminMsg", "جاري رفع الملف... انتظري قليلاً.");

      const uploaded = await uploadMaterialFile(file);

      finalUrl = uploaded.url;
      uploadedPath = uploaded.path;

    } else {
      const parsed = new URL(externalUrl);

      if (!["https:", "http:"].includes(parsed.protocol)) {
        throw new Error("الرابط غير صالح.");
      }
    }

    const item = {
      type: $("type").value,
      subject: $("subject").value,
      grade: $("targetGrade").value,
      system: $("targetSystem").value || null,
      title: $("matTitle").value.trim(),
      description: $("description").value.trim(),
      url: finalUrl,
      created_by: user.id
    };

    const { error } = await db
      .from("materials")
      .insert(item);

    if (error) throw error;

    e.target.reset();

    showMsg("adminMsg", "تم نشر المحتوى بنجاح! ❤️");

    await load();

  } catch (error) {
    if (uploadedPath) {
      await db.storage
        .from(BUCKET)
        .remove([uploadedPath]);
    }

    showMsg("adminMsg", error.message, true);

  } finally {
    button.disabled = false;
  }
});

/* تصفية المحتوى */

$("tabs").addEventListener("click", e => {
  const button = e.target.closest("[data-type]");

  if (!button) return;

  filter = button.dataset.type;

  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle("active", tab === button);
  });

  render();
});

/* تسجيل الخروج */

async function logout() {
  if (db) {
    await db.auth.signOut();
  }

  user = null;
  profile = null;
  items = [];

  homePage();
}

/* استعادة جلسة الدخول */

(async function restoreSession() {
  if (!init()) return;

  const { data, error } = await db.auth.getSession();

  if (!error && data.session) {
    await dashboard(data.session.user);
  }
})();
