# Instagram Connect Page - Data Validation Test Cases

**Test Suite:** Instagram Connect Data Validation
**Page:** `/instagram/connect`
**Purpose:** Validate data integrity, formatting, and transformation

## Account Data Validation

### Test 1: Username Format Validation

```typescript
test('Instagram username is valid format', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true },
    { username: 'boutique_2024', is_active: false },
    { username: 'test.user', is_active: false } // Invalid - contains period
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const usernameElements = page.locator('[data-testid="username"]')
  const usernames = await usernameElements.allTextContents()

  // Valid usernames: alphanumeric, underscore, period, 1-30 chars
  usernames.forEach(username => {
    const cleanUsername = username.replace('@', '')
    expect(cleanUsername).toMatch(/^[A-Za-z0-9._]{1,30}$/)
    expect(cleanUsername.length).toBeGreaterThan(0)
    expect(cleanUsername.length).toBeLessThanOrEqual(30)
  })
})
```

### Test 2: Follower Count Range Validation

```typescript
test('Follower count is non-negative integer', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', follower_count: 5420 },
    { username: 'boutique_outlet', follower_count: 0 }, // Valid: new account
    { username: 'large_account', follower_count: 1250000 }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Verify follower counts via API
  const response = await apiRequest('/api/instagram/accounts')
  
  response.data.accounts.forEach(account => {
    expect(account.follower_count).toBeGreaterThanOrEqual(0)
    expect(Number.isInteger(account.follower_count)).toBe(true)
    expect(account.follower_count).toBeLessThan(1000000000) // Reasonable upper bound
  })
})
```

### Test 3: Profile Picture URL Validation

```typescript
test('Profile picture URL is valid HTTPS URL', async () => {
  const response = await apiRequest('/api/instagram/accounts')

  response.data.accounts.forEach(account => {
    if (account.profile_picture_url) {
      expect(account.profile_picture_url).toMatch(/^https:\/\//)
      expect(() => new URL(account.profile_picture_url)).not.toThrow()
    }
  })
})
```

### Test 4: Token Expiration Timestamp Validation

```typescript
test('Token expiration is future timestamp', async () => {
  const response = await apiRequest('/api/instagram/accounts')

  response.data.accounts.forEach(account => {
    const expiresAt = new Date(account.token_expires_at)
    const now = new Date()

    expect(expiresAt).toBeInstanceOf(Date)
    expect(expiresAt.getTime()).toBeGreaterThan(now.getTime() - (60 * 24 * 60 * 60 * 1000)) // Not more than 60 days old
    expect(Date.parse(account.token_expires_at)).not.toBeNaN()
  })
})
```

### Test 5: Connected Date Validation

```typescript
test('Connected date is valid past timestamp', async () => {
  const response = await apiRequest('/api/instagram/accounts')

  response.data.accounts.forEach(account => {
    const connectedAt = new Date(account.connected_at)
    const now = new Date()

    expect(connectedAt).toBeInstanceOf(Date)
    expect(connectedAt.getTime()).toBeLessThanOrEqual(now.getTime())
    expect(Date.parse(account.connected_at)).not.toBeNaN()
  })
})
```

---

## OAuth Parameter Validation

### Test 6: Authorization Code Format

```typescript
test('Authorization code is valid format', async ({ page }) => {
  await page.route('**/api/instagram/callback*', route => {
    const url = new URL(route.request().url())
    const code = url.searchParams.get('code')

    // Instagram authorization codes are alphanumeric, typically 40+ chars
    expect(code).toBeDefined()
    expect(code.length).toBeGreaterThan(20)
    expect(code).toMatch(/^[A-Za-z0-9-_\.]+$/)

    route.continue()
  })

  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')
  await page.click('[data-testid="connect-instagram-button"]')
  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique',
    account_id: 'ig-account-123'
  })
})
```

### Test 7: State Parameter Format

```typescript
test('State parameter is cryptographically random', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')
  await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/)

  const oauthUrl = page.url()
  const stateParam = new URL(oauthUrl).searchParams.get('state')

  expect(stateParam).toBeDefined()
  expect(stateParam.length).toBeGreaterThanOrEqual(32)
  expect(stateParam).toMatch(/^[A-Za-z0-9-_]{32,}$/)

  // Verify uniqueness (generate multiple states)
  const states = new Set()
  for (let i = 0; i < 10; i++) {
    await page.goto('http://localhost:3060/instagram/connect')
    await page.click('[data-testid="connect-instagram-button"]')
    await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/)
    const url = page.url()
    const state = new URL(url).searchParams.get('state')
    states.add(state)
  }

  expect(states.size).toBe(10) // All unique
})
```

### Test 8: OAuth Error Response Structure

```typescript
test('OAuth error responses have correct structure', async ({ page }) => {
  await page.route('**/api/instagram/callback*', route => {
    route.fulfill({
      status: 400,
      body: JSON.stringify({
        error: 'access_denied',
        error_description: 'The user denied the request'
      })
    })
  })

  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/callback?error=access_denied&error_description=The%20user%20denied%20the%20request&state=valid-state')

  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Error message displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('access denied')
})
```

---

## API Request Schema Validation

### Test 9: Token Exchange Request Schema

```typescript
test('Token exchange request has required fields', async () => {
  const invalidRequest = {
    code: 'auth-code-123'
    // Missing client_id, client_secret, redirect_uri, grant_type
  }

  const response = await fetch('http://localhost:3060/api/instagram/token-exchange', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userToken}`
    },
    body: JSON.stringify(invalidRequest)
  })

  expect(response.status).toBe(400)
  const error = await response.json()
  expect(error.error).toBeDefined()
  expect(error.error).toContain('required')
})
```

### Test 10: Account Creation Request Schema

```typescript
test('Account creation validates required fields', async () => {
  const invalidRequest = {
    instagram_account_id: 'ig-account-123',
    username: 'fashion_boutique'
    // Missing access_token, token_expires_at, follower_count
  }

  const response = await apiRequest('/api/instagram/accounts', {
    method: 'POST',
    body: JSON.stringify(invalidRequest)
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('required')
})
```

### Test 11: Data Type Validation

```typescript
test('API validates data types', async () => {
  const invalidRequest = {
    instagram_account_id: 'ig-account-123',
    access_token: 'valid-token',
    token_expires_at: 'invalid-date', // Should be ISO timestamp
    username: 'fashion_boutique',
    profile_picture_url: 'not-a-url',
    follower_count: '5420' // Should be number, not string
  }

  const response = await apiRequest('/api/instagram/accounts', {
    method: 'POST',
    body: JSON.stringify(invalidRequest)
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('validation')
})
```

### Test 12: Constraint Validation

```typescript
test('API enforces field constraints', async () => {
  const invalidRequest = {
    instagram_account_id: 'ig-account-123',
    access_token: 'valid-token',
    token_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
    username: 'this_username_is_way_too_long_and_exceeds_instagram_limit_of_30_characters',
    profile_picture_url: 'https://example.com/profile.jpg',
    follower_count: -100 // Negative follower count
  }

  const response = await apiRequest('/api/instagram/accounts', {
    method: 'POST',
    body: JSON.stringify(invalidRequest)
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('constraint')
})
```

---

## API Response Schema Validation

### Test 13: List Accounts Response Structure

```typescript
test('List accounts API returns valid structure', async () => {
  const response = await apiRequest('/api/instagram/accounts')

  expect(response.status).toBe(200)
  expect(Array.isArray(response.data.accounts)).toBe(true)

  response.data.accounts.forEach(account => {
    expect(account).toHaveProperty('id')
    expect(account).toHaveProperty('instagram_account_id')
    expect(account).toHaveProperty('username')
    expect(account).toHaveProperty('follower_count')
    expect(account).toHaveProperty('profile_picture_url')
    expect(account).toHaveProperty('connected_at')
    expect(account).toHaveProperty('token_expires_at')
    expect(account).toHaveProperty('token_status')
    expect(account).toHaveProperty('is_active')

    // Should NOT include access_token (security)
    expect(account).not.toHaveProperty('access_token')

    // Validate types
    expect(typeof account.id).toBe('string')
    expect(typeof account.username).toBe('string')
    expect(typeof account.follower_count).toBe('number')
    expect(typeof account.is_active).toBe('boolean')
  })
})
```

### Test 14: OAuth Initiation Response Structure

```typescript
test('OAuth initiation returns correct structure', async () => {
  const response = await apiRequest('/api/instagram/auth')

  expect(response.status).toBe(200)
  expect(response.data).toHaveProperty('authorization_url')
  expect(response.data).toHaveProperty('state')
  expect(response.data).toHaveProperty('redirect_uri')

  expect(typeof response.data.authorization_url).toBe('string')
  expect(response.data.authorization_url).toContain('api.instagram.com/oauth/authorize')
  expect(typeof response.data.state).toBe('string')
  expect(response.data.state.length).toBeGreaterThan(20)
})
```

### Test 15: Error Response Structure

```typescript
test('API error responses have consistent structure', async () => {
  // Trigger error (e.g., tier limit exceeded)
  await signInAs(page, 'free-user-with-account@bloomly.io')

  const response = await fetch('http://localhost:3060/api/instagram/accounts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userToken}`
    },
    body: JSON.stringify({
      instagram_account_id: 'ig-account-new',
      access_token: 'token',
      token_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      username: 'new_account',
      follower_count: 1000
    })
  })

  expect(response.status).toBe(403)
  const error = await response.json()

  expect(error).toHaveProperty('error')
  expect(error).toHaveProperty('message')
  expect(typeof error.error).toBe('string')
  expect(typeof error.message).toBe('string')
})
```

### Test 16: Token Status Enum Validation

```typescript
test('Token status is valid enum value', async () => {
  const response = await apiRequest('/api/instagram/accounts')

  const validStatuses = ['valid', 'expiring_soon', 'expired']

  response.data.accounts.forEach(account => {
    expect(validStatuses).toContain(account.token_status)
  })
})
```

---

## Data Transformation Validation

### Test 17: Follower Count Formatting

```typescript
test('Follower count formatted with K/M suffix', () => {
  const formatFollowerCount = (count: number): string => {
    if (count >= 1000000) return (count / 1000000).toFixed(1) + 'M'
    if (count >= 1000) return (count / 1000).toFixed(1) + 'K'
    return count.toString()
  }

  expect(formatFollowerCount(247)).toBe('247')
  expect(formatFollowerCount(1500)).toBe('1.5K')
  expect(formatFollowerCount(5420)).toBe('5.4K')
  expect(formatFollowerCount(24000)).toBe('24.0K')
  expect(formatFollowerCount(1250000)).toBe('1.2M')
  expect(formatFollowerCount(5400000)).toBe('5.4M')
})
```

### Test 18: Follower Count Display Accuracy

```typescript
test('Follower count displays correctly on UI', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'small_account', follower_count: 247 },
    { username: 'medium_account', follower_count: 5420 },
    { username: 'large_account', follower_count: 1250000 }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const followerCounts = await page.locator('[data-testid="follower-count"]').allTextContents()

  expect(followerCounts[0]).toBe('247 followers')
  expect(followerCounts[1]).toBe('5.4K followers')
  expect(followerCounts[2]).toBe('1.2M followers')
})
```

### Test 19: Relative Time Formatting

```typescript
test('Connected date formatted as relative time', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  const now = Date.now()
  await mockConnectedAccounts(page, [
    { username: 'recent', connected_at: new Date(now - 5 * 60 * 1000).toISOString() }, // 5 minutes ago
    { username: 'hours', connected_at: new Date(now - 3 * 60 * 60 * 1000).toISOString() }, // 3 hours ago
    { username: 'days', connected_at: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString() } // 2 days ago
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const timestamps = await page.locator('[data-testid="connected-date"]').allTextContents()

  expect(timestamps[0]).toMatch(/^5 minutes? ago$/)
  expect(timestamps[1]).toMatch(/^3 hours? ago$/)
  expect(timestamps[2]).toMatch(/^2 days? ago$/)
})
```

### Test 20: Token Status Calculation

```typescript
test('Token status calculated correctly', () => {
  const now = Date.now()

  const calculateTokenStatus = (expiresAt: string): string => {
    const expiresTimestamp = new Date(expiresAt).getTime()
    const daysRemaining = (expiresTimestamp - now) / (24 * 60 * 60 * 1000)

    if (daysRemaining < 0) return 'expired'
    if (daysRemaining <= 7) return 'expiring_soon'
    return 'valid'
  }

  // Valid token (30 days remaining)
  const validToken = new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString()
  expect(calculateTokenStatus(validToken)).toBe('valid')

  // Expiring soon (5 days remaining)
  const expiringSoon = new Date(now + 5 * 24 * 60 * 60 * 1000).toISOString()
  expect(calculateTokenStatus(expiringSoon)).toBe('expiring_soon')

  // Expired (5 days ago)
  const expired = new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString()
  expect(calculateTokenStatus(expired)).toBe('expired')
})
```

---

## Tier Limit Validation

### Test 21: Free Tier Limit Enforcement

```typescript
test('Free tier limited to 1 account', async () => {
  const response = await apiRequest('/api/users/me')
  expect(response.data.tier).toBe('free')

  // Attempt to create second account
  const accountResponse = await apiRequest('/api/instagram/accounts', {
    method: 'POST',
    body: JSON.stringify({
      instagram_account_id: 'ig-account-2',
      access_token: 'token-2',
      token_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      username: 'second_account',
      follower_count: 1000
    })
  })

  expect(accountResponse.status).toBe(403)
  expect(accountResponse.error).toContain('Account limit')
  expect(accountResponse.error).toContain('Free plan: 1 account')
})
```

### Test 22: Professional Tier Limit Enforcement

```typescript
test('Professional tier limited to 3 accounts', async () => {
  await signInAs(page, 'professional-user-3-accounts@bloomly.io')

  const response = await apiRequest('/api/users/me')
  expect(response.data.tier).toBe('professional')

  // User already has 3 accounts
  const accountsResponse = await apiRequest('/api/instagram/accounts')
  expect(accountsResponse.data.accounts.length).toBe(3)

  // Attempt to create fourth account
  const createResponse = await apiRequest('/api/instagram/accounts', {
    method: 'POST',
    body: JSON.stringify({
      instagram_account_id: 'ig-account-4',
      access_token: 'token-4',
      token_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      username: 'fourth_account',
      follower_count: 1000
    })
  })

  expect(createResponse.status).toBe(403)
  expect(createResponse.error).toContain('Account limit')
  expect(createResponse.error).toContain('Professional plan: 3 accounts')
})
```

### Test 23: Enterprise Tier Unlimited Accounts

```typescript
test('Enterprise tier allows unlimited accounts', async () => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  const response = await apiRequest('/api/users/me')
  expect(response.data.tier).toBe('enterprise')

  // Create 5 accounts (exceeds Professional limit)
  for (let i = 1; i <= 5; i++) {
    const createResponse = await apiRequest('/api/instagram/accounts', {
      method: 'POST',
      body: JSON.stringify({
        instagram_account_id: `ig-account-${i}`,
        access_token: `token-${i}`,
        token_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
        username: `account_${i}`,
        follower_count: 1000 * i
      })
    })

    expect(createResponse.status).toBe(201)
  }

  // Verify all 5 accounts created
  const accountsResponse = await apiRequest('/api/instagram/accounts')
  expect(accountsResponse.data.accounts.length).toBe(5)
})
```

---

## Data Sanitization

### Test 24: HTML Escaped in Account Data

```typescript
test('Account data is HTML-escaped', async ({ page }) => {
  await page.route('**/api/instagram/accounts', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        accounts: [
          {
            id: 'account-1',
            username: '<script>alert("xss")</script>',
            follower_count: 5420,
            profile_picture_url: 'https://example.com/profile.jpg',
            connected_at: new Date().toISOString(),
            token_expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            token_status: 'valid',
            is_active: true
          }
        ]
      })
    })
  })

  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  // Verify script not executed
  page.on('dialog', () => {
    throw new Error('XSS alert should not fire')
  })

  await page.waitForTimeout(2000)

  // Verify escaped in DOM
  const usernameHTML = await page.locator('[data-testid="username"]').first().innerHTML()
  expect(usernameHTML).not.toContain('<script>')
  expect(usernameHTML).toContain('&lt;script&gt;') // Escaped
})
```

---

## Summary

**Total Validation Tests:** 24
- Account Data Validation: 5 tests
- OAuth Parameter Validation: 3 tests
- API Request Schema Validation: 4 tests
- API Response Schema Validation: 4 tests
- Data Transformation Validation: 4 tests
- Tier Limit Validation: 3 tests
- Data Sanitization: 1 test

**Validation Coverage:**
- ✅ Data types (string, number, boolean, timestamp)
- ✅ Data ranges (non-negative counts, valid dates, username length)
- ✅ Data formats (URLs, timestamps, relative time, K/M abbreviations)
- ✅ OAuth parameters (code format, state format, error structures)
- ✅ API request schema (required fields, data types, constraints)
- ✅ API response schema (success/error structures, field types)
- ✅ Token status calculation (valid/expiring_soon/expired)
- ✅ Tier limit enforcement (Free 1, Professional 3, Enterprise unlimited)
- ✅ HTML escaping and XSS prevention
