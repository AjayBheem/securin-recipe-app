import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Box, Button, Drawer, TextField, Select, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Typography, Pagination } from '@mui/material';
const API = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api';
function DetailsDrawer({ open, recipe, onClose }) {
  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: 420, p: 2 }} role="presentation">
        {!recipe ? <Typography>No details</Typography> : (
          <>
            <Typography variant="h6">{recipe.title}</Typography>
            <Typography variant="subtitle2">{recipe.cuisine}</Typography>
            <Typography sx={{ mt:1 }}><b>Rating:</b> {recipe.rating ?? '-'}</Typography>
            <Typography><b>Total Time:</b> {recipe.total_time ?? '-'}</Typography>
            <Typography sx={{ mt:1, whiteSpace:'pre-wrap' }}>{recipe.description}</Typography>
            <Typography variant="h6" sx={{ mt:2 }}>Nutrients</Typography>
            <TableContainer component={Paper} sx={{ mt:1 }}>
              <Table size="small">
                <TableBody>
                  {recipe.nutrients && Object.entries(recipe.nutrients).map(([k,v]) => (
                    <TableRow key={k}><TableCell>{k}</TableCell><TableCell>{String(v)}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Button sx={{ mt:2 }} onClick={onClose}>Close</Button>
          </>
        )}
      </Box>
    </Drawer>
  );
}
export default function App() {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [rating, setRating] = useState('');
  const [totalTime, setTotalTime] = useState('');
  const [calories, setCalories] = useState('');
  async function list() {
    const res = await axios.get(`${API}/recipes`, { params: { page, limit } });
    setRows(res.data.data); setTotal(res.data.total);
  }
  async function search() {
    const params = { page, limit };
    if (title) params.title = title;
    if (cuisine) params.cuisine = cuisine;
    if (rating) params.rating = rating;
    if (totalTime) params.total_time = totalTime;
    if (calories) params.calories = calories;
    const res = await axios.get(`${API}/recipes/search`, { params });
    setRows(res.data.data); setTotal(res.data.total);
  }
  useEffect(() => { list() }, []);
  return (
    <Box sx={{ maxWidth:1100, mx:'auto', p:2 }}>
      <Typography variant="h4" sx={{ mb:2 }}>Recipes</Typography>
      <Box sx={{ display:'flex', gap:1, flexWrap:'wrap', mb:2 }}>
        <TextField size="small" label="Title contains" value={title} onChange={e=>setTitle(e.target.value)} />
        <TextField size="small" label="Cuisine (exact)" value={cuisine} onChange={e=>setCuisine(e.target.value)} />
        <TextField size="small" label="Rating (>=4.5)" value={rating} onChange={e=>setRating(e.target.value)} />
        <TextField size="small" label="Total Time (<=60)" value={totalTime} onChange={e=>setTotalTime(e.target.value)} />
        <TextField size="small" label="Calories (<=400)" value={calories} onChange={e=>setCalories(e.target.value)} />
        <Button variant="contained" onClick={()=>{ setPage(1); search(); }}>Search</Button>
        <Button onClick={()=>{ setTitle(''); setCuisine(''); setRating(''); setTotalTime(''); setCalories(''); setPage(1); list(); }}>Clear</Button>
        <Select size="small" value={limit} onChange={e=>setLimit(Number(e.target.value))}>
          {[15,20,30,40,50].map(n => <MenuItem key={n} value={n}>{n} / page</MenuItem>)}
        </Select>
      </Box>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Title</TableCell><TableCell>Cuisine</TableCell><TableCell>Rating</TableCell><TableCell>Total Time</TableCell><TableCell>Serves</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && <TableRow><TableCell colSpan={5}>No results</TableCell></TableRow>}
            {rows.map(r => (
              <TableRow key={r.id} hover onClick={()=>{ setSelected(r); setOpen(true); }} sx={{ cursor:'pointer' }}>
                <TableCell title={r.title}>{r.title?.length>42? r.title.slice(0,42)+'…': r.title}</TableCell>
                <TableCell>{r.cuisine}</TableCell>
                <TableCell>{r.rating ?? '-'}</TableCell>
                <TableCell>{r.total_time ?? '-'}</TableCell>
                <TableCell>{r.serves ?? '-'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mt:2 }}>
        <Typography>Total: {total}</Typography>
        <Pagination count={Math.max(1, Math.ceil(total/limit))} page={page} onChange={(e,v)=>{ setPage(v); (title||cuisine||rating||totalTime||calories)?search():list(); }} />
      </Box>
      <DetailsDrawer open={open} recipe={selected} onClose={()=>{ setOpen(false); setSelected(null); }} />
    </Box>
  );
}
