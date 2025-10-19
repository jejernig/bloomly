/**
 * Simple script to create a single test user with detailed error logging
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

async function createTestUser() {
  console.log('Creating test user: free@bloomly.io')

  // Step 1: Create auth user
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: 'free@bloomly.io',
    password: 'TestPassword123!',
    email_confirm: true,
    user_metadata: {
      full_name: 'Free Tier User',
    },
  })

  if (authError) {
    console.error('❌ Auth Error:', authError)
    console.error('   Message:', authError.message)
    console.error('   Status:', authError.status)

    // Check if user already exists
    const { data: existingUser } = await supabase.auth.admin.listUsers()
    const userExists = existingUser?.users.find(u => u.email === 'free@bloomly.io')

    if (userExists) {
      console.log('✓ User already exists in auth system:', userExists.id)
      console.log('  Checking database profile...')

      // Check if profile exists
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', userExists.id)
        .single()

      if (profileError) {
        console.log('  Creating missing profile...')
        const { error: insertError } = await supabase
          .from('users')
          .insert({
            id: userExists.id,
            email: 'free@bloomly.io',
            full_name: 'Free Tier User',
            subscription_tier: 'free',
          })

        if (insertError) {
          console.error('  ❌ Profile creation failed:', insertError)
        } else {
          console.log('  ✓ Profile created successfully')
        }
      } else {
        console.log('  ✓ Profile already exists:', profile)
      }

      console.log('\n✅ User setup complete! Try logging in now.')
      return
    }

    return
  }

  if (!authData.user) {
    console.error('❌ No user data returned from auth creation')
    return
  }

  console.log('✓ Auth user created:', authData.user.id)

  // Step 2: Create database profile
  const { error: profileError } = await supabase
    .from('users')
    .insert({
      id: authData.user.id,
      email: 'free@bloomly.io',
      full_name: 'Free Tier User',
      subscription_tier: 'free',
    })

  if (profileError) {
    console.error('❌ Profile Error:', profileError)
    console.error('   Message:', profileError.message)
    console.error('   Code:', profileError.code)
    console.error('   Details:', profileError.details)
    return
  }

  console.log('✓ Database profile created')
  console.log('\n✅ Test user created successfully!')
  console.log('   Email: free@bloomly.io')
  console.log('   Password: TestPassword123!')
}

createTestUser()
