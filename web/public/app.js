const API = location.origin.replace(":3001", ":5001");
document.getElementById("apiBase").textContent = API;

const tbody = document.getElementById("tbody");
const tpl = document.getElementById("row-tpl");
const monthInput = document.getElementById("month");
const btnFilter = document.getElementById("btnFilter");
const btnClear = document.getElementById("btnClear");
const exportLink = document.getElementById("exportLink");

const sumIncome = document.getElementById("sumIncome");
const sumExpense = document.getElementById("sumExpense");
const sumBalance = document.getElementById("sumBalance");

const ctx = document.getElementById("chart").getContext("2d");
let chart;

function format(n){ return Number(n).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

async function fetchSummary(month){
  const url = new URL(API + "/summary");
  if (month) url.searchParams.set("month", month);
  const res = await fetch(url);
  return res.json();
}

async function fetchTransactions(month){
  const url = new URL(API + "/transactions");
  if (month) url.searchParams.set("month", month);
  const res = await fetch(url);
  return res.json();
}

function updateExportLink(month){
  const url = new URL(API + "/export");
  if (month) url.searchParams.set("month", month);
  exportLink.href = url.toString();
}

async function refresh(){
  const m = monthInput.value || null;
  updateExportLink(m);
  const [summary, rows] = await Promise.all([fetchSummary(m), fetchTransactions(m)]);

  sumIncome.textContent = format(summary.income);
  sumExpense.textContent = format(summary.expense);
  sumBalance.textContent = format(summary.balance);

  tbody.innerHTML = "";
  for(const r of rows){
    const node = tpl.content.cloneNode(true);
    node.querySelector('[data-field="date"]').textContent = (r.date || '').substring(0,10);
    node.querySelector('[data-field="type"]').textContent = r.type === 'income' ? 'รายรับ' : 'รายจ่าย';
    node.querySelector('[data-field="category"]').textContent = r.category;
    node.querySelector('[data-field="amount"]').textContent = format(r.amount);
    node.querySelector('[data-field="note"]').textContent = r.note || '';

    node.querySelector('[data-act="del"]').addEventListener("click", async () => {
      if(!confirm("ลบรายการนี้?")) return;
      await fetch(`${API}/transactions/${r.id}`, { method: "DELETE" });
      refresh();
    });
    node.querySelector('[data-act="edit"]').addEventListener("click", async () => {
      const newAmount = prompt("ปรับจำนวนเงิน:", r.amount);
      if(newAmount == null) return;
      await fetch(`${API}/transactions/${r.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(newAmount) })
      });
      refresh();
    });

    tbody.appendChild(node);
  }

  const labels = (summary.byDay || []).map(d => d.day);
  const income = (summary.byDay || []).map(d => d.income);
  const expense = (summary.byDay || []).map(d => d.expense);

  if(chart) chart.destroy();
  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "รายรับ", data: income },
        { label: "รายจ่าย", data: expense }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

document.getElementById("formCreate").addEventListener("submit", async (e) => {
  e.preventDefault();
  const type = document.getElementById("type").value;
  const category = document.getElementById("category").value.trim();
  const amount = Number(document.getElementById("amount").value);
  const date = document.getElementById("date").value || new Date().toISOString().slice(0,10);
  const note = document.getElementById("note").value.trim();
  if(!category || !Number.isFinite(amount)) return alert("กรอกหมวดหมู่และจำนวนเงินให้ถูกต้อง");

  await fetch(`${API}/transactions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, category, amount, date, note })
  });

  e.target.reset();
  refresh();
});

btnFilter.addEventListener("click", () => refresh());
btnClear.addEventListener("click", () => { monthInput.value = ""; refresh(); });

refresh();
