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
  authPage("login");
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
      "تعذر تحميل المحتوى: " + (error.message || "راجعي الاتصال وإعداد جدول materials وصلاحياته.");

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
    (x.grade === profile.grade || x.grade === "كل الصفوف") &&
    subjects.includes(x.subject) &&
    (profile.grade !== "تانية ثانوي" || !x.system || x.system === profile.system) &&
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
  const { data: sessionData, error: sessionError } = await db.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) throw new Error("سجلي الدخول مرة أخرى.");

  const extension = file.name.split(".").pop().toLowerCase();
  const path = sessionData.session.user.id + "/" + Date.now() + "-material." + extension;
  const mime = {pdf:"application/pdf",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",mp4:"video/mp4",webm:"video/webm"}[extension];
  showMsg("adminMsg", "جاري رفع الملف بالطريقة الجديدة، انتظري حتى ينتهي...");
  const token = sessionData.session.access_token;
  if (!window.tus?.Upload) throw new Error("أداة الرفع لم تتحمل. تحققي من الإنترنت وحدّثي الصفحة.");
  await new Promise((resolve, reject) => {
    const upload = new window.tus.Upload(file, {
      endpoint: SUPABASE_URL + "/storage/v1/upload/resumable",
      chunkSize: 6 * 1024 * 1024,
      retryDelays: [0, 2000, 5000, 10000, 20000],
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      headers: { authorization: "Bearer " + token, apikey: SUPABASE_KEY },
      metadata: { bucketName: BUCKET, objectName: path, contentType: mime || "application/octet-stream", cacheControl: "3600" },
      onProgress(sent, total) {
        showMsg("adminMsg", "جاري رفع الملف... " + Math.min(100, Math.round(sent / total * 100)) + "%");
      },
      onError(error) { reject(new Error("تعذر إكمال الرفع: " + (error.message || "تحققي من الاتصال."))); },
      onSuccess() { resolve(); }
    });
    upload.start();
  });

  const { data: publicData } = db.storage.from(BUCKET).getPublicUrl(path);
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
  if (!init()) { authPage("login"); return; }

  authPage("login");
  const { data, error } = await db.auth.getSession();

  if (!error && data.session) {
    await dashboard(data.session.user);
  }
})();


// Teacher-only student directory. Access is enforced by the database RPC.
async function showRegisteredStudents() {
  if (!user || user.email?.toLowerCase() !== TEACHER_EMAIL.toLowerCase()) return;
  document.getElementById("studentDirectory")?.remove();
  const panel = document.createElement("section");
  panel.id = "studentDirectory";
  panel.className = "admin";
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "btn gold full";
  toggle.textContent = "👩‍🎓 الطلاب المسجلون  ▾";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", "studentDirectoryList");
  const list = document.createElement("div");
  list.id = "studentDirectoryList";
  list.className = "hidden";
  list.style.marginTop = "16px";
  panel.append(toggle, list);
  document.getElementById("admin").before(panel);
  let loaded = false;
  let loading = false;
  toggle.addEventListener("click", async () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = "👩‍🎓 الطلاب المسجلون  " + (open ? "▴" : "▾");
    list.classList.toggle("hidden", !open);
    if (!open || loaded || loading) return;
    loading = true;
    list.textContent = "جاري تحميل الطلاب...";
    const current = user.id;
    try {
      const { data, error } = await db.rpc("geox_registered_students");
      if (!user || user.id !== current || !panel.isConnected) return;
      if (error) throw error;
      list.replaceChildren();
      const count = document.createElement("p");
      count.textContent = "عدد الحسابات: " + (data || []).length;
      list.append(count);
      for (const student of data || []) {
        const card = document.createElement("article");
        card.className = "card";
        const name = document.createElement("h3");
        name.textContent = student.full_name || "بدون اسم";
        const grade = document.createElement("p");
        grade.textContent = "الصف: " + (student.grade || "غير محدد") +
          (student.system ? " | النظام: " + student.system : "");
        card.append(name, grade);
        const date = document.createElement("p");
        const joined = new Date(student.registered_at);
        date.textContent = student.registered_at && !Number.isNaN(joined.getTime())
          ? "تاريخ التسجيل: " + joined.toLocaleDateString("ar-EG")
          : "تاريخ التسجيل غير متاح";
        card.append(date);
        list.append(card);
      }
      loaded = true;
    } catch (error) {
      list.textContent = "تعذر تحميل الطلاب. اقفلي القسم وافتحيه للمحاولة مرة أخرى.";
    } finally {
      loading = false;
    }
  });
}
const originalDashboardForDirectory = dashboard;
dashboard = async function(u) {
  const old = document.getElementById("studentDirectory");
  if (old) old.remove();
  await originalDashboardForDirectory(u);
  if (u.email?.toLowerCase() === TEACHER_EMAIL.toLowerCase()) {
    await showRegisteredStudents();
  }
};
const originalLogoutForDirectory = logout;
logout = async function() {
  document.getElementById("studentDirectory")?.remove();
  return originalLogoutForDirectory();
};

const previousRender = render;
render = function() {
  document.getElementById("contentManagement")?.remove();
  previousRender();
  if (!user || user.email?.toLowerCase() !== TEACHER_EMAIL.toLowerCase()) return;
  const area = document.createElement("section");
  area.className = "admin"; area.id = "contentManagement";
  const heading = document.createElement("h2");
  heading.textContent = "إدارة المحتوى — تعديل وحذف";
  area.append(heading);
  for (const x of items) {
    const card = document.createElement("article"); card.className = "card";
    const title = document.createElement("h3"); title.textContent = x.title;
    const info = document.createElement("p"); info.textContent = [x.subject,x.grade,x.system].filter(Boolean).join(" · ");
    const edit = document.createElement("button"); edit.className="btn gold"; edit.textContent="تعديل المحتوى";
    const del = document.createElement("button"); del.className="btn light"; del.textContent="حذف المحتوى";
    edit.onclick = () => {
      const form = document.createElement("form");
      const fields = {};
      for (const [key,label] of [["title","العنوان"],["description","الوصف"],["subject","المادة"],["grade","الصف"],["system","النظام"],["url","الرابط"]]) {
        const l=document.createElement("label"); l.textContent=label;
        let input;
        const options = key==="subject"?["التاريخ","الجغرافيا"]:key==="grade"?["كل الصفوف","أولى ثانوي","تانية ثانوي","تالتة ثانوي"]:key==="system"?["","عام","بكالوريا"]:null;
        if(options){input=document.createElement("select");for(const v of options){const o=document.createElement("option");o.value=v;o.textContent=v||"كل الأنظمة";input.append(o);}}
        else {input=document.createElement("input"); if(key==="url")input.type="url"; if(key==="title")input.required=true;}
        input.value=x[key]||""; fields[key]=input; l.append(input); form.append(l);
      }
      const save=document.createElement("button");save.className="btn";save.textContent="حفظ التعديل";save.type="submit";
      const cancel=document.createElement("button");cancel.type="button";cancel.className="btn light";cancel.textContent="إلغاء";cancel.onclick=()=>form.remove();
      form.append(save,cancel);card.append(form);edit.disabled=true;
      cancel.onclick=()=>{form.remove();edit.disabled=false;};
      form.onsubmit=async e=>{
        e.preventDefault();save.disabled=true;
        try{
          const patch={};for(const k of Object.keys(fields))patch[k]=fields[k].value.trim();
          if(!patch.system)patch.system=null;
          const {data,error}=await db.from("materials").update(patch).eq("id",x.id).select("id");
          if(error)throw error;if(!data?.length)throw new Error("لم يتم التعديل؛ راجعي صلاحيات قاعدة البيانات.");
          await load();
        }catch(err){alert(err.message);save.disabled=false;}
      };
    };
    del.onclick=async()=>{
      if(!confirm("هل تريد حذف هذا المحتوى من المنصة؟ لا يمكن التراجع."))return;
      del.disabled=true;
      try{
        const {data,error}=await db.from("materials").delete().eq("id",x.id).select("id");
        if(error)throw error;if(!data?.length)throw new Error("لم يتم الحذف؛ راجعي صلاحيات قاعدة البيانات.");
        await load();
      }catch(err){alert(err.message);del.disabled=false;}
    };
    card.append(title,info,edit,del);area.append(card);
  }
  $("materials").after(area);
};


// Student dashboard: category cards, as in the mobile preview.
const renderMaterialList = render;
let openCategory = null;
const categoryLabels = {lecture:"المحاضرات",map:"الخرائط",test:"الاختبارات",note:"المذكرات"};
const categoryDescriptions = {lecture:"المحاضرات التعليمية",map:"الخرائط التعليمية",test:"اختبر معلوماتك",note:"الملفات التعليمية"};
render = function() {
  if (!user || !profile) return;
  const teacher = user.email?.toLowerCase() === TEACHER_EMAIL.toLowerCase();
  document.getElementById("categoryHome")?.remove();
  if (teacher) { renderMaterialList(); return; }
  const tabs = $("tabs"), materials = $("materials");
  const heading = document.getElementById("categoryHeading");
  if (openCategory) {
    tabs.style.display = "none";
    if (heading) heading.remove();
    filter = openCategory;
    renderMaterialList();
    const back = document.createElement("button");
    back.id = "categoryHeading";
    back.className = "btn gold";
    back.textContent = "← رجوع للأقسام";
    back.onclick = () => {openCategory=null; filter="all"; render(); window.scrollTo(0,0);};
    materials.before(back);
    return;
  }
  if (heading) heading.remove();
  tabs.style.display = "none";
  materials.replaceChildren();
  const grid = document.createElement("div");
  grid.id = "categoryHome";
  grid.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:18px;margin:20px 0;";
  for (const type of Object.keys(categoryLabels)) {
    const card = document.createElement("article");
    card.className = "card";
    card.style.cssText = "text-align:center;padding:24px 16px;border-bottom:3px solid #b38a48;";
    const icon = document.createElement("div"); icon.textContent=icons[type]; icon.style.fontSize="32px";
    const title = document.createElement("h3"); title.textContent=categoryLabels[type];
    const desc = document.createElement("p"); desc.textContent=categoryDescriptions[type];
    const button = document.createElement("button"); button.className="btn full"; button.textContent="دخول";
    button.onclick=()=>{openCategory=type;render();window.scrollTo(0,0);};
    card.append(icon,title,desc,button); grid.append(card);
  }
  materials.append(grid);
};
const logoutCategory = logout;
logout = async function(){openCategory=null;filter="all";return logoutCategory();};

const dashboardBeforeLayout = dashboard;
dashboard = async function(u) {
  await dashboardBeforeLayout(u);
  const teacher = u.email?.toLowerCase() === TEACHER_EMAIL.toLowerCase();
  const dash = document.querySelector("#dashboard .dash");
  const logoutButton = dash.querySelector("button");
  if (!teacher) {
    dash.style.cssText += ";text-align:center;background:#f2e4d3;color:#503421;border-radius:16px;padding:24px 14px;";
    $("welcome").textContent = "أهلاً بك في GEOX";
    $("meta").textContent = "أهلاً يا " + profile.full_name + " | الصف الدراسي: " + profile.grade + (profile.system ? " | النظام: " + profile.system : "");
    if (logoutButton) {
      logoutButton.id = "studentLogout";
      $("dashboard").append(logoutButton);
      logoutButton.style.cssText += ";display:block;margin:24px auto;";
    }
  } else if (logoutButton && logoutButton.parentElement !== dash) {
    dash.append(logoutButton);
  }
};
