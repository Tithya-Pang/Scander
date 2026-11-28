import express from 'express';
import { adminSupabase } from '../config/supabase.js';
import { authenticate, authorize } from '../middleware/auth.js';
const router = express.Router();
const fields = 'accept_orders,enforce_hours,opens_at,closes_at,tax_rate,display_currency,khr_per_usd';
const staffFields = 'staff_id,full_name,role,is_active';
const wrap = fn => async (req,res) => { try { await fn(req,res); } catch (error) { console.error('Settings operation failed', error.code || error.name); res.status(500).json({message:'Settings operation failed. Check server logs.'}); } };
router.use(['/business','/staff'], authenticate, authorize('ADMIN'));
router.get('/business', wrap(async (req,res) => {
  const {data,error} = await adminSupabase.from('restaurant').select(fields).eq('restaurant_id',req.user.restaurant_id).single();
  if(error) throw error; res.json({data});
}));
router.patch('/business', wrap(async (req,res) => {
  const {accept_orders,enforce_hours,opens_at,closes_at,tax_rate,display_currency,khr_per_usd} = req.body || {};
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if(typeof accept_orders !== 'boolean' || typeof enforce_hours !== 'boolean' || typeof opens_at !== 'string' || typeof closes_at !== 'string' || !time.test(opens_at) || !time.test(closes_at) || (enforce_hours && opens_at===closes_at) || typeof tax_rate !== 'number' || !Number.isFinite(tax_rate) || tax_rate<0 || tax_rate>100 || !['USD','KHR'].includes(display_currency) || !Number.isInteger(khr_per_usd) || khr_per_usd<1 || khr_per_usd>100000) return res.status(400).json({message:'Invalid business settings.'});
  const {data,error}=await adminSupabase.from('restaurant').update({accept_orders,enforce_hours,opens_at,closes_at,tax_rate,display_currency,khr_per_usd}).eq('restaurant_id',req.user.restaurant_id).select(fields).single();
  if(error) throw error; res.json({data});
}));
router.get('/staff', wrap(async(req,res)=>{
  const {data,error}=await adminSupabase.from('staff').select(staffFields).eq('restaurant_id',req.user.restaurant_id).order('full_name');
  if(error) throw error; res.json({data});
}));
router.post('/staff', wrap(async(req,res)=>{
  const {full_name,email,password}=req.body || {};
  if(typeof full_name!=='string'||!full_name.trim()||full_name.trim().length>100||typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email.trim())||typeof password!=='string'||password.length<12||password.length>128) return res.status(400).json({message:'Enter a name, valid email and password of 12–128 characters.'});
  const {data,error}=await adminSupabase.auth.admin.createUser({email:email.trim(),password,email_confirm:true});
  if(error || !data?.user) return res.status(400).json({message:'Could not create account. Check email uniqueness and password policy.'});
  const result=await adminSupabase.from('staff').insert({staff_id:data.user.id,restaurant_id:req.user.restaurant_id,full_name:full_name.trim(),role:'KITCHEN_STAFF',is_active:true}).select(staffFields).single();
  if(result.error){ const cleanup=await adminSupabase.auth.admin.deleteUser(data.user.id); if(cleanup.error) console.error('Orphan auth account requires administrator cleanup',data.user.id); throw result.error; }
  res.status(201).json({data:result.data});
}));
router.patch('/staff/:id',wrap(async(req,res)=>{
  const {full_name,is_active}=req.body||{};
  if(typeof full_name!=='string'||!full_name.trim()||full_name.trim().length>100||typeof is_active!=='boolean'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.params.id)) return res.status(400).json({message:'Invalid staff information.'});
  const {data,error}=await adminSupabase.from('staff').update({full_name:full_name.trim(),is_active}).eq('staff_id',req.params.id).eq('restaurant_id',req.user.restaurant_id).eq('role','KITCHEN_STAFF').select(staffFields).maybeSingle();
  if(error) throw error; if(!data) return res.status(404).json({message:'Editable kitchen account not found.'}); res.json({data});
}));
export default router;
