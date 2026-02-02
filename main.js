// ---------- Helpers ----------
function scrollToSection(id) {
  document.getElementById(id).scrollIntoView({ behavior: "smooth" });
}

function formatINR(num) {
  return "₹ " + Number(num || 0).toLocaleString("en-IN");
}

// ---------- Month Dropdown ----------
function fillMonths() {
  const select = document.getElementById("monthSelect");
  select.innerHTML = "";

  const now = new Date();

  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = d.toLocaleString("en-US", { month: "short" });
    const year = d.getFullYear();
    const value = `${month}-${year}`;

    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = value;
    select.appendChild(opt);
  }

  // Set default month in forms
  document.getElementById("incomeMonth").value = select.value;
  document.getElementById("budgetMonth").value = select.value;
}

// ---------- Load Dashboard ----------
async function loadDashboard() {
  const month = document.getElementById("monthSelect").value;

  // Update month in forms
  document.getElementById("incomeMonth").value = month;
  document.getElementById("budgetMonth").value = month;

  try {
    // Dashboard summary
    const res = await fetch(`/api/dashboard?month=${encodeURIComponent(month)}`);
    const data = await res.json();

    document.getElementById("incomeCard").innerText = formatINR(data.totalIncome);
    document.getElementById("expenseCard").innerText = formatINR(data.totalExpense);
    document.getElementById("savingsCard").innerText = formatINR(data.savings);
    document.getElementById("topCategory").innerText = data.topCategory || "None";
    document.getElementById("topAmount").innerText = formatINR(data.topAmount);

    // Budget Alert
    const alertBox = document.getElementById("budgetAlertBox");
    if (data.overBudget && data.overBudget > 0) {
      alertBox.style.display = "block";
      document.getElementById("overBudgetText").innerText = formatINR(data.overBudget);
    } else {
      alertBox.style.display = "none";
    }

    // Category Summary
    const catRes = await fetch(`/api/category-summary?month=${encodeURIComponent(month)}`);
    const cats = await catRes.json();

    const catBox = document.getElementById("categoryCards");
    catBox.innerHTML = "";

    if (!cats || cats.length === 0) {
      catBox.innerHTML = `<div class="catCard">No data</div>`;
    } else {
      cats.forEach((c) => {
        const div = document.createElement("div");
        div.className = "catCard";
        div.innerHTML = `${c.category}<br>${formatINR(c.total)}`;
        catBox.appendChild(div);
      });
    }

    // Recent Expenses
    const recRes = await fetch("/api/recent-expenses");
    const rec = await recRes.json();

    const tbody = document.getElementById("recentExpenses");
    tbody.innerHTML = "";

    if (!rec || rec.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4">No expenses yet</td></tr>`;
    } else {
      rec.forEach((r) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${String(r.date).split("T")[0]}</td>
          <td>${r.category}</td>
          <td><b>${formatINR(r.amount)}</b></td>
          <td>${r.note || "-"}</td>
        `;
        tbody.appendChild(tr);
      });
    }
  } catch (err) {
    console.log("❌ Dashboard Load Error:", err);
  }
}

// ---------- Add Expense ----------
document.getElementById("expenseForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(e.target);
  const body = Object.fromEntries(formData.entries());

  // Convert amount to number
  body.amount = Number(body.amount);

  try {
    const res = await fetch("/api/expense", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok) {
      alert("❌ Expense not added: " + (data.error || "Unknown error"));
      return;
    }

    alert("✅ Expense Added Successfully!");
    e.target.reset();
    loadDashboard();
  } catch (err) {
    console.log("❌ Expense Insert Error:", err);
    alert("❌ Server error while adding expense!");
  }
});

// ---------- Add Income ----------
document.getElementById("incomeForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(e.target);
  const body = Object.fromEntries(formData.entries());

  // Convert amount to number
  body.amount = Number(body.amount);

  // If source empty, set default
  if (!body.source || body.source.trim() === "") body.source = "Salary";

  try {
    const res = await fetch("/api/income", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok) {
      alert("❌ Income not added: " + (data.error || "Unknown error"));
      return;
    }

    alert("✅ Income Added Successfully!");
    e.target.reset();
    loadDashboard();
  } catch (err) {
    console.log("❌ Income Insert Error:", err);
    alert("❌ Server error while adding income!");
  }
});

// ---------- Set Budget ----------
document.getElementById("budgetForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(e.target);
  const body = Object.fromEntries(formData.entries());

  // Convert limit to number
  body.limit_amount = Number(body.limit_amount);

  try {
    const res = await fetch("/api/budget", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok) {
      alert("❌ Budget not set: " + (data.error || "Unknown error"));
      return;
    }

    alert("✅ Budget Set Successfully!");
    e.target.reset();
    loadDashboard();
  } catch (err) {
    console.log("❌ Budget Insert Error:", err);
    alert("❌ Server error while setting budget!");
  }
});

// ---------- Month Change ----------
document.getElementById("monthSelect").addEventListener("change", loadDashboard);

// ---------- Init ----------
fillMonths();
loadDashboard();


