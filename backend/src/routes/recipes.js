import express from 'express';
import pool from '../db.js';
const router = express.Router();
router.get('/recipes', async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '10', 10), 100);
    const offset = (page - 1) * limit;
    const listQuery = `SELECT * FROM recipes ORDER BY rating DESC NULLS LAST, id LIMIT $1 OFFSET $2`;
    const totalQuery = `SELECT COUNT(*)::int AS count FROM recipes`;
    const [list, total] = await Promise.all([ pool.query(listQuery, [limit, offset]), pool.query(totalQuery) ]);
    res.json({ page, limit, total: total.rows[0].count, data: list.rows });
  } catch (e) { next(e); }
});
function parseComparator(input) {
  if (!input) return null;
  const m = String(input).trim().match(/^(<=|>=|=|<|>){0,1}\s*([0-9]+(?:\.[0-9]+)?)$/);
  if (!m) return null;
  const op = m[1] || '=';
  const val = Number(m[2]);
  return { op, val };
}
router.get('/recipes/search', async (req, res, next) => {
  try {
    const { title, cuisine, rating, total_time, calories } = req.query;
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '10', 10), 100);
    const offset = (page - 1) * limit;
    const where = []; const params = []; let idx = 1;
    if (title) { where.push(`LOWER(title) LIKE '%' || LOWER($${idx++}) || '%'`); params.push(title); }
    if (cuisine) { where.push(`cuisine = $${idx++}`); params.push(cuisine); }
    const ratingCmp = parseComparator(rating);
    if (ratingCmp) { where.push(`rating ${ratingCmp.op} $${idx++}`); params.push(ratingCmp.val); }
    const timeCmp = parseComparator(total_time);
    if (timeCmp) { where.push(`total_time ${timeCmp.op} $${idx++}`); params.push(timeCmp.val); }
    const calCmp = parseComparator(calories);
    if (calCmp) { where.push(`calories_num ${calCmp.op} $${idx++}`); params.push(calCmp.val); }
    const whereSql = where.length ? ('WHERE ' + where.join(' AND ')) : '';
    const baseSql = `SELECT * FROM recipe_search_v ${whereSql} ORDER BY rating DESC NULLS LAST, id LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(limit, offset);
    const totalSql = `SELECT COUNT(*)::int AS count FROM recipe_search_v ${whereSql}`;
    const [list, total] = await Promise.all([ pool.query(baseSql, params), pool.query(totalSql, params.slice(0, params.length - 2)) ]);
    res.json({ page, limit, total: total.rows[0].count, data: list.rows });
  } catch (e) { next(e); }
});
export default router;
