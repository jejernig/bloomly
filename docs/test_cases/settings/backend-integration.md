# Settings Page - Backend Integration Test Cases

**Test Suite:** Settings API Integration
**Page:** `/settings`
**Purpose:** Validate API endpoints, data flow, and error handling

## API Endpoints

### 1. User Profile Management

**GET** `/api/user/profile`
**Auth:** Required (Bearer token)

**Response Schema:**
```typescript
interface UserProfileResponse {
  id: string
  email: string
  full_name: string
  avatar_url: string | null
  subscription_tier: 'free' | 'professional' | 'enterprise'
  subscription_status: 'active' | 'canceled' | 'past_due' | 'suspended'
  subscription_renews_at: string | null
  created_at: string
  updated_at: string
  email_verified: boolean
  two_factor_enabled: boolean
}
```

**Test Cases:**

#### Test 1.1: Successful Profile Fetch
```typescript
test('Profile API returns 200 with user data', async () => {
  const response = await apiRequest<UserProfileResponse>('/api/user/profile')

  expect(response.status).toBe(200)
  expect(response.data.id).toBeDefined()
  expect(response.data.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
  expect(response.data.full_name).toBeDefined()
  expect(response.data.subscription_tier).toMatch(/^(free|professional|enterprise)$/)
})
```

#### Test 1.2: Unauthorized Access (401)
```typescript
test('Profile API requires authentication', async () => {
  const response = await fetch('http://localhost:3060/api/user/profile')

  expect(response.status).toBe(401)
  expect(await response.json()).toEqual({ error: 'Unauthorized' })
})
```

---

**PATCH** `/api/user/profile`
**Auth:** Required
**Body:** `{ full_name?: string, avatar_url?: string }`

#### Test 1.3: Update Profile Successfully
```typescript
test('Profile update API returns 200', async () => {
  const response = await apiRequest('/api/user/profile', {
    method: 'PATCH',
    body: JSON.stringify({ full_name: 'Updated Name' })
  })

  expect(response.status).toBe(200)
  expect(response.data.full_name).toBe('Updated Name')
  expect(response.data.updated_at).toBeDefined()
})
```

#### Test 1.4: Invalid Full Name (400)
```typescript
test('Profile update rejects name over 100 characters', async () => {
  const longName = 'a'.repeat(101)

  const response = await apiRequest('/api/user/profile', {
    method: 'PATCH',
    body: JSON.stringify({ full_name: longName })
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('Full name must be 100 characters or less')
})
```

---

**POST** `/api/user/avatar`
**Auth:** Required
**Body:** FormData with `avatar` file

#### Test 1.5: Avatar Upload Success
```typescript
test('Avatar upload returns Cloudinary URL', async () => {
  const formData = new FormData()
  const file = new File(['avatar'], 'avatar.jpg', { type: 'image/jpeg' })
  formData.append('avatar', file)

  const response = await apiRequest('/api/user/avatar', {
    method: 'POST',
    body: formData
  })

  expect(response.status).toBe(200)
  expect(response.data.avatar_url).toContain('cloudinary.com')
  expect(response.data.avatar_url).toMatch(/\.(jpg|png|webp)$/)
})
```

#### Test 1.6: Avatar Too Large (400)
```typescript
test('Avatar upload rejects file over 5MB', async () => {
  const formData = new FormData()
  const largeFile = new File([new ArrayBuffer(6 * 1024 * 1024)], 'large.jpg', { type: 'image/jpeg' })
  formData.append('avatar', largeFile)

  const response = await apiRequest('/api/user/avatar', {
    method: 'POST',
    body: formData
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('File size must be less than 5MB')
})
```

---

### 2. Security Management

**POST** `/api/auth/change-password`
**Auth:** Required
**Body:** `{ current_password: string, new_password: string }`

#### Test 2.1: Change Password Successfully
```typescript
test('Password change API returns 200', async () => {
  const response = await apiRequest('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({
      current_password: 'CurrentPassword123!',
      new_password: 'NewPassword456!'
    })
  })

  expect(response.status).toBe(200)
  expect(response.data.message).toContain('Password changed successfully')
})
```

#### Test 2.2: Incorrect Current Password (400)
```typescript
test('Password change rejects incorrect current password', async () => {
  const response = await apiRequest('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({
      current_password: 'WrongPassword123!',
      new_password: 'NewPassword456!'
    })
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('Current password is incorrect')
})
```

#### Test 2.3: Weak New Password (400)
```typescript
test('Password change rejects weak password', async () => {
  const response = await apiRequest('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({
      current_password: 'CurrentPassword123!',
      new_password: 'weak'
    })
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('Password must be at least 8 characters')
})
```

---

**POST** `/api/auth/change-email`
**Auth:** Required
**Body:** `{ new_email: string }`

#### Test 2.4: Request Email Change Successfully
```typescript
test('Email change request sends verification email', async () => {
  const response = await apiRequest('/api/auth/change-email', {
    method: 'POST',
    body: JSON.stringify({ new_email: 'newemail@bloomly.io' })
  })

  expect(response.status).toBe(200)
  expect(response.data.message).toContain('Verification email sent')
  expect(response.data.verification_sent_to).toBe('newemail@bloomly.io')
})
```

#### Test 2.5: Email Already in Use (400)
```typescript
test('Email change rejects already registered email', async () => {
  const response = await apiRequest('/api/auth/change-email', {
    method: 'POST',
    body: JSON.stringify({ new_email: 'existing@bloomly.io' })
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('Email address already in use')
})
```

---

### 3. Subscription Management

**GET** `/api/subscription`
**Auth:** Required

**Response Schema:**
```typescript
interface SubscriptionResponse {
  tier: 'free' | 'professional' | 'enterprise'
  status: 'active' | 'canceled' | 'past_due' | 'suspended'
  renews_at: string | null
  cancels_at: string | null
  price_per_month: number
  billing_cycle: 'monthly' | 'yearly'
  payment_method: {
    type: 'card'
    last4: string
    brand: string
    expires: string
  } | null
}
```

#### Test 3.1: Fetch Subscription Details
```typescript
test('Subscription API returns tier and status', async () => {
  const response = await apiRequest<SubscriptionResponse>('/api/subscription')

  expect(response.status).toBe(200)
  expect(response.data.tier).toMatch(/^(free|professional|enterprise)$/)
  expect(response.data.status).toMatch(/^(active|canceled|past_due|suspended)$/)

  if (response.data.tier !== 'free') {
    expect(response.data.price_per_month).toBeGreaterThan(0)
    expect(response.data.payment_method).toBeDefined()
  }
})
```

---

**POST** `/api/subscription/checkout`
**Auth:** Required
**Body:** `{ tier: 'professional' | 'enterprise', billing_cycle: 'monthly' | 'yearly' }`

#### Test 3.2: Create Stripe Checkout Session
```typescript
test('Checkout API returns Stripe session URL', async () => {
  const response = await apiRequest('/api/subscription/checkout', {
    method: 'POST',
    body: JSON.stringify({
      tier: 'professional',
      billing_cycle: 'monthly'
    })
  })

  expect(response.status).toBe(200)
  expect(response.data.checkout_url).toContain('checkout.stripe.com')
  expect(response.data.session_id).toBeDefined()
})
```

#### Test 3.3: Already Subscribed (400)
```typescript
test('Checkout API rejects if already subscribed to tier', async () => {
  // User already has professional subscription
  const response = await apiRequest('/api/subscription/checkout', {
    method: 'POST',
    body: JSON.stringify({
      tier: 'professional',
      billing_cycle: 'monthly'
    })
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('Already subscribed to this tier')
})
```

---

**POST** `/api/subscription/cancel`
**Auth:** Required

#### Test 3.4: Cancel Subscription Successfully
```typescript
test('Cancel API marks subscription for end of period', async () => {
  const response = await apiRequest('/api/subscription/cancel', {
    method: 'POST'
  })

  expect(response.status).toBe(200)
  expect(response.data.status).toBe('canceled')
  expect(response.data.cancels_at).toBeDefined()
  expect(new Date(response.data.cancels_at).getTime()).toBeGreaterThan(Date.now())
})
```

#### Test 3.5: Already Canceled (400)
```typescript
test('Cancel API rejects if already canceled', async () => {
  // User subscription already canceled
  const response = await apiRequest('/api/subscription/cancel', {
    method: 'POST'
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('Subscription already canceled')
})
```

---

**POST** `/api/subscription/reactivate`
**Auth:** Required

#### Test 3.6: Reactivate Canceled Subscription
```typescript
test('Reactivate API restores subscription', async () => {
  const response = await apiRequest('/api/subscription/reactivate', {
    method: 'POST'
  })

  expect(response.status).toBe(200)
  expect(response.data.status).toBe('active')
  expect(response.data.cancels_at).toBeNull()
  expect(response.data.renews_at).toBeDefined()
})
```

---

### 4. Instagram Account Management

**GET** `/api/instagram/accounts`
**Auth:** Required

**Response Schema:**
```typescript
interface InstagramAccountsResponse {
  accounts: Array<{
    id: string
    instagram_user_id: string
    username: string
    is_primary: boolean
    profile_picture_url: string
    followers_count: number
    connected_at: string
    last_sync_at: string | null
  }>
  limit: number
  used: number
}
```

#### Test 4.1: Fetch Connected Instagram Accounts
```typescript
test('Instagram accounts API returns list', async () => {
  const response = await apiRequest<InstagramAccountsResponse>('/api/instagram/accounts')

  expect(response.status).toBe(200)
  expect(Array.isArray(response.data.accounts)).toBe(true)
  expect(response.data.limit).toBeDefined()
  expect(response.data.used).toBe(response.data.accounts.length)

  if (response.data.accounts.length > 0) {
    const primaryAccounts = response.data.accounts.filter(a => a.is_primary)
    expect(primaryAccounts).toHaveLength(1) // Only one primary
  }
})
```

---

**POST** `/api/instagram/connect`
**Auth:** Required

#### Test 4.2: Initiate Instagram OAuth Flow
```typescript
test('Instagram connect API returns OAuth URL', async () => {
  const response = await apiRequest('/api/instagram/connect', {
    method: 'POST'
  })

  expect(response.status).toBe(200)
  expect(response.data.oauth_url).toContain('api.instagram.com/oauth/authorize')
  expect(response.data.state).toBeDefined() // CSRF state parameter
})
```

#### Test 4.3: Account Limit Reached (403)
```typescript
test('Instagram connect enforces tier limit', async () => {
  // Free user with 1 account already connected
  const response = await apiRequest('/api/instagram/connect', {
    method: 'POST'
  })

  expect(response.status).toBe(403)
  expect(response.error).toContain('Instagram account limit reached')
  expect(response.error).toContain('Upgrade to Professional')
})
```

---

**DELETE** `/api/instagram/accounts/:id`
**Auth:** Required

#### Test 4.4: Remove Instagram Account
```typescript
test('Instagram disconnect API removes account', async () => {
  const accountId = 'instagram-account-id'

  const response = await apiRequest(`/api/instagram/accounts/${accountId}`, {
    method: 'DELETE'
  })

  expect(response.status).toBe(200)
  expect(response.data.message).toContain('Instagram account removed')
})
```

#### Test 4.5: Cannot Remove Primary (400)
```typescript
test('Instagram disconnect rejects if removing primary with others', async () => {
  const primaryAccountId = 'primary-account-id'

  const response = await apiRequest(`/api/instagram/accounts/${primaryAccountId}`, {
    method: 'DELETE'
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('Cannot remove primary Instagram account')
  expect(response.error).toContain('Set another account as primary first')
})
```

---

**PATCH** `/api/instagram/accounts/:id/primary`
**Auth:** Required

#### Test 4.6: Set Primary Instagram Account
```typescript
test('Set primary API updates primary account', async () => {
  const accountId = 'instagram-account-id'

  const response = await apiRequest(`/api/instagram/accounts/${accountId}/primary`, {
    method: 'PATCH'
  })

  expect(response.status).toBe(200)
  expect(response.data.id).toBe(accountId)
  expect(response.data.is_primary).toBe(true)

  // Verify old primary is now false
  const accountsResponse = await apiRequest('/api/instagram/accounts')
  const primaryAccounts = accountsResponse.data.accounts.filter(a => a.is_primary)
  expect(primaryAccounts).toHaveLength(1)
  expect(primaryAccounts[0].id).toBe(accountId)
})
```

---

### 5. Notification & Privacy Settings

**GET** `/api/user/notifications`
**Auth:** Required

**Response Schema:**
```typescript
interface NotificationPreferencesResponse {
  email_notifications: {
    post_published: boolean
    post_failed: boolean
    subscription_renewal: boolean
    ai_limit_warning: boolean
    feature_updates: boolean
    marketing: boolean
  }
  push_notifications: {
    enabled: boolean
    post_published: boolean
    post_failed: boolean
    ai_limit_warning: boolean
  }
  updated_at: string
}
```

#### Test 5.1: Fetch Notification Preferences
```typescript
test('Notifications API returns preferences', async () => {
  const response = await apiRequest<NotificationPreferencesResponse>('/api/user/notifications')

  expect(response.status).toBe(200)
  expect(response.data.email_notifications).toBeDefined()
  expect(response.data.push_notifications).toBeDefined()
  expect(response.data.updated_at).toBeDefined()
})
```

---

**PATCH** `/api/user/notifications`
**Auth:** Required
**Body:** Partial notification preferences

#### Test 5.2: Update Notification Preferences
```typescript
test('Notifications update API saves preferences', async () => {
  const response = await apiRequest('/api/user/notifications', {
    method: 'PATCH',
    body: JSON.stringify({
      email_notifications: {
        post_published: true,
        marketing: false
      }
    })
  })

  expect(response.status).toBe(200)
  expect(response.data.email_notifications.post_published).toBe(true)
  expect(response.data.email_notifications.marketing).toBe(false)
})
```

---

**GET** `/api/user/privacy`
**Auth:** Required

**Response Schema:**
```typescript
interface PrivacySettingsResponse {
  analytics_tracking: boolean
  data_sharing: boolean
  public_profile: boolean
  updated_at: string
}
```

#### Test 5.3: Fetch Privacy Settings
```typescript
test('Privacy API returns settings', async () => {
  const response = await apiRequest<PrivacySettingsResponse>('/api/user/privacy')

  expect(response.status).toBe(200)
  expect(typeof response.data.analytics_tracking).toBe('boolean')
  expect(typeof response.data.data_sharing).toBe('boolean')
})
```

---

**PATCH** `/api/user/privacy`
**Auth:** Required
**Body:** Partial privacy settings

#### Test 5.4: Update Privacy Settings
```typescript
test('Privacy update API saves settings', async () => {
  const response = await apiRequest('/api/user/privacy', {
    method: 'PATCH',
    body: JSON.stringify({
      analytics_tracking: false,
      data_sharing: false
    })
  })

  expect(response.status).toBe(200)
  expect(response.data.analytics_tracking).toBe(false)
  expect(response.data.data_sharing).toBe(false)
})
```

---

### 6. API Keys (Enterprise Only)

**GET** `/api/api-keys`
**Auth:** Required (Enterprise tier)

**Response Schema:**
```typescript
interface APIKeysResponse {
  keys: Array<{
    id: string
    name: string
    key_preview: string // Last 4 characters: sk_****abcd
    created_at: string
    last_used_at: string | null
    expires_at: string | null
    revoked: boolean
  }>
}
```

#### Test 6.1: Fetch API Keys (Enterprise)
```typescript
test('API keys API returns list for Enterprise users', async () => {
  // User has Enterprise subscription
  const response = await apiRequest<APIKeysResponse>('/api/api-keys')

  expect(response.status).toBe(200)
  expect(Array.isArray(response.data.keys)).toBe(true)
})
```

#### Test 6.2: API Keys Blocked for Free/Professional (403)
```typescript
test('API keys API returns 403 for non-Enterprise', async () => {
  // User has Professional subscription
  const response = await apiRequest('/api/api-keys')

  expect(response.status).toBe(403)
  expect(response.error).toContain('Enterprise subscription required')
})
```

---

**POST** `/api/api-keys`
**Auth:** Required (Enterprise tier)
**Body:** `{ name: string }`

#### Test 6.3: Create API Key Successfully
```typescript
test('API key creation returns full key once', async () => {
  const response = await apiRequest('/api/api-keys', {
    method: 'POST',
    body: JSON.stringify({ name: 'Production API Key' })
  })

  expect(response.status).toBe(200)
  expect(response.data.key).toMatch(/^sk_[A-Za-z0-9]{32}$/)
  expect(response.data.name).toBe('Production API Key')
  expect(response.data.created_at).toBeDefined()

  // Verify key only shown once
  const listResponse = await apiRequest('/api/api-keys')
  const createdKey = listResponse.data.keys.find(k => k.name === 'Production API Key')
  expect(createdKey.key_preview).toMatch(/^sk_\*\*\*\*[A-Za-z0-9]{4}$/)
})
```

#### Test 6.4: API Key Name Too Long (400)
```typescript
test('API key creation rejects name over 50 characters', async () => {
  const longName = 'a'.repeat(51)

  const response = await apiRequest('/api/api-keys', {
    method: 'POST',
    body: JSON.stringify({ name: longName })
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('Name must be 50 characters or less')
})
```

---

**DELETE** `/api/api-keys/:id`
**Auth:** Required (Enterprise tier)

#### Test 6.5: Revoke API Key
```typescript
test('API key deletion revokes key', async () => {
  const keyId = 'api-key-id'

  const response = await apiRequest(`/api/api-keys/${keyId}`, {
    method: 'DELETE'
  })

  expect(response.status).toBe(200)
  expect(response.data.message).toContain('API key revoked')

  // Verify key is marked as revoked
  const listResponse = await apiRequest('/api/api-keys')
  const revokedKey = listResponse.data.keys.find(k => k.id === keyId)
  expect(revokedKey.revoked).toBe(true)
})
```

---

### 7. Account Deletion

**POST** `/api/user/delete`
**Auth:** Required
**Body:** `{ password: string, confirmation: 'DELETE' }`

#### Test 7.1: Delete Account Successfully
```typescript
test('Account deletion initiates 30-day grace period', async () => {
  const response = await apiRequest('/api/user/delete', {
    method: 'POST',
    body: JSON.stringify({
      password: 'CurrentPassword123!',
      confirmation: 'DELETE'
    })
  })

  expect(response.status).toBe(200)
  expect(response.data.message).toContain('Account scheduled for deletion')
  expect(response.data.deletes_at).toBeDefined()

  const deletesAt = new Date(response.data.deletes_at)
  const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  expect(Math.abs(deletesAt.getTime() - thirtyDaysFromNow.getTime())).toBeLessThan(60000)
})
```

#### Test 7.2: Incorrect Password (400)
```typescript
test('Account deletion rejects incorrect password', async () => {
  const response = await apiRequest('/api/user/delete', {
    method: 'POST',
    body: JSON.stringify({
      password: 'WrongPassword123!',
      confirmation: 'DELETE'
    })
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('Incorrect password')
})
```

#### Test 7.3: Missing Confirmation (400)
```typescript
test('Account deletion requires DELETE confirmation', async () => {
  const response = await apiRequest('/api/user/delete', {
    method: 'POST',
    body: JSON.stringify({
      password: 'CurrentPassword123!',
      confirmation: 'delete' // lowercase
    })
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('Must type DELETE to confirm')
})
```

---

## Data Flow

### Component → API → Database

```
┌─────────────────────────────────┐
│     SettingsPage.tsx             │
│  (useEffect on tab mount)        │
└───────────┬─────────────────────┘
            │ apiRequest('/api/user/profile')
            ▼
┌─────────────────────────────────┐
│   /api/user/profile              │
│   (validate session)             │
└───────────┬─────────────────────┘
            │ Supabase RLS query
            ▼
┌─────────────────────────────────┐
│   PostgreSQL                     │
│   - users                        │
│   - subscriptions                │
│   - instagram_accounts           │
│   - notification_preferences     │
│   - privacy_settings             │
│   - api_keys                     │
└───────────┬─────────────────────┘
            │ User data
            ▼
┌─────────────────────────────────┐
│   SettingsPage.tsx               │
│   (setState with transformed)    │
└─────────────────────────────────┘
```

---

## Caching Strategy

### SWR (Stale-While-Revalidate)

```typescript
// Profile cached for 60 seconds
const { data, error } = useSWR('/api/user/profile', fetcher, {
  refreshInterval: 60000,
  revalidateOnFocus: true,
  fallbackData: null
})

// Subscription cached for 5 minutes
const { data: subscription } = useSWR('/api/subscription', fetcher, {
  refreshInterval: 300000,
  revalidateOnFocus: false
})

// Instagram accounts cached for 2 minutes
const { data: accounts } = useSWR('/api/instagram/accounts', fetcher, {
  refreshInterval: 120000,
  revalidateOnFocus: true
})
```

**Test Case:**

#### Test 8.1: Cached Profile Served on Return
```typescript
test('Settings serves cached profile on tab switch', async ({ page }) => {
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="profile-form"]')

  // Switch to different tab
  await page.click('[role="tab"]:has-text("Security")')

  // Return to Profile tab
  await page.click('[role="tab"]:has-text("Profile")')

  // Profile data should appear immediately (cached)
  await expect(page.locator('#full-name')).toHaveValue(/.+/, { timeout: 500 })
})
```

---

## Error Handling

### Retry Logic

```typescript
test('Settings API retries on 5xx errors', async ({ page }) => {
  let attempts = 0

  await page.route('**/api/user/profile', route => {
    attempts++
    if (attempts < 3) {
      route.fulfill({ status: 500, body: JSON.stringify({ error: 'Server error' }) })
    } else {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          id: '1',
          email: 'user@bloomly.io',
          full_name: 'Test User',
          subscription_tier: 'free'
        })
      })
    }
  })

  await page.goto('http://localhost:3060/settings')

  await expect(page.locator('[data-testid="profile-form"]')).toBeVisible()
  expect(attempts).toBe(3) // Verified retry logic
})
```

### No Retry on 4xx Errors

```typescript
test('Settings API does not retry 4xx errors', async ({ page }) => {
  let attempts = 0

  await page.route('**/api/user/profile', route => {
    attempts++
    route.fulfill({ status: 400, body: JSON.stringify({ error: 'Bad request' }) })
  })

  await page.goto('http://localhost:3060/settings')

  await page.waitForTimeout(3000) // Wait for potential retries

  expect(attempts).toBe(1) // Only one attempt, no retry
  await expect(page.locator('[role="alert"]')).toContainText('Bad request')
})
```

---

## E2E Data Flow Test

#### Test 9.1: Complete Settings Update Flow
```typescript
test('E2E: Profile → Instagram → Subscription → API key', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  // 1. Update profile
  await page.goto('http://localhost:3060/settings')
  await page.fill('#full-name', 'Updated Name')
  await page.click('button:has-text("Save Changes")')
  await page.waitForResponse(res => res.url().includes('/api/user/profile'))

  // 2. Connect Instagram
  await page.click('[role="tab"]:has-text("Instagram")')
  await page.click('button:has-text("Connect Instagram Account")')
  
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.click('button:has-text("Authorize")')
  ])
  await popup.waitForLoadState()
  await popup.close()

  await page.waitForResponse(res => res.url().includes('/api/instagram/accounts'))
  await expect(page.locator('[data-testid="instagram-account"]')).toHaveCount(1)

  // 3. Check subscription
  await page.click('[role="tab"]:has-text("Subscription")')
  await expect(page.locator('text=Enterprise')).toBeVisible()
  await expect(page.locator('text=Active')).toBeVisible()

  // 4. Create API key
  await page.click('[role="tab"]:has-text("API")')
  await page.click('button:has-text("Create API Key")')
  await page.fill('[data-testid="api-key-name-input"]', 'Test Key')
  await page.click('button:has-text("Generate Key")')

  await page.waitForResponse(res => res.url().includes('/api/api-keys'))
  await expect(page.locator('[data-testid="api-key-display"]')).toBeVisible()
  await expect(page.locator('[data-testid="api-key-value"]')).toHaveText(/^sk_[A-Za-z0-9]{32}$/)
})
```

---

## Summary

**Total API Tests:** 30
- Profile Management: 6 tests
- Security Management: 5 tests
- Subscription Management: 6 tests
- Instagram Management: 6 tests
- Notifications/Privacy: 4 tests
- API Keys (Enterprise): 5 tests
- Account Deletion: 3 tests
- Caching: 1 test
- Error Handling: 2 tests
- E2E Flow: 1 test

**Performance Targets:**
- API Response Time: <1s (90th percentile)
- Retry Attempts: Max 3 (only for 5xx)
- Cache Duration: Profile 60s, Subscription 300s, Instagram 120s
- Timeout: 10s

**Error Handling:**
- 401: Redirect to sign-in
- 403: Show upgrade prompt or "Access denied"
- 400: Show inline validation errors
- 500: Show generic error + retry
- Network timeout: Show retry button
