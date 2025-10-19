/**
 * Test authentication session flow
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testAuthSession() {
  console.log('Testing authentication session flow...\n')

  // Step 1: Sign in
  console.log('Step 1: Signing in with demo@bloomly.io...')
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: 'demo@bloomly.io',
    password: 'Demo2025!',
  })

  if (signInError) {
    console.error('❌ Sign in failed:', signInError.message)
    return
  }

  console.log('✅ Sign in successful')
  console.log('   User ID:', signInData.user?.id)
  console.log('   Email:', signInData.user?.email)
  console.log('   Session:', signInData.session ? 'Active' : 'None')
  console.log('')

  // Step 2: Get current session
  console.log('Step 2: Getting current session...')
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

  if (sessionError) {
    console.error('❌ Session error:', sessionError.message)
    return
  }

  if (!sessionData.session) {
    console.error('❌ No active session found')
    return
  }

  console.log('✅ Session found')
  console.log('   Access Token:', sessionData.session.access_token ? 'Present' : 'Missing')
  console.log('   Refresh Token:', sessionData.session.refresh_token ? 'Present' : 'Missing')
  console.log('   Expires At:', new Date(sessionData.session.expires_at! * 1000).toISOString())
  console.log('')

  // Step 3: Test authenticated request to projects table
  console.log('Step 3: Testing authenticated database query...')
  const { data: projects, error: projectsError } = await supabase
    .from('projects')
    .select('id, title')
    .limit(5)

  if (projectsError) {
    console.error('❌ Projects query failed:', projectsError.message)
    console.error('   Code:', projectsError.code)
  } else {
    console.log('✅ Projects query successful')
    console.log('   Projects found:', projects?.length || 0)
  }
  console.log('')

  // Step 4: Sign out
  console.log('Step 4: Signing out...')
  const { error: signOutError } = await supabase.auth.signOut()

  if (signOutError) {
    console.error('❌ Sign out failed:', signOutError.message)
  } else {
    console.log('✅ Sign out successful')
  }
}

testAuthSession()
