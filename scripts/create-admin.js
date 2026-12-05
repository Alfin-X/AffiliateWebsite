import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL || 'imhuman193@gmail.com';
  const password = process.argv[2]; // Pass password as argument

  if (!password) {
    console.error('Usage: node scripts/create-admin.js "password-yang-kuat"');
    process.exit(1);
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error) {
    console.error('Error creating user:', error);
    process.exit(1);
  }

  const { error: insertError } = await supabase
    .from('admin_users')
    .insert({ id: data.user.id, email });

  if (insertError) {
    console.error('Error inserting admin_users:', insertError);
    process.exit(1);
  }

  console.log('Admin created successfully:', email);
}

createAdmin();