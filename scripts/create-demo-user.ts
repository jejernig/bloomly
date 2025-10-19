/**
 * Create demo@bloomly.io user
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

async function createDemoUser() {
  console.log('Creating demo@bloomly.io user...\n')

  // Create auth user
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: 'demo@bloomly.io',
    password: 'Demo2025!',
    email_confirm: true,
    user_metadata: {
      full_name: 'Demo User',
    },
  })

  if (authError) {
    console.error('❌ Auth creation failed:', authError.message)

    // Check if user already exists in auth
    const { data: users } = await supabase.auth.admin.listUsers()
    const existing = users?.users.find(u => u.email === 'demo@bloomly.io')

    if (existing) {
      console.log('✅ User already exists in auth system')
      console.log('   Updating password to: Demo2025!')

      const { error: updateError } = await supabase.auth.admin.updateUserById(
        existing.id,
        { password: 'Demo2025!' }
      )

      if (updateError) {
        console.error('❌ Password update failed:', updateError.message)
        return
      }

      console.log('✅ Password updated successfully')

      // Now check/create database profile
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', existing.id)
        .single()

      if (!profile) {
        console.log('Creating database profile...')
        const { error: profileError } = await supabase
          .from('users')
          .insert({
            id: existing.id,
            email: 'demo@bloomly.io',
            full_name: 'Demo User',
            subscription_tier: 'professional',
          })

        if (profileError) {
          console.error('❌ Profile creation failed:', profileError.message)
        } else {
          console.log('✅ Profile created')
        }
      } else {
        console.log('✅ Profile already exists')
      }
    }
    return
  }

  if (!authData.user) {
    console.error('❌ No user data returned')
    return
  }

  console.log('✅ Auth user created:', authData.user.id)

  // Create database profile
  const { error: profileError } = await supabase
    .from('users')
    .insert({
      id: authData.user.id,
      email: 'demo@bloomly.io',
      full_name: 'Demo User',
      subscription_tier: 'professional',
    })

  if (profileError) {
    console.error('❌ Profile creation failed:', profileError.message)
    return
  }

  console.log('✅ Database profile created')
  console.log('\n✅ User created successfully!')
  console.log('   Email: demo@bloomly.io')
  console.log('   Password: Demo2025!')
  console.log('   Tier: professional')
}

createDemoUser()
