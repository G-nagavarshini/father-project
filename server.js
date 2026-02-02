const express = require("express");
const db = require("./db");
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

function getMonthName(dateStr) {
  const d = new Date(dateStr);
  const month = d.toLocaleString("en-US", { month: "short" });
  const year = d.getFullYear();
  return `${month}-${year}`; // ex: Jan-2026
}

// ✅ Add Expense
app.post("/api/expense", (req, res) => {
  const { date, category, amount, note } = req.body;
  const sql = "INSERT INTO expenses (date, category, amount, note) VALUES (?, ?, ?, ?)";
  db.query(sql, [date, category, amount, note], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Expense added" });
  });
});

// ✅ Add Income
app.post("/api/income", (req, res) => {
  const { month, amount, source } = req.body;
  const sql = "INSERT INTO income (month, amount, source) VALUES (?, ?, ?)";
  db.query(sql, [month, amount, source], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Income added" });
  });
});

// ✅ Set Budget
app.post("/api/budget", (req, res) => {
  const { month, limit_amount } = req.body;
  const sql = "INSERT INTO budget (month, limit_amount) VALUES (?, ?)";
  db.query(sql, [month, limit_amount], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Budget set" });
  });
});

// ✅ Dashboard Summary
app.get("/api/dashboard", (req, res) => {
  const month = req.query.month;

  const incomeSql = "SELECT IFNULL(SUM(amount),0) AS totalIncome FROM income WHERE month=?";
  const expenseSql = `
    SELECT IFNULL(SUM(amount),0) AS totalExpense 
    FROM expenses 
    WHERE DATE_FORMAT(date, '%b-%Y') = ?
  `;
  const topCategorySql = `
    SELECT category, SUM(amount) AS total 
    FROM expenses 
    WHERE DATE_FORMAT(date, '%b-%Y') = ?
    GROUP BY category
    ORDER BY total DESC
    LIMIT 1
  `;
  const budgetSql = "SELECT limit_amount FROM budget WHERE month=? ORDER BY id DESC LIMIT 1";

  db.query(incomeSql, [month], (err, incomeResult) => {
    if (err) return res.status(500).json({ error: err.message });

    db.query(expenseSql, [month], (err2, expenseResult) => {
      if (err2) return res.status(500).json({ error: err2.message });

      db.query(topCategorySql, [month], (err3, topResult) => {
        if (err3) return res.status(500).json({ error: err3.message });

        db.query(budgetSql, [month], (err4, budgetResult) => {
          if (err4) return res.status(500).json({ error: err4.message });

          const totalIncome = incomeResult[0].totalIncome;
          const totalExpense = expenseResult[0].totalExpense;
          const savings = totalIncome - totalExpense;
          const topCategory = topResult.length ? topResult[0].category : "None";
          const topAmount = topResult.length ? topResult[0].total : 0;
          const budgetLimit = budgetResult.length ? budgetResult[0].limit_amount : 0;
          const overBudget = budgetLimit > 0 ? totalExpense - budgetLimit : 0;

          res.json({
            totalIncome,
            totalExpense,
            savings,
            topCategory,
            topAmount,
            budgetLimit,
            overBudget: overBudget > 0 ? overBudget : 0
          });
        });
      });
    });
  });
});

// ✅ Recent Expenses
app.get("/api/recent-expenses", (req, res) => {
  const sql = "SELECT * FROM expenses ORDER BY date DESC LIMIT 5";
  db.query(sql, (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(result);
  });
});

// ✅ Category Summary
app.get("/api/category-summary", (req, res) => {
  const month = req.query.month;
  const sql = `
    SELECT category, SUM(amount) AS total
    FROM expenses
    WHERE DATE_FORMAT(date, '%b-%Y') = ?
    GROUP BY category
    ORDER BY total DESC
    LIMIT 4
  `;
  db.query(sql, [month], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(result);
  });
});

app.listen(3000, () => console.log("🚀 Server running at http://localhost:3000"));
