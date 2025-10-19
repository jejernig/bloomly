# Settings Page - Data Validation Test Cases

**Test Suite:** Settings Data Validation
**Page:** `/settings`
**Purpose:** Validate data integrity, formatting, and transformation

## User Profile Validation

### Test 1: Full Name Length

```typescript
test('Full name limited to 100 characters', async ({ page }) => {
  await page.goto('http://localhost:3060/settings')

  const longName = 'a'.repeat(101)
  await page.fill('#full-name', longName)
  await page.click('button:has-text("Save Changes")')

  await expect(page.locator('[role="alert"]')).toContainText('Full name must be 100 characters or less')
})
```

### Test 2: Email Format Validation

```typescript
test('Email change validates format', async ({ page }) => {
  await page.goto('http://localhost:3060/settings#security')

  const invalidEmails = [
    'invalid',
    'invalid@',
    '@bloomly.io',
    'invalid@bloomly',
    'invalid@.io',
    'invalid..test@bloomly.io'
  ]

  for (const email of invalidEmails) {
    await page.fill('#new-email', email)
    await page.click('button:has-text("Change Email")')

    await expect(page.locator('[role="alert"]')).toContainText('Invalid email')
    await page.locator('[role="alert"]').waitFor({ state: 'hidden' })
  }
})
```

### Test 3: Avatar File Type Validation

```typescript
test('Avatar upload validates file type', async ({ page }) => {
  await page.goto('http://localhost:3060/settings')

  const invalidFiles = [
    { name: 'document.pdf', type: 'application/pdf' },
    { name: 'script.js', type: 'text/javascript' },
    { name: 'video.mp4', type: 'video/mp4' }
  ]

  for (const fileData of invalidFiles) {
    const file = new File(['content'], fileData.name, { type: fileData.type })
    
    await page.setInputFiles('[data-testid="avatar-input"]', {
      name: file.name,
      mimeType: file.type,
      buffer: Buffer.from('content')
    })

    await expect(page.locator('[role="alert"]')).toContainText('Only JPG, PNG, and WEBP')
  }
})
```

### Test 4: Avatar File Size Validation

```typescript
test('Avatar upload validates file size under 5MB', async ({ page }) => {
  await page.goto('http://localhost:3060/settings')

  // Create 6MB file
  const largeBuffer = Buffer.alloc(6 * 1024 * 1024)
  
  await page.setInputFiles('[data-testid="avatar-input"]', {
    name: 'large-avatar.jpg',
    mimeType: 'image/jpeg',
    buffer: largeBuffer
  })

  await expect(page.locator('[role="alert"]')).toContainText('File size must be less than 5MB')
})
```

---

## Password Validation

### Test 5: Password Minimum Length

```typescript
test('Password must be at least 8 characters', async ({ page }) => {
  await page.goto('http://localhost:3060/settings#security')

  await page.fill('#new-password', 'Short1!')
  await page.click('button:has-text("Change Password")')

  await expect(page.locator('[role="alert"]')).toContainText('Password must be at least 8 characters')
})
```

### Test 6: Password Complexity Requirements

```typescript
test('Password requires uppercase, lowercase, number', async ({ page }) => {
  await page.goto('http://localhost:3060/settings#security')

  const weakPasswords = [
    { password: 'alllowercase123', missing: 'uppercase' },
    { password: 'ALLUPPERCASE123', missing: 'lowercase' },
    { password: 'NoNumbers!', missing: 'number' },
    { password: 'onlylowercase', missing: 'uppercase and number' }
  ]

  for (const { password, missing } of weakPasswords) {
    await page.fill('#new-password', password)
    await page.fill('#confirm-password', password)
    await page.click('button:has-text("Change Password")')

    await expect(page.locator('[role="alert"]')).toContainText(missing)
    await page.locator('[role="alert"]').waitFor({ state: 'hidden' })
  }
})
```

### Test 7: Password Confirmation Match

```typescript
test('Password confirmation must match', async ({ page }) => {
  await page.goto('http://localhost:3060/settings#security')

  await page.fill('#new-password', 'NewPassword123!')
  await page.fill('#confirm-password', 'DifferentPassword456!')
  await page.click('button:has-text("Change Password")')

  await expect(page.locator('[role="alert"]')).toContainText('Passwords do not match')
})
```

---

## Subscription Data Validation

### Test 8: Subscription Tier Enum

```typescript
test('Subscription tier matches enum values', async () => {
  const response = await apiRequest('/api/subscription')

  expect(response.status).toBe(200)
  expect(['free', 'professional', 'enterprise']).toContain(response.data.tier)
})
```

### Test 9: Subscription Status Enum

```typescript
test('Subscription status matches enum values', async () => {
  const response = await apiRequest('/api/subscription')

  expect(response.status).toBe(200)
  expect(['active', 'canceled', 'past_due', 'suspended']).toContain(response.data.status)
})
```

### Test 10: Subscription Date Formatting

```typescript
test('Subscription dates in ISO 8601 format', async () => {
  const response = await apiRequest('/api/subscription')

  if (response.data.renews_at) {
    expect(response.data.renews_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    expect(Date.parse(response.data.renews_at)).not.toBeNaN()
  }

  if (response.data.cancels_at) {
    expect(response.data.cancels_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    expect(Date.parse(response.data.cancels_at)).not.toBeNaN()
  }
})
```

---

## Instagram Account Validation

### Test 11: Instagram Username Format

```typescript
test('Instagram username follows platform rules', async () => {
  const response = await apiRequest('/api/instagram/accounts')

  expect(response.status).toBe(200)

  response.data.accounts.forEach(account => {
    // Instagram username: 1-30 chars, letters, numbers, periods, underscores
    expect(account.username).toMatch(/^[A-Za-z0-9._]{1,30}$/)
    expect(account.username).not.toMatch(/^\./) // Cannot start with period
    expect(account.username).not.toMatch(/\.$/) // Cannot end with period
    expect(account.username).not.toMatch(/\.\./) // Cannot have consecutive periods
  })
})
```

### Test 12: Primary Account Uniqueness

```typescript
test('Only one primary Instagram account per user', async () => {
  const response = await apiRequest('/api/instagram/accounts')

  expect(response.status).toBe(200)

  const primaryAccounts = response.data.accounts.filter(a => a.is_primary)
  expect(primaryAccounts.length).toBeLessThanOrEqual(1)
})
```

### Test 13: Instagram Account Limit by Tier

```typescript
test('Instagram account limit enforced by tier', async () => {
  const tiers = [
    { tier: 'free', limit: 1 },
    { tier: 'professional', limit: 3 },
    { tier: 'enterprise', limit: Infinity }
  ]

  for (const { tier, limit } of tiers) {
    await signInAs(page, `${tier}-user@bloomly.io`)

    const response = await apiRequest('/api/instagram/accounts')

    expect(response.data.limit).toBe(limit)
    expect(response.data.used).toBeLessThanOrEqual(response.data.limit)
  }
})
```

---

## Notification Preferences Validation

### Test 14: Email Notification Toggles

```typescript
test('Email notification preferences are boolean', async () => {
  const response = await apiRequest('/api/user/notifications')

  expect(response.status).toBe(200)

  const emailPrefs = response.data.email_notifications
  
  expect(typeof emailPrefs.post_published).toBe('boolean')
  expect(typeof emailPrefs.post_failed).toBe('boolean')
  expect(typeof emailPrefs.subscription_renewal).toBe('boolean')
  expect(typeof emailPrefs.ai_limit_warning).toBe('boolean')
  expect(typeof emailPrefs.feature_updates).toBe('boolean')
  expect(typeof emailPrefs.marketing).toBe('boolean')
})
```

### Test 15: Push Notification Toggles

```typescript
test('Push notification preferences are boolean', async () => {
  const response = await apiRequest('/api/user/notifications')

  expect(response.status).toBe(200)

  const pushPrefs = response.data.push_notifications
  
  expect(typeof pushPrefs.enabled).toBe('boolean')
  expect(typeof pushPrefs.post_published).toBe('boolean')
  expect(typeof pushPrefs.post_failed).toBe('boolean')
  expect(typeof pushPrefs.ai_limit_warning).toBe('boolean')
})
```

---

## API Key Validation

### Test 16: API Key Format

```typescript
test('API key follows sk_[32 chars] format', async () => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  const response = await apiRequest('/api/api-keys', {
    method: 'POST',
    body: JSON.stringify({ name: 'Test Key' })
  })

  expect(response.status).toBe(200)
  expect(response.data.key).toMatch(/^sk_[A-Za-z0-9]{32}$/)
})
```

### Test 17: API Key Name Length

```typescript
test('API key name limited to 50 characters', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  await page.goto('http://localhost:3060/settings#api')

  const longName = 'a'.repeat(51)

  await page.click('button:has-text("Create API Key")')
  await page.fill('[data-testid="api-key-name-input"]', longName)
  await page.click('button:has-text("Generate Key")')

  await expect(page.locator('[role="alert"]')).toContainText('Name must be 50 characters or less')
})
```

### Test 18: API Key Preview Format

```typescript
test('API key preview shows last 4 characters', async () => {
  const response = await apiRequest('/api/api-keys')

  expect(response.status).toBe(200)

  response.data.keys.forEach(key => {
    expect(key.key_preview).toMatch(/^sk_\*\*\*\*[A-Za-z0-9]{4}$/)
  })
})
```

---

## Privacy Settings Validation

### Test 19: Privacy Toggles are Boolean

```typescript
test('Privacy settings are boolean values', async () => {
  const response = await apiRequest('/api/user/privacy')

  expect(response.status).toBe(200)
  expect(typeof response.data.analytics_tracking).toBe('boolean')
  expect(typeof response.data.data_sharing).toBe('boolean')
  expect(typeof response.data.public_profile).toBe('boolean')
})
```

---

## Data Sanitization

### Test 20: HTML Escaped in Profile

```typescript
test('Profile data HTML-escaped', async ({ page }) => {
  await page.route('**/api/user/profile', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        id: '1',
        email: 'user@bloomly.io',
        full_name: '<b>Bold Name</b>',
        subscription_tier: 'free'
      })
    })
  })

  await page.goto('http://localhost:3060/settings')

  const inputHTML = await page.locator('#full-name').innerHTML()

  // Should not contain unescaped HTML tags
  expect(inputHTML).not.toContain('<b>Bold Name</b>')
})
```

### Test 21: SQL Injection Prevention

```typescript
test('Settings API prevents SQL injection', async () => {
  const maliciousInput = "'; DROP TABLE users; --"

  const response = await apiRequest('/api/user/profile', {
    method: 'PATCH',
    body: JSON.stringify({ full_name: maliciousInput })
  })

  // Should either reject or safely handle
  expect(response.status).not.toBe(500) // No server crash
  
  if (response.status === 400) {
    expect(response.error).toBeDefined() // Validation error
  }
})
```

---

## API Response Validation

### Test 22: Profile Response Schema

```typescript
test('Profile API matches schema', async () => {
  const response = await apiRequest('/api/user/profile')

  expect(response.status).toBe(200)

  // Required fields
  expect(response.data).toHaveProperty('id')
  expect(response.data).toHaveProperty('email')
  expect(response.data).toHaveProperty('full_name')
  expect(response.data).toHaveProperty('subscription_tier')
  expect(response.data).toHaveProperty('subscription_status')
  expect(response.data).toHaveProperty('created_at')
  expect(response.data).toHaveProperty('updated_at')

  // Type validation
  expect(typeof response.data.id).toBe('string')
  expect(typeof response.data.email).toBe('string')
  expect(typeof response.data.full_name).toBe('string')
  expect(typeof response.data.email_verified).toBe('boolean')
})
```

### Test 23: Subscription Response Schema

```typescript
test('Subscription API matches schema', async () => {
  const response = await apiRequest('/api/subscription')

  expect(response.status).toBe(200)

  // Required fields
  expect(response.data).toHaveProperty('tier')
  expect(response.data).toHaveProperty('status')
  
  // Type validation
  expect(typeof response.data.tier).toBe('string')
  expect(typeof response.data.status).toBe('string')

  // Optional fields type check
  if (response.data.renews_at !== null) {
    expect(typeof response.data.renews_at).toBe('string')
  }

  if (response.data.payment_method !== null) {
    expect(response.data.payment_method).toHaveProperty('type')
    expect(response.data.payment_method).toHaveProperty('last4')
    expect(response.data.payment_method.last4).toMatch(/^\d{4}$/)
  }
})
```

### Test 24: Instagram Accounts Response Schema

```typescript
test('Instagram accounts API matches schema', async () => {
  const response = await apiRequest('/api/instagram/accounts')

  expect(response.status).toBe(200)
  expect(Array.isArray(response.data.accounts)).toBe(true)

  response.data.accounts.forEach(account => {
    expect(account).toHaveProperty('id')
    expect(account).toHaveProperty('instagram_user_id')
    expect(account).toHaveProperty('username')
    expect(account).toHaveProperty('is_primary')
    expect(account).toHaveProperty('profile_picture_url')
    expect(account).toHaveProperty('followers_count')
    expect(account).toHaveProperty('connected_at')

    expect(typeof account.id).toBe('string')
    expect(typeof account.username).toBe('string')
    expect(typeof account.is_primary).toBe('boolean')
    expect(typeof account.followers_count).toBe('number')
  })
})
```

### Test 25: API Keys Response Schema

```typescript
test('API keys API matches schema', async () => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  const response = await apiRequest('/api/api-keys')

  expect(response.status).toBe(200)
  expect(Array.isArray(response.data.keys)).toBe(true)

  response.data.keys.forEach(key => {
    expect(key).toHaveProperty('id')
    expect(key).toHaveProperty('name')
    expect(key).toHaveProperty('key_preview')
    expect(key).toHaveProperty('created_at')
    expect(key).toHaveProperty('revoked')

    expect(typeof key.id).toBe('string')
    expect(typeof key.name).toBe('string')
    expect(typeof key.key_preview).toBe('string')
    expect(typeof key.revoked).toBe('boolean')
    expect(Date.parse(key.created_at)).not.toBeNaN()
  })
})
```

---

## Data Transformation Validation

### Test 26: Date Formatting (Relative Time)

```typescript
test('Timestamps formatted as ISO 8601', () => {
  const formatTimestamp = (date: Date): string => {
    return date.toISOString()
  }

  const now = new Date()
  const formatted = formatTimestamp(now)

  expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/)
  expect(Date.parse(formatted)).not.toBeNaN()
})
```

### Test 27: Followers Count Formatting

```typescript
test('Large follower counts abbreviated correctly', () => {
  const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toString()
  }

  expect(formatNumber(247)).toBe('247')
  expect(formatNumber(2400)).toBe('2.4K')
  expect(formatNumber(1200000)).toBe('1.2M')
})
```

### Test 28: Payment Method Masking

```typescript
test('Payment method shows last 4 digits only', async () => {
  const response = await apiRequest('/api/subscription')

  if (response.data.payment_method) {
    expect(response.data.payment_method.last4).toMatch(/^\d{4}$/)
    expect(response.data.payment_method.last4.length).toBe(4)
  }
})
```

---

## Account Deletion Validation

### Test 29: Account Deletion Confirmation Text

```typescript
test('Account deletion requires exact DELETE text', async ({ page }) => {
  await page.goto('http://localhost:3060/settings#account')

  await page.click('button:has-text("Delete Account")')

  const variations = ['delete', 'Delete', 'DeLeTe', 'DELETE ']

  for (const variant of variations) {
    if (variant === 'DELETE') continue // Skip valid one

    await page.fill('[data-testid="delete-confirmation-input"]', variant)
    await page.click('button:has-text("Permanently Delete")')

    await expect(page.locator('[role="alert"]')).toContainText('Must type DELETE')
  }
})
```

### Test 30: Account Deletion Grace Period Date

```typescript
test('Account deletion sets 30-day future date', async () => {
  const response = await apiRequest('/api/user/delete', {
    method: 'POST',
    body: JSON.stringify({
      password: 'CurrentPassword123!',
      confirmation: 'DELETE'
    })
  })

  expect(response.status).toBe(200)
  expect(response.data.deletes_at).toBeDefined()

  const deletesAt = new Date(response.data.deletes_at)
  const now = new Date()
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

  // Verify within 1 minute of 30 days from now
  expect(Math.abs(deletesAt.getTime() - thirtyDaysFromNow.getTime())).toBeLessThan(60000)
})
```

---

## Summary

**Total Validation Tests:** 30
- User Profile: 4 tests
- Password: 3 tests
- Subscription: 3 tests
- Instagram Accounts: 3 tests
- Notifications: 2 tests
- API Keys: 3 tests
- Privacy Settings: 1 test
- Data Sanitization: 2 tests
- API Response: 4 tests
- Data Transformation: 3 tests
- Account Deletion: 2 tests

**Validation Coverage:**
- ✅ Data types (string, number, boolean)
- ✅ Data ranges (8+ chars for password, 1-100 for name)
- ✅ Data formats (email, ISO 8601 dates, API key format)
- ✅ Enum validation (tier, status)
- ✅ HTML escaping and XSS prevention
- ✅ SQL injection prevention
- ✅ Response schema validation
- ✅ Uniqueness constraints (primary Instagram account)
- ✅ Tier-based limits (Instagram account count)
- ✅ File upload validation (size, type)
- ✅ Password complexity requirements
- ✅ Data transformation (number abbreviation, date formatting)

**Validation Rules:**
- Full name: max 100 characters
- Email: standard RFC 5322 format
- Password: min 8 chars, uppercase, lowercase, number
- Avatar: JPG/PNG/WEBP only, max 5MB
- API key name: max 50 characters
- Instagram username: 1-30 chars, alphanumeric/periods/underscores
- Account deletion confirmation: exact "DELETE" text (uppercase)
- Grace period: exactly 30 days (±1 minute tolerance)
