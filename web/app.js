"use strict";

const labels = {
  logout: ["Sign out", "تسجيل الخروج"], signin: ["Sign in", "تسجيل الدخول"],
  username: ["Username", "اسم المستخدم"], password: ["Password", "كلمة المرور"],
  report: ["Posted trial balance", "ميزان مراجعة القيود المرحّلة"],
  company: ["Company", "الشركة"], year: ["Fiscal year", "السنة المالية"],
  load: ["View report", "عرض التقرير"], account: ["Account", "الحساب"],
  name: ["Name", "الاسم"], currency: ["Currency", "العملة"],
  opening: ["Opening", "أول المدة"], debit: ["Debit", "مدين"],
  credit: ["Credit", "دائن"], closing: ["Closing", "آخر المدة"],
  noCompany: ["No company is available for this account.", "لا توجد شركة متاحة لهذا المستخدم."],
  noRows: ["No posted entries in this fiscal year.", "لا توجد قيود مرحّلة في هذه السنة."],
  loading: ["Loading…", "جارٍ التحميل…"],
  failure: ["The request failed.", "تعذّر إكمال الطلب."],
  expired: ["Sign in again to continue.", "سجّل الدخول مجدداً للمتابعة."],
};
const byId = (id) => document.getElementById(id);
const company = byId("company");
const year = byId("year");
const filters = byId("filters");
const report = byId("report");
const rows = report.querySelector("tbody");
let token = "";
let companies = [];
let language = 0;
let reportRequest = 0;
let statusKey = "";
let statusDetail = "";

function status(key = "", detail = "") {
  statusKey = key;
  statusDetail = detail;
  byId("status").textContent = detail || (key ? labels[key][language] : "");
}

function setLanguage(value) {
  language = value;
  document.documentElement.lang = value ? "ar" : "en";
  document.documentElement.dir = value ? "rtl" : "ltr";
  byId("language").textContent = value ? "English" : "العربية";
  for (const element of document.querySelectorAll("[data-label]")) {
    element.textContent = labels[element.dataset.label][value];
  }
  status(statusKey, statusDetail);
}

function clearReport() {
  reportRequest += 1;
  rows.replaceChildren();
  report.hidden = true;
}

function signedOut() {
  token = "";
  companies = [];
  clearReport();
  company.replaceChildren();
  year.replaceChildren();
  byId("workspace").hidden = true;
  byId("logout").hidden = true;
  byId("signin").hidden = false;
}

async function api(path, options = {}) {
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", "Bearer " + token);
  if (options.body) headers.set("Content-Type", "application/json");
  const response = await fetch(path, { ...options, headers, cache: "no-store" });
  if (response.status === 401 && token) {
    signedOut();
    throw new Error(labels.expired[language]);
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || labels.failure[language]);
  return data;
}

function updateYears() {
  clearReport();
  const current = companies.find((item) => item.id === company.value);
  const years = [...(current?.years || [])].sort((a, b) => b.year - a.year);
  year.replaceChildren(...years.map((item) => new Option(item.year, item.year)));
  filters.querySelector("button").disabled = !year.value;
}

byId("language").addEventListener("click", () => setLanguage(1 - language));
company.addEventListener("change", () => { updateYears(); status(); });
year.addEventListener("change", () => { clearReport(); status(); });

byId("login").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector("button");
  submit.disabled = true;
  status("loading");
  try {
    const session = await api("/api/login", {
      method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    token = session.token;
    companies = (await api("/api/companies")).items;
    company.replaceChildren(...companies.map((item) => new Option(item.name, item.id)));
    updateYears();
    byId("signin").hidden = true;
    byId("workspace").hidden = false;
    byId("logout").hidden = false;
    status(companies.length ? "" : "noCompany");
  } catch (error) {
    signedOut();
    status("", error.message);
  } finally {
    form.elements.password.value = "";
    submit.disabled = false;
  }
});

byId("logout").addEventListener("click", async () => {
  try {
    await api("/api/logout", { method: "POST" });
    signedOut();
    status();
  } catch (error) {
    signedOut();
    status("", error.message);
  }
});

filters.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearReport();
  const request = reportRequest;
  status("loading");
  try {
    const data = await api("/api/trial-balance", {
      headers: { "X-Company-ID": company.value, "X-Fiscal-Year": year.value },
    });
    if (request !== reportRequest) return;
    const result = document.createDocumentFragment();
    for (const item of data.items) {
      const row = document.createElement("tr");
      for (const key of ["code", "name_en", "currency", "opening", "debit", "credit", "closing_balance"]) {
        const cell = row.insertCell();
        cell.textContent = item[key] ?? "";
      }
      result.append(row);
    }
    rows.append(result);
    report.hidden = !data.items.length;
    status(data.items.length ? "" : "noRows");
  } catch (error) {
    if (request === reportRequest || !token) status("", error.message);
  }
});
