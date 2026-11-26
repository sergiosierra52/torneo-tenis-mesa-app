/*
  Crea (o restablece) el administrador principal.

  Uso:
    npm run create-admin
    ADMIN_USERNAME=admin ADMIN_PASSWORD='MiClaveSegura1*' ADMIN_EMAIL=yo@correo.com npm run create-admin

  Si el usuario ya existe: restablece su contraseña, lo activa, le devuelve el
  rol "administrador" y quita cualquier bloqueo.
*/
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { supabaseAdmin } from '../config/supabase.js';

dotenv.config();

const username = (process.env.ADMIN_USERNAME || 'admin').toLowerCase();
const password = process.env.ADMIN_PASSWORD || 'admin123*';
const email = (process.env.ADMIN_EMAIL || 'admin@torneo.local').toLowerCase();

if (password.length < 8) { console.error('La contraseña debe tener al menos 8 caracteres'); process.exit(1); }

const { data: rol, error: eRol } = await supabaseAdmin.from('roles').select('id').eq('nombre', 'administrador').single();
if (eRol || !rol) { console.error('No existe el rol "administrador". Ejecuta primero el script SQL.', eRol?.message || ''); process.exit(1); }

const password_hash = await bcrypt.hash(password, 10);
const { data: existente } = await supabaseAdmin.from('usuarios').select('id').eq('username', username).limit(1);

if (existente && existente[0]) {
  const { error } = await supabaseAdmin.from('usuarios').update({
    password_hash, rol_id: rol.id, estado: 'activo', login_intentos: 0, login_bloqueado_hasta: null
  }).eq('id', existente[0].id);
  if (error) { console.error(error.message); process.exit(1); }
  console.log(`Administrador "${username}" actualizado (contraseña restablecida).`);
} else {
  const { error } = await supabaseAdmin.from('usuarios').insert([{
    nombre: 'Administrador', apellido: 'Principal', email, username, password_hash, rol_id: rol.id, estado: 'activo'
  }]);
  if (error) { console.error(error.message); process.exit(1); }
  console.log(`Administrador "${username}" creado.`);
}
