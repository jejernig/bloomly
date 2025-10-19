/**
 * Test Data Seeding Script
 * Seeds Supabase database with consistent test data for development and CI environments
 *
 * Usage:
 *   npx tsx scripts/seed-test-data.ts
 */

import { createClient } from '@supabase/supabase-js'

// Environment configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing required environment variables: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY')
}

// Create service role client (bypasses RLS)
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

/**
 * Seed test users with different subscription tiers
 */
async function seedTestUsers() {
  console.log('Seeding test users...')

  const testUsers = [
    {
      email: 'free@bloomly.io',
      password: 'TestPassword123!',
      tier: 'free',
      fullName: 'Free Tier User',
    },
    {
      email: 'pro@bloomly.io',
      password: 'TestPassword123!',
      tier: 'professional',
      fullName: 'Professional Tier User',
    },
    {
      email: 'ent@bloomly.io',
      password: 'TestPassword123!',
      tier: 'enterprise',
      fullName: 'Enterprise Tier User',
    },
  ]

  for (const user of testUsers) {
    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true, // Skip email verification for test users
      user_metadata: {
        full_name: user.fullName,
        is_test_user: true,
      },
    })

    if (authError) {
      console.error(`Failed to create auth user ${user.email}:`, authError.message)
      continue
    }

    if (!authData.user) {
      console.error(`No user data returned for ${user.email}`)
      continue
    }

    // Create user profile in database with subscription tier
    const { error: profileError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        email: user.email,
        full_name: user.fullName,
        subscription_tier: user.tier,
      })

    if (profileError) {
      console.error(`Failed to create profile for ${user.email}:`, profileError.message)
      // Delete the auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      continue
    }

    console.log(`✓ Created test user: ${user.email} (${user.tier} tier)`)
  }

  console.log('Test users seeded successfully\n')
}

/**
 * Seed test projects for each tier
 */
async function seedTestProjects() {
  console.log('Seeding test projects...')

  // Get test users from database
  const { data: users, error } = await supabase
    .from('users')
    .select('id, email, subscription_tier')
    .in('email', ['free@bloomly.io', 'pro@bloomly.io', 'ent@bloomly.io'])

  if (error || !users) {
    console.error('No users found:', error)
    return
  }

  const testUserMap = new Map(
    users.map(u => [u.subscription_tier, u.id])
  )

  const projects = [
    // Free tier projects (3 max)
    {
      user_id: testUserMap.get('free'),
      title: 'TEST-Free-Project-1',
      description: 'Test project for Free tier',
      canvas_data: { objects: [], version: '6.0.2' },
      thumbnail_url: null,
      is_template: false,
      tags: [],
    },
    {
      user_id: testUserMap.get('free'),
      title: 'TEST-Free-Project-2',
      description: 'Test project for Free tier',
      canvas_data: { objects: [], version: '6.0.2' },
      thumbnail_url: null,
      is_template: false,
      tags: [],
    },
    // Professional tier projects (50 max, seed 10 for testing)
    {
      user_id: testUserMap.get('professional'),
      title: 'TEST-Pro-Project-1',
      description: 'Test project for Professional tier',
      canvas_data: { objects: [], version: '6.0.2' },
      thumbnail_url: null,
      is_template: false,
      tags: [],
    },
    {
      user_id: testUserMap.get('professional'),
      title: 'TEST-Pro-Project-2',
      description: 'Test project for Professional tier',
      canvas_data: { objects: [], version: '6.0.2' },
      thumbnail_url: null,
      is_template: false,
      tags: [],
    },
    // Enterprise tier projects (unlimited)
    {
      user_id: testUserMap.get('enterprise'),
      title: 'TEST-Enterprise-Project-1',
      description: 'Test project for Enterprise tier',
      canvas_data: { objects: [], version: '6.0.2' },
      thumbnail_url: null,
      is_template: false,
      tags: [],
    },
    {
      user_id: testUserMap.get('enterprise'),
      title: 'TEST-Enterprise-Project-2',
      description: 'Test project for Enterprise tier',
      canvas_data: { objects: [], version: '6.0.2' },
      thumbnail_url: null,
      is_template: false,
      tags: [],
    },
  ]

  for (const project of projects) {
    if (!project.user_id) {
      console.warn(`Skipping project ${project.title} - user not found`)
      continue
    }

    const { error } = await supabase
      .from('projects')
      .insert(project)

    if (error) {
      console.error(`Failed to create project ${project.title}:`, error.message)
      continue
    }

    console.log(`✓ Created test project: ${project.title}`)
  }

  console.log('Test projects seeded successfully\n')
}

/**
 * Seed test templates
 */
async function seedTestTemplates() {
  console.log('Seeding test templates...')

  const templates = [
    {
      name: 'TEST-Fashion-Post-Template',
      category: 'post',
      canvas_data: {
        objects: [
          {
            id: 'text-1',
            type: 'text',
            text: 'New Collection',
            fontSize: 48,
            fontFamily: 'Arial',
            color: '#000000',
            x: 100,
            y: 100,
          },
        ],
        version: '6.0.2',
      },
      thumbnail_url: '',
      is_premium: false,
      usage_count: 0,
      tags: ['fashion', 'collection'],
    },
    {
      name: 'TEST-Sale-Template',
      category: 'story',
      canvas_data: {
        objects: [
          {
            id: 'text-1',
            type: 'text',
            text: 'SALE',
            fontSize: 64,
            fontFamily: 'Arial',
            color: '#FF0000',
            x: 150,
            y: 200,
          },
        ],
        version: '6.0.2',
      },
      thumbnail_url: '',
      is_premium: false,
      usage_count: 0,
      tags: ['sale', 'promotional'],
    },
  ]

  for (const template of templates) {
    const { error } = await supabase
      .from('templates')
      .insert(template)

    if (error) {
      console.error(`Failed to create template ${template.name}:`, error.message)
      continue
    }

    console.log(`✓ Created test template: ${template.name}`)
  }

  console.log('Test templates seeded successfully\n')
}

/**
 * Clean up existing test data before seeding
 */
async function cleanupExistingTestData() {
  console.log('Cleaning up existing test data...')

  // Delete test projects
  await supabase
    .from('projects')
    .delete()
    .like('name', 'TEST-%')

  // Delete test templates
  await supabase
    .from('templates')
    .delete()
    .like('name', 'TEST-%')

  // Delete test users
  const { data: users } = await supabase.auth.admin.listUsers()

  if (users) {
    for (const user of users.users) {
      if (user.email?.startsWith('test-') || user.email?.endsWith('@bloomly.io')) {
        // Delete user profile first (due to foreign key constraints)
        await supabase
          .from('users')
          .delete()
          .eq('id', user.id)

        // Then delete auth user
        await supabase.auth.admin.deleteUser(user.id)
      }
    }
  }

  console.log('Cleanup complete\n')
}

/**
 * Main seeding function
 */
async function main() {
  console.log('Starting test data seeding...\n')

  try {
    // Clean up existing test data
    await cleanupExistingTestData()

    // Seed new test data
    await seedTestUsers()
    await seedTestProjects()
    await seedTestTemplates()

    console.log('✅ Test data seeding complete!')
  } catch (error) {
    console.error('❌ Error seeding test data:', error)
    process.exit(1)
  }
}

// Run seeding
main()
