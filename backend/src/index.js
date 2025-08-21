import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import recipesRouter from './routes/recipes.js';
dotenv.config();
const app = express();
const PORT = process.env.PORT || 4000;
app.use(cors());
app.use(express.json());
app.get('/api/health', (req, res) => res.json({status: 'ok'}));
app.use('/api', recipesRouter);
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({error: 'Internal Server Error'});
});
app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});
