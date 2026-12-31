// =====================================
// GEOX - EDUCATIONAL PLATFORM
// =====================================

const SUPABASE_URL = "https://siyvgydnbgkvntriexev.supabase.co";
const SUPABASE_KEY = "sb_publishable_Zdfe3NdiDG4W6F9N0G_hQg_wO2oOfXI";

const TEACHER_EMAIL = "mhmdbdr741979@gmail.com";
const BUCKET = "geox-materials";
const MAX_FILE_SIZE = 100 * 1024 * 1024;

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

// =====================================
// الرسائل
// =====================================

function showMsg(id, message, error = false) {
  $(id).textContent = message;
  $(id).classList.remove("hidden", "error");

  if (error) {
    $(id).classList.add("error");
  }
}

// =====================================
// تشغيل Supabase
// =====================================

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

// =====================================
// إظهار وإخفاء كلمة المرور
// =====================================

function togglePassword(id, button) {
  const input = $(id);

  if (!input) return;

  if (input.type === "password") {
    input.type = "text";
    button.textContent = "🙈";
    button.setAttribute("aria-label", "إخفاء كلمة المرور");
  } else {
    input.type = "password";
    button.textContent = "👁";
    button.setAttribute("aria-label", "إظهار كلمة المرور");
  }
}

// =====================================
// التنقل
// =====================================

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
  const signupHidden =
    $("signup").classList.contains("hidden");

  setMode(signupHidden ? "signup" : "login");
}

// =====================================
// الصف الدراسي
// =====================================

$("grade").addEventListener("change", () => {
  const second = $("grade").value === "تانية ثانوي";

  $("systemBox").classList.toggle("hidden", !second);
  $("system").required = second;

  if (!second) {
    $("system").value = "";
  }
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

// =====================================
// اختيار الملف من الهاتف
// =====================================

$("materialFile").addEventListener("change", () => {
  const file = $("materialFile").files[0];

  $("fileName").textContent = file
    ? "📎 " + file.name
    : "لم يتم اختيار ملف";
});

// =====================================
// التحقق من نوع الملف
// =====================================

function getFileKind(file) {
  const extension = file.name.split(".").pop().toLowerCase();

  if (
    file.type === "application/pdf" ||
    extension === "pdf"
  ) {
    return "pdf";
  }

  if (
    ["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    ["jpg", "jpeg", "png", "webp"].includes(extension)
  ) {
    return "image";
  }

  if (
    ["video/mp4", "video/webm"].includes(file.type) ||
    ["mp4", "webm"].includes(extension)
  ) {
    return "video";
  }

  throw new Error(
    "نوع الملف غير مسموح. اختاري PDF أو صورة أو فيديو MP4 أو WebM."
  );
}

// =====================================
// إنشاء حساب طالب
// =====================================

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
        "تم إنشاء الحساب. راجعي بريدك الإلكتروني إذا طلب Supabase تأكيد الحساب."
      );
    }

  } catch (error) {
    showMsg("authMsg", error.message, true);

  } finally {
    button.disabled = false;
  }
});

// =====================================
// تسجيل الدخول
// =====================================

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

// =====================================
// لوحة الطالب والمستر
// =====================================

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

// =====================================
// تحميل المحتوى
// =====================================

async function load() {
  $("materials").textContent = "جاري تحميل المحتوى...";

  const { data, error } = await db
    .from("materials")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    $("materials").textContent =
      "تعذر تحميل المحتوى. راجعي إعداد جدول materials وصلاحياته.";

    return;
  }

  items = data || [];

  render();
}

// =====================================
// عرض الفيديوهات والصور والملفات
// =====================================

function renderMedia(url, title, card) {
  try {
    const parsed = new URL(url);

    if (!["https:", "http:"].includes(parsed.protocol)) {
      return;
    }

    const path = decodeURIComponent(parsed.pathname);

    const isVideo = /\.(mp4|webm)$/i.test(path);
    const isImage = /\.(jpg|jpeg|png|webp)$/i.test(path);
    const isPDF = /\.pdf$/i.test(path);

    if (isVideo) {
      const video = document.createElement("video");

      video.className = "material-video";
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";

      const source = document.createElement("source");
      source.src = parsed.href;

      source.type = path.toLowerCase().endsWith(".webm")
        ? "video/webm"
        : "video/mp4";

      video.append(source);

      const fallback = document.createElement("p");
      fallback.textContent =
        "متصفحك لا يدعم تشغيل هذا الفيديو.";

      video.append(fallback);

      card.append(video);

    } else if (isImage) {
      const img = document.createElement("img");

      img.src = parsed.href;
      img.alt = title;
      img.className = "material-image";
      img.loading = "lazy";

      card.append(img);
    }

    const link = document.createElement("a");

    link.className = "file-link";
    link.textContent = isVideo
      ? "🎬 فتح الفيديو في نافذة جديدة"
      : isPDF
        ? "📄 فتح ملف PDF"
        : "📂 فتح المحتوى";

    link.href = parsed.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    card.append(link);

  } catch (error) {
    console.warn("رابط محتوى غير صالح:", error);
  }
}

// =====================================
// عرض المحتوى للطلاب
// =====================================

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
      " · " + x.subject +
      " · " + x.grade;

    const desc = document.createElement("p");

    desc.textContent =
      x.description || "محتوى تعليمي من GEOX";

    card.append(title, info, desc);

    if (x.url) {
      renderMedia(x.url, x.title, card);
    }

    $("materials").append(card);
  });
}

// =====================================
// رفع الملفات إلى Supabase Storage
// =====================================

async function uploadMaterialFile(file) {
  if (!file) return null;

  const kind = getFileKind(file);

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("حجم الملف أكبر من 100 ميجابايت.");
  }

  const safeName = file.name.replace(
    /[^\w.\-\u0600-\u06FF]/g,
    "_"
  );
  const path = user.id + "/" + Date.now() + "-" + safeName;

  // الملفات الصغيرة ترفع مباشرة لتقليل الانتظار.
  if (file.size <= 6 * 1024 * 1024) {
    showMsg("adminMsg", "جاري رفع الملف...");
    const { data, error } = await db.storage
      .from(BUCKET)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || "application/octet-stream"
      });

    if (error) throw error;

    const { data: publicData } = db.storage
      .from(BUCKET)
      .getPublicUrl(data.path);

    return { url: publicData.publicUrl, path: data.path, kind };
  }

  // الملفات الأكبر تستخدم الرفع المجزأ القابل للاستكمال.
  if (!window.tus || !window.tus.Upload) {
    throw new Error("أداة رفع الملفات الكبيرة لم تفتح. حدّثي الصفحة وجربي مرة أخرى.");
  }

  const { data: sessionData, error: sessionError } = await db.auth.getSession();
  if (sessionError) throw sessionError;

  const accessToken = sessionData.session?.access_token;
  if (!accessToken) throw new Error("انتهت جلسة الدخول. سجّلي الدخول مرة أخرى.");

  const endpoint = "https://siyvgydnbgkvntriexev.storage.supabase.co/storage/v1/upload/resumable";

  await new Promise((resolve, reject) => {
    let finished = false;
    let lastProgressAt = Date.now();
    let watchdog;

    const finish = (error) => {
      if (finished) return;
      finished = true;
      clearInterval(watchdog);
      if (error) reject(error);
      else resolve();
    };

    const upload = new window.tus.Upload(file, {
      endpoint,
      retryDelays: [0, 2000, 5000, 10000],
      chunkSize: 6 * 1024 * 1024,
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      headers: {
        authorization: "Bearer " + accessToken,
        apikey: SUPABASE_KEY
      },
      metadata: {
        bucketName: BUCKET,
        objectName: path,
        contentType: file.type || "application/octet-stream",
        cacheControl: "3600"
      },
      onError(error) {
        finish(new Error("تعذر رفع الملف: " + (error?.message || "تحققي من الإنترنت وإعدادات التخزين.")));
      },
      onProgress(bytesUploaded, bytesTotal) {
        lastProgressAt = Date.now();
        const percent = Math.round(bytesUploaded / bytesTotal * 100);
        showMsg("adminMsg", "جاري رفع الملف... " + percent + "%");
      },
      onSuccess() {
        finish();
      }
    });

    watchdog = setInterval(() => {
      if (Date.now() - lastProgressAt > 60000) {
        upload.abort();
        finish(new Error("الرفع متوقف بسبب بطء الاتصال. تأكدي من الإنترنت ثم حاولي مرة أخرى."));
      }
    }, 10000);

    upload.start();
  });

  const { data: publicData } = db.storage
    .from(BUCKET)
    .getPublicUrl(path);

  return { url: publicData.publicUrl, path, kind };
}

// =====================================
// نشر محتوى جديد
// =====================================

$("materialForm").addEventListener("submit", async e => {
  e.preventDefault();

  if (!user ||
      user.email?.toLowerCase() !== TEACHER_EMAIL.toLowerCase()) {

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
      throw new Error(
        "اختاري ملفاً أو اكتبي رابط المحتوى."
      );
    }

    let finalUrl = externalUrl;

    if (file) {
      showMsg(
        "adminMsg",
        "جاري رفع الملف إلى GEOX... انتظري قليلاً."
      );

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
      url: finalUrl
    };

    const { error } = await db
      .from("materials")
      .insert(item);

    if (error) throw error;

    e.target.reset();

    $("fileName").textContent = "لم يتم اختيار ملف";

    showMsg(
      "adminMsg",
      "تم نشر المحتوى بنجاح! ❤️"
    );

    await load();

  } catch (error) {

    if (uploadedPath) {
      await db.storage
        .from(BUCKET)
        .remove([uploadedPath]);
    }

    showMsg(
      "adminMsg",
      error.message,
      true
    );

  } finally {
    button.disabled = false;
  }
});

// =====================================
// تصفية المحتوى
// =====================================

$("tabs").addEventListener("click", e => {
  const button = e.target.closest("[data-type]");

  if (!button) return;

  filter = button.dataset.type;

  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle("active", tab === button);
  });

  render();
});

// =====================================
// تسجيل الخروج
// =====================================

async function logout() {
  if (db) {
    await db.auth.signOut();
  }

  user = null;
  profile = null;
  items = [];
  filter = "all";

  homePage();
}

// =====================================
// استعادة جلسة تسجيل الدخول
// =====================================

(async function restoreSession() {
  if (!init()) return;

  const { data, error } = await db.auth.getSession();

  if (!error && data.session) {
    await dashboard(data.session.user);
  }
})();
