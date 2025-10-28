import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "expense_db",
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

app.get("/health", async (_req, res) => {
  try {
    const [rows] = await pool.query("SELECT 1 AS ok");
    res.json({ status: "ok", db: rows[0].ok === 1 });
  } catch (e) {
    res.status(500).json({ status: "error", error: e.message });
  }
});

app.get("/transactions", async (req, res) => {
  const { month, type, category } = req.query;
  const where = [];
  const args = [];
  if (month) { where.push("DATE_FORMAT(date, '%Y-%m') = ?"); args.push(month); }
  if (type) { where.push("type = ?"); args.push(type); }
  if (category) { where.push("category = ?"); args.push(category); }
  const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";
  const [rows] = await pool.query(
    `SELECT * FROM transactions ${whereSql} ORDER BY date DESC, id DESC`,
    args
  );
  res.json(rows);
});

app.get("/summary", async (req, res) => {
  const { month } = req.query;
  const where = [];
  const args = [];
  if (month) { where.push("DATE_FORMAT(date, '%Y-%m') = ?"); args.push(month); }
  const baseWhere = where.length ? "WHERE " + where.join(" AND ") : "";
  const [[incomeRow]] = await pool.query(
    `SELECT COALESCE(SUM(amount),0) AS income FROM transactions ${baseWhere} ${baseWhere ? "AND" : "WHERE"} type='income'`,
    args
  );
  const [[expenseRow]] = await pool.query(
    `SELECT COALESCE(SUM(amount),0) AS expense FROM transactions ${baseWhere} ${baseWhere ? "AND" : "WHERE"} type='expense'`,
    args
  );
  const [catRows] = await pool.query(
    `SELECT category, type, SUM(amount) total FROM transactions ${baseWhere} GROUP BY category, type ORDER BY total DESC`,
    args
  );
  const [dayRows] = await pool.query(
    `SELECT DATE_FORMAT(date, '%Y-%m-%d') as day,
            SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS income,
            SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expense
     FROM transactions ${baseWhere}
     GROUP BY day
     ORDER BY day`,
    args
  );
  res.json({
    month: month || null,
    income: Number(incomeRow.income || 0),
    expense: Number(expenseRow.expense || 0),
    balance: Number(incomeRow.income || 0) - Number(expenseRow.expense || 0),
    byCategory: catRows,
    byDay: dayRows
  });
});

app.post("/transactions", async (req, res) => {
  const { type, category, amount, date, note } = req.body;
  if (!type || !['income','expense'].includes(type)) return res.status(400).json({ message: "type must be 'income' or 'expense'" });
  if (!category || !date || amount == null) return res.status(400).json({ message: "category, amount, date are required" });
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt < 0) return res.status(400).json({ message: "amount must be >= 0" });
  const [r] = await pool.query(
    "INSERT INTO transactions (type, category, amount, date, note) VALUES (?, ?, ?, ?, ?)",
    [type, category, amt, date, note || null]
  );
  const [[row]] = await pool.query("SELECT * FROM transactions WHERE id = ?", [r.insertId]);
  res.status(201).json(row);
});

app.put("/transactions/:id", async (req, res) => {
  const { type, category, amount, date, note } = req.body;
  const fields = [];
  const args = [];
  if (type) { fields.push("type = ?"); args.push(type); }
  if (category) { fields.push("category = ?"); args.push(category); }
  if (amount != null) { fields.push("amount = ?"); args.push(Number(amount)); }
  if (date) { fields.push("date = ?"); args.push(date); }
  if (note !== undefined) { fields.push("note = ?"); args.push(note); }
  if (!fields.length) return res.status(400).json({ message: "No fields to update" });
  args.push(req.params.id);
  const [r] = await pool.query(
    `UPDATE transactions SET ${fields.join(", ")} WHERE id = ?`,
    args
  );
  if (r.affectedRows === 0) return res.status(404).json({ message: "Not found" });
  const [[row]] = await pool.query("SELECT * FROM transactions WHERE id = ?", [req.params.id]);
  res.json(row);
});

app.delete("/transactions/:id", async (req, res) => {
  const [r] = await pool.query("DELETE FROM transactions WHERE id = ?", [req.params.id]);
  if (r.affectedRows === 0) return res.status(404).json({ message: "Not found" });
  res.status(204).send();
});

app.get("/export", async (req, res) => {
  const { month } = req.query;
  const args = [];
  let where = "";
  if (month) { where = "WHERE DATE_FORMAT(date, '%Y-%m') = ?"; args.push(month); }
  const [rows] = await pool.query(`SELECT id, type, category, amount, date, note FROM transactions ${where} ORDER BY date, id`, args);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="transactions_${month || 'all'}.csv"`);
  const header = "id,type,category,amount,date,note\n";
  const body = rows.map(r => {
    const esc = (v) => {
      if (v == null) return "";
      const s = String(v).replaceAll('"', '""');
      return /[",\n]/.test(s) ? `"${s}"` : s;
    };
    const d = (r.date instanceof Date) ? r.date.toISOString().slice(0,10) : String(r.date);
    return [r.id, esc(r.type), esc(r.category), r.amount, d, esc(r.note)].join(",");
  }).join("\n");
  res.send(header + body + "\n");
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`Expense API listening on :${port}`));
