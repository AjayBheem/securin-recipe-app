import fs from 'fs';
import path from 'path';
import pkg from 'pg';
const { Pool } = pkg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/recipes_db', ssl: process.env.PGSSL === 'require' ? { rejectUnauthorized: false } : false });
async function run() {
  try {
    const file = process.argv[2] || path.join(process.cwd(), 'US_recipes.json');
    if (!fs.existsSync(file)) { console.error('File not found:', file); process.exit(2); }
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    const recipes = Array.isArray(raw) ? raw : Object.values(raw);
    console.log(`Found ${recipes.length} recipes.`);
    await pool.query(`CREATE TABLE IF NOT EXISTS staging_recipes (cuisine TEXT, title TEXT, rating TEXT, prep_time TEXT, cook_time TEXT, total_time TEXT, description TEXT, nutrients JSONB, serves TEXT);`);
    await pool.query('TRUNCATE staging_recipes;');
    const batchSize = 200;
    for (let i=0;i<recipes.length;i+=batchSize) {
      const batch = recipes.slice(i,i+batchSize);
      const values=[]; const params=[]; let idx=1;
      for (const r of batch) {
        values.push(`($${idx++},$${idx++},$${idx++},$${idx++},$${idx++},$${idx++},$${idx++},$${idx++},$${idx++})`);
        params.push(r.cuisine||null); params.push(r.title||null); params.push(r.rating===undefined?null:String(r.rating));
        params.push(r.prep_time===undefined?null:String(r.prep_time)); params.push(r.cook_time===undefined?null:String(r.cook_time));
        params.push(r.total_time===undefined?null:String(r.total_time)); params.push(r.description||null);
        params.push(r.nutrients?JSON.stringify(r.nutrients):null); params.push(r.serves||null);
      }
      const sql = `INSERT INTO staging_recipes (cuisine,title,rating,prep_time,cook_time,total_time,description,nutrients,serves) VALUES ${values.join(',')};`;
      await pool.query(sql, params);
    }
    await pool.query(`INSERT INTO recipes (cuisine, title, rating, prep_time, cook_time, total_time, description, nutrients, serves)
      SELECT cuisine, title, NULLIF(rating,'NaN')::REAL, NULLIF(prep_time,'NaN')::INT, NULLIF(cook_time,'NaN')::INT, NULLIF(total_time,'NaN')::INT, description, nutrients, serves FROM staging_recipes;`);
    console.log('Import complete.');
    process.exit(0);
  } catch (err) { console.error(err); process.exit(1); } finally { await pool.end(); }
}
run();
