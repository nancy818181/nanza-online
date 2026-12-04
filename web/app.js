"use strict";

const labels = {
  logout: ["Sign out", "تسجيل الخروج"], signin: ["Sign in", "تسجيل الدخول"],
  username: ["Username", "اسم المستخدم"], password: ["Password", "كلمة المرور"],
  workspace: ["Accounting workspace", "مساحة العمل المحاسبية"],
  newCompany: ["New company", "شركة جديدة"], create: ["Create company", "إنشاء الشركة"],
  screen: ["Screen", "الشاشة"], accounts: ["Chart of accounts", "دليل الحسابات"],
  sales: ["Sales invoices", "فواتير المبيعات"], purchases: ["Purchase invoices", "فواتير المشتريات"],
  number: ["Number", "الرقم"], date: ["Date", "التاريخ"], party: ["Customer / supplier", "العميل / المورّد"],
  total: ["Total", "الإجمالي"], vat: ["VAT", "الضريبة"], state: ["Status", "الحالة"],
  posted: ["Posted", "مرحّلة"], draft: ["Draft", "مسودة"], review: ["In review", "قيد المراجعة"],
  cancelled: ["Cancelled", "ملغاة"], deleted: ["Deleted", "محذوفة"], void: ["Void", "باطلة"],
  report: ["Posted trial balance", "ميزان مراجعة القيود المرحّلة"],
  company: ["Company", "الشركة"], year: ["Fiscal year", "السنة المالية"],
  load: ["Open", "عرض"], account: ["Account", "الحساب"],
  name: ["Name", "الاسم"], currency: ["Currency", "العملة"],
  opening: ["Opening", "أول المدة"], debit: ["Debit", "مدين"],
  credit: ["Credit", "دائن"], closing: ["Closing", "آخر المدة"],
  noCompany: ["No company is available for this account.", "لا توجد شركة متاحة لهذا المستخدم."],
  noRows: ["No records to display.", "لا توجد سجلات للعرض."],
  loading: ["Loading…", "جارٍ التحميل…"],
  failure: ["The request failed.", "تعذّر إكمال الطلب."],
  expired: ["Sign in again to continue.", "سجّل الدخول مجدداً للمتابعة."],
};
const invoiceColumns = [
  ["number", "invoice_number"], ["date", "invoice_date"], ["party", "party_name"],
  ["currency", "currency"], ["vat", "vat", true], ["total", "total", true], ["state", "status"],
];
const screens = {
  report: { path: "/api/trial-balance", columns: [
    ["account", "code"], ["name", "name_en"], ["currency", "currency"],
    ["opening", "opening", true], ["debit", "debit", true], ["credit", "credit", true],
    ["closing", "closing_balance", true],
  ] },
  accounts: { path: "/api/accounts", columns: [["account", "code"], ["name", "name_en"]] },
  sales: { path: "/api/invoices?kind=sale", columns: invoiceColumns },
  purchases: { path: "/api/invoices?kind=purchase", columns: invoiceColumns },
};
const byId = (id) => document.getElementById(id);
const company = byId("company");
const year = byId("year");
const screen = byId("screen");
const filters = byId("filters");
const report = byId("report");
const rows = report.querySelector("tbody");
let token = "";
let companies = [];
let language = 0;
let reportRequest = 0;
let displayed = [];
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
  if (!report.hidden) renderTable();
  status(statusKey, statusDetail);
}

function clearReport() {
  reportRequest += 1;
  displayed = [];
  rows.replaceChildren();
  report.hidden = true;
}

function signedOut() {
  token = "";
  companies = [];
  byId("setup").hidden = true;
  byId("setup").open = false;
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
screen.addEventListener("change", () => { clearReport(); status(); });

async function refreshCompanies(selected) {
  companies = (await api("/api/companies")).items;
  company.replaceChildren(...companies.map((item) => new Option(item.name, item.id)));
  if (selected && companies.some((item) => item.id === selected)) company.value = selected;
  updateYears();
}

byId("create-company").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button");
  button.disabled = true;
  status("loading");
  try {
    const data = Object.fromEntries(new FormData(form));
    const result = await api("/api/companies", { method: "POST", body: JSON.stringify(data) });
    await refreshCompanies(result.company.id);
    form.reset();
    byId("setup").open = false;
    status();
  } catch (error) {
    status("", error.message);
  } finally {
    button.disabled = false;
  }
});
byId("create-company").elements.year.defaultValue = new Date().getFullYear();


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
    await refreshCompanies();
    byId("setup").hidden = session.role !== "admin";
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

function renderTable() {
  const { columns } = screens[screen.value];
  byId("table-title").textContent = labels[screen.value][language];
  const heading = report.querySelector("thead tr");
  heading.replaceChildren(...columns.map(([label]) => {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = labels[label][language];
    return cell;
  }));
  const result = document.createDocumentFragment();
  for (const item of displayed) {
    const row = document.createElement("tr");
    for (const [label, key, amount] of columns) {
      const cell = row.insertCell();
      const value = key === "name_en" && language && item.name_ar ? item.name_ar : item[key];
      cell.textContent = label === "state" && Object.hasOwn(labels, value) ? labels[value][language] : value ?? "";
      if (amount) cell.classList.add("amount");
    }
    result.append(row);
  }
  rows.replaceChildren(result);
}

filters.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearReport();
  const request = reportRequest;
  status("loading");
  try {
    const data = await api(screens[screen.value].path, {
      headers: { "X-Company-ID": company.value, "X-Fiscal-Year": year.value },
    });
    if (request !== reportRequest) return;
    displayed = data.items;
    renderTable();
    report.hidden = !displayed.length;
    status(displayed.length ? "" : "noRows");
  } catch (error) {
    if (request === reportRequest || !token) status("", error.message);
  }
});
