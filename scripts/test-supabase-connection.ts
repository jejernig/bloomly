/**
 * Test Supabase connection and configuration
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

console.log('Testing Supabase connection...\n')

console.log('Configuration:')
console.log('  URL:', supabaseUrl)
console.log('  Anon Key:', supabaseAnonKey ? `${supabaseAnonKey.substring(0, 20)}...` : 'MISSING')
console.log('  Service Key:', supabaseServiceKey ? `${supabaseServiceKey.substring(0, 20)}...` : 'MISSING')
console.log('')

// Test 1: Basic connection with anon key
console.log('Test 1: Basic client connection (anon key)...')
const anonClient = createClient(supabaseUrl, supabaseAnonKey)

try {
  const { data, error } = await anonClient.from('users').select('count').limit(0).single()
  if (error) {
    console.log('  ❌ Failed:', error.message)
    console.log('     Code:', error.code)
    console.log('     Details:', error.details)
  } else {
    console.log('  ✅ Connection successful')
  }
} catch (err: any) {
  console.log('  ❌ Exception:', err.message)
}

console.log('')

// Test 2: Service role connection
console.log('Test 2: Service role client connection...')
const serviceClient = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

try {
  const { data, error } = await serviceClient.from('users').select('count')
  if (error) {
    console.log('  ❌ Failed:', error.message)
    console.log('     Code:', error.code)
    console.log('     Details:', error.details)
  } else {
    console.log('  ✅ Connection successful')
    console.log('     Users in database:', data.length)
  }
} catch (err: any) {
  console.log('  ❌ Exception:', err.message)
}

console.log('')

// Test 3: Check if users table exists
console.log('Test 3: Checking users table structure...')
try {
  const { data, error } = await serviceClient
    .from('users')
    .select('id, email, subscription_tier')
    .limit(1)

  if (error) {
    console.log('  ❌ Failed:', error.message)
  } else {
    console.log('  ✅ Table accessible')
    if (data && data.length > 0) {
      console.log('     Sample user:', data[0])
    } else {
      console.log('     No users in table')
    }
  }
} catch (err: any) {
  console.log('  ❌ Exception:', err.message)
}

console.log('')

// Test 4: Test auth signup
console.log('Test 4: Testing auth signup...')
try {
  const testEmail = `test-${Date.now()}@bloomly.io`
  const { data, error } = await anonClient.auth.signUp({
    email: testEmail,
    password: 'TestPassword123!',
  })

  if (error) {
    console.log('  ❌ Signup failed:', error.message)
    console.log('     Status:', error.status)
  } else {
    console.log('  ✅ Signup successful')
    console.log('     User ID:', data.user?.id)
    console.log('     Email:', data.user?.email)

    // Clean up test user
    if (data.user?.id) {
      await serviceClient.auth.admin.deleteUser(data.user.id)
      console.log('     Test user cleaned up')
    }
  }
} catch (err: any) {
  console.log('  ❌ Exception:', err.message)
}

console.log('\n✅ Connection test complete')
