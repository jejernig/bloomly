/**
 * Check if a user exists and try to authenticate
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const serviceClient = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

const anonClient = createClient(supabaseUrl, supabaseAnonKey)

async function checkUser() {
  console.log('Checking for user: demo@bloomly.io\n')

  // Check in database
  const { data: dbUser, error: dbError } = await serviceClient
    .from('users')
    .select('*')
    .eq('email', 'demo@bloomly.io')
    .single()

  if (dbError) {
    console.log('❌ User not found in database')
    console.log('   Error:', dbError.message)
  } else {
    console.log('✅ User found in database:')
    console.log('   ID:', dbUser.id)
    console.log('   Email:', dbUser.email)
    console.log('   Full Name:', dbUser.full_name)
    console.log('   Tier:', dbUser.subscription_tier)
    console.log('')

    // Check in auth system
    const { data: authUsers } = await serviceClient.auth.admin.listUsers()
    const authUser = authUsers?.users.find(u => u.email === 'demo@bloomly.io')

    if (authUser) {
      console.log('✅ User found in auth system:')
      console.log('   Auth ID:', authUser.id)
      console.log('   Email:', authUser.email)
      console.log('   Email Confirmed:', authUser.email_confirmed_at ? 'Yes' : 'No')
      console.log('   Created:', authUser.created_at)
      console.log('   Last Sign In:', authUser.last_sign_in_at || 'Never')
    } else {
      console.log('❌ User NOT found in auth system')
      console.log('   Database user exists but auth user is missing!')
    }
  }

  console.log('\nTrying to sign in with demo@bloomly.io / Demo2025!...')

  const { data, error } = await anonClient.auth.signInWithPassword({
    email: 'demo@bloomly.io',
    password: 'Demo2025!',
  })

  if (error) {
    console.log('❌ Sign in failed:', error.message)
    console.log('   Status:', error.status)

    if (error.message === 'Invalid login credentials') {
      console.log('\n💡 The user exists but password is incorrect.')
      console.log('   Would you like me to reset the password?')
    }
  } else {
    console.log('✅ Sign in successful!')
    console.log('   User ID:', data.user?.id)
    console.log('   Email:', data.user?.email)
  }
}

checkUser()
