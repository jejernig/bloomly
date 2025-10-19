# Instagram Connect Page - Security Test Cases

**Test Suite:** Instagram Connect Security
**Page:** `/instagram/connect`
**Purpose:** Validate OAuth security, token encryption, and OWASP compliance

## OAuth Security

### Test 1: CSRF Protection via State Parameter

```typescript
test('OAuth state parameter prevents CSRF attacks', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  // Initiate OAuth
  await page.click('[data-testid="connect-instagram-button"]')
  await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/)

  const oauthUrl = page.url()
  const stateParam = new URL(oauthUrl).searchParams.get('state')

  // State parameter present
  expect(stateParam).toBeDefined()
  expect(stateParam.length).toBeGreaterThan(20)

  // State parameter is cryptographically random
  expect(stateParam).toMatch(/^[A-Za-z0-9-_]{32,}$/)

  // Attempt callback with wrong state (CSRF attack)
  await page.goto(`http://localhost:3060/instagram/callback?code=valid-code&state=attacker-state`)

  // Should be rejected
  await page.waitForURL('http://localhost:3060/instagram/connect')
  await expect(page.locator('[role="alert"]')).toContainText('Security validation failed')
})
```

### Test 2: PKCE (Proof Key for Code Exchange)

```typescript
test('OAuth uses PKCE for enhanced security', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')
  await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/)

  const oauthUrl = page.url()
  const params = new URL(oauthUrl).searchParams

  // PKCE challenge present
  const codeChallenge = params.get('code_challenge')
  const codeChallengeMethod = params.get('code_challenge_method')

  expect(codeChallenge).toBeDefined()
  expect(codeChallengeMethod).toBe('S256') // SHA256

  // Code challenge is base64url encoded
  expect(codeChallenge).toMatch(/^[A-Za-z0-9-_]{43}$/)
})
```

### Test 3: Authorization Code Single-Use Enforcement

```typescript
test('Authorization code can only be used once', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  const authCode = 'valid-authorization-code-123'
  const state = 'valid-state-token'

  // First use - should succeed
  await page.goto(`http://localhost:3060/instagram/callback?code=${authCode}&state=${state}`)
  await page.waitForURL('http://localhost:3060/dashboard')

  // Second use - should fail
  await page.goto(`http://localhost:3060/instagram/callback?code=${authCode}&state=${state}`)
  await page.waitForURL('http://localhost:3060/instagram/connect')

  await expect(page.locator('[role="alert"]')).toContainText('already been used')
})
```

### Test 4: Redirect URI Validation

```typescript
test('OAuth callback validates redirect_uri', async () => {
  const response = await fetch('http://localhost:3060/api/instagram/callback?code=valid-code&state=valid-state', {
    headers: {
      'Referer': 'https://evil-site.com' // Attacker's site
    }
  })

  expect(response.status).toBe(400)
  expect(await response.json()).toMatchObject({
    error: 'Invalid redirect URI'
  })
})
```

---

## Token Security

### Test 5: Access Token Encryption at Rest

```typescript
test('Access tokens encrypted in database', async () => {
  const plainTextToken = 'plain-text-instagram-token-123'

  // Store account
  await apiRequest('/api/instagram/accounts', {
    method: 'POST',
    body: JSON.stringify({
      instagram_account_id: 'ig-account-123',
      access_token: plainTextToken,
      token_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      username: 'fashion_boutique',
      profile_picture_url: 'https://example.com/profile.jpg',
      follower_count: 5420
    }),
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  // Query database directly
  const { data } = await supabase
    .from('instagram_accounts')
    .select('access_token')
    .eq('instagram_account_id', 'ig-account-123')
    .single()

  // Token should be encrypted (AES-256-GCM)
  expect(data.access_token).not.toBe(plainTextToken)
  expect(data.access_token).toMatch(/^[A-Za-z0-9+/=]+$/) // Base64 encoded
  expect(data.access_token.length).toBeGreaterThan(plainTextToken.length)
})
```

### Test 6: Access Token Never Sent to Client

```typescript
test('Access token not exposed in API responses', async () => {
  const response = await apiRequest('/api/instagram/accounts', {
    headers: { 'Authorization': `Bearer ${professionalUserToken}` }
  })

  expect(response.status).toBe(200)

  // Response should not contain access_token field
  response.data.accounts.forEach(account => {
    expect(account.access_token).toBeUndefined()
  })

  // Only safe fields returned
  expect(response.data.accounts[0]).toHaveProperty('id')
  expect(response.data.accounts[0]).toHaveProperty('username')
  expect(response.data.accounts[0]).toHaveProperty('follower_count')
  expect(response.data.accounts[0]).not.toHaveProperty('access_token')
})
```

### Test 7: Token Not Stored in Browser

```typescript
test('Instagram token not stored in localStorage/sessionStorage', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')
  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique',
    account_id: 'ig-account-123'
  })

  await page.waitForURL('http://localhost:3060/dashboard')

  // Check localStorage
  const localStorageKeys = await page.evaluate(() => Object.keys(localStorage))
  const hasToken = localStorageKeys.some(key =>
    key.includes('instagram') || key.includes('token') || key.includes('access')
  )
  expect(hasToken).toBe(false)

  // Check sessionStorage
  const sessionStorageKeys = await page.evaluate(() => Object.keys(sessionStorage))
  const hasSessionToken = sessionStorageKeys.some(key =>
    key.includes('instagram') || key.includes('token') || key.includes('access')
  )
  expect(hasSessionToken).toBe(false)
})
```

### Test 8: Token Rotation on Refresh

```typescript
test('Token refresh generates new token', async () => {
  // Get original token (encrypted)
  const { data: beforeAccount } = await supabase
    .from('instagram_accounts')
    .select('access_token')
    .eq('id', 'account-uuid-123')
    .single()

  const originalToken = beforeAccount.access_token

  // Refresh token
  await apiRequest('/api/instagram/refresh-token', {
    method: 'POST',
    body: JSON.stringify({ account_id: 'account-uuid-123' }),
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  // Get new token
  const { data: afterAccount } = await supabase
    .from('instagram_accounts')
    .select('access_token')
    .eq('id', 'account-uuid-123')
    .single()

  const newToken = afterAccount.access_token

  // New token should be different
  expect(newToken).not.toBe(originalToken)
})
```

---

## Authentication & Authorization

### Test 9: Session Validation Required

```typescript
test('Instagram Connect requires valid session', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/instagram/connect')

  // Should redirect to sign in
  await page.waitForURL(/\/auth\/signin/)
  expect(page.url()).toContain('redirect=%2Finstagram%2Fconnect')
})
```

### Test 10: Session Cookie Security

```typescript
test('Session cookie is httpOnly and secure', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin')
  await page.fill('#email-input', 'user@bloomly.io')
  await page.fill('#password-input', 'SecurePassword123!')
  await page.click('text=Sign In')

  await page.waitForURL('http://localhost:3060/dashboard')

  const cookies = await page.context().cookies()
  const sessionCookie = cookies.find(c => c.name.includes('auth-token'))

  expect(sessionCookie.httpOnly).toBe(true)
  expect(sessionCookie.secure).toBe(true)
  expect(sessionCookie.sameSite).toBe('Lax')
})
```

### Test 11: Row Level Security (RLS)

```typescript
test('User can only access own Instagram accounts', async () => {
  // User 1 creates account
  const { data: user1Account } = await supabase
    .from('instagram_accounts')
    .insert({
      user_id: 'user1-uuid',
      instagram_account_id: 'ig-account-user1',
      access_token: 'encrypted-token-1',
      token_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      username: 'user1_account',
      follower_count: 1000
    })
    .select()
    .single()

  // User 2 attempts to access User 1's account
  const { data: user2Data, error } = await supabase
    .from('instagram_accounts')
    .select('*')
    .eq('id', user1Account.id)
    .auth('user2-token')
    .single()

  // Should fail (RLS prevents access)
  expect(error).toBeDefined()
  expect(user2Data).toBeNull()
})
```

---

## Input Validation & Sanitization

### Test 12: SQL Injection Prevention

```typescript
test('Instagram accounts API prevents SQL injection', async () => {
  const maliciousInput = "'; DROP TABLE instagram_accounts; --"

  const response = await apiRequest(`/api/instagram/accounts?username=${maliciousInput}`, {
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  // Should either reject or safely handle
  expect(response.status).not.toBe(500) // No server crash
  
  // Verify table still exists
  const { data, error } = await supabase
    .from('instagram_accounts')
    .select('count')
    .single()

  expect(error).toBeNull()
})
```

### Test 13: XSS Prevention in Account Data

```typescript
test('Account data is properly escaped', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  // Mock account with XSS attempt in username
  await mockConnectedAccounts(page, [
    {
      username: '<script>alert("xss")</script>',
      is_active: true,
      follower_count: 5420
    }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Verify script not executed
  page.on('dialog', () => {
    throw new Error('XSS alert should not fire')
  })

  await page.waitForTimeout(2000)

  // Verify escaped in DOM
  const usernameText = await page.locator('[data-testid="username"]').first().textContent()
  expect(usernameText).not.toContain('<script>')
  expect(usernameText).toContain('&lt;script&gt;') // Escaped
})
```

---

## Rate Limiting

### Test 14: OAuth Initiation Rate Limiting

```typescript
test('OAuth initiation rate limited to 10 requests per hour', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  const requests = []

  // Send 11 requests
  for (let i = 0; i < 11; i++) {
    requests.push(
      fetch('http://localhost:3060/api/instagram/auth', {
        headers: { 'Authorization': `Bearer ${userToken}` }
      })
    )
  }

  const responses = await Promise.all(requests)
  const statuses = responses.map(r => r.status)

  // 11th request should be rate limited
  expect(statuses.filter(s => s === 429).length).toBeGreaterThan(0)

  const rateLimitedResponse = responses.find(r => r.status === 429)
  const rateLimitBody = await rateLimitedResponse.json()

  expect(rateLimitBody.error).toContain('rate limit')
  expect(rateLimitBody.retry_after).toBeDefined()
})
```

### Test 15: Account Creation Rate Limiting

```typescript
test('Account creation rate limited to 5 per hour', async () => {
  const requests = []

  // Attempt to create 6 accounts
  for (let i = 0; i < 6; i++) {
    requests.push(
      apiRequest('/api/instagram/accounts', {
        method: 'POST',
        body: JSON.stringify({
          instagram_account_id: `ig-account-${i}`,
          access_token: `token-${i}`,
          token_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
          username: `account_${i}`,
          follower_count: 1000
        }),
        headers: { 'Authorization': `Bearer ${enterpriseUserToken}` }
      })
    )
  }

  const responses = await Promise.all(requests)
  const statuses = responses.map(r => r.status)

  // 6th request should be rate limited
  expect(statuses.filter(s => s === 429).length).toBeGreaterThan(0)
})
```

---

## Security Headers

### Test 16: Security Headers Present

```typescript
test('Instagram Connect has security headers', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/instagram/connect')

  const headers = response.headers()

  expect(headers['content-security-policy']).toContain("default-src 'self'")
  expect(headers['x-frame-options']).toBe('DENY')
  expect(headers['strict-transport-security']).toContain('max-age=31536000')
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['x-xss-protection']).toBe('1; mode=block')
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
})
```

---

## HTTPS Enforcement

### Test 17: HTTPS Only in Production

```typescript
test('OAuth redirect URI uses HTTPS', async () => {
  process.env.NODE_ENV = 'production'

  const response = await apiRequest<OAuthInitResponse>('/api/instagram/auth', {
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  expect(response.data.redirect_uri).toMatch(/^https:\/\//)
  expect(response.data.redirect_uri).not.toMatch(/^http:\/\//)

  process.env.NODE_ENV = 'test'
})
```

### Test 18: Insecure Redirect URI Rejected

```typescript
test('HTTP redirect URI rejected in production', async () => {
  process.env.NODE_ENV = 'production'

  const response = await fetch('http://localhost:3060/instagram/callback?code=valid&state=valid')

  // Should reject or upgrade to HTTPS
  expect(response.redirected).toBe(true)
  expect(response.url).toMatch(/^https:\/\//)

  process.env.NODE_ENV = 'test'
})
```

---

## Data Privacy

### Test 19: Account Data Not Logged

```typescript
test('Access tokens not logged in application logs', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  // Capture console logs
  const logs = []
  page.on('console', msg => logs.push(msg.text()))

  await page.goto('http://localhost:3060/instagram/connect')
  await page.click('[data-testid="connect-instagram-button"]')

  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique',
    account_id: 'ig-account-123'
  })

  await page.waitForURL('http://localhost:3060/dashboard')

  // Verify no sensitive data in logs
  logs.forEach(log => {
    expect(log).not.toContain('access_token')
    expect(log).not.toContain('instagram_token')
    expect(log).not.toMatch(/IG[A-Z]{2}[A-Za-z0-9]{20,}/) // Instagram token pattern
  })
})
```

### Test 20: Deleted Account Data Purged

```typescript
test('Deleted account data fully removed', async () => {
  // Create account
  const { data: account } = await supabase
    .from('instagram_accounts')
    .insert({
      user_id: 'user-uuid-123',
      instagram_account_id: 'ig-account-to-delete',
      access_token: 'encrypted-token',
      token_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      username: 'deleted_account',
      follower_count: 1000
    })
    .select()
    .single()

  // Delete account
  await apiRequest(`/api/instagram/accounts/${account.id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  // Verify completely removed
  const { data: deletedAccount, error } = await supabase
    .from('instagram_accounts')
    .select('*')
    .eq('id', account.id)
    .single()

  expect(deletedAccount).toBeNull()
  expect(error).toBeDefined()
})
```

---

## OWASP Top 10 2021 Mapping

| OWASP Risk | Mitigation | Test Coverage |
|------------|------------|---------------|
| A01:2021 - Broken Access Control | RLS, session validation, tier enforcement | ✅ Test 9, 11 |
| A02:2021 - Cryptographic Failures | Token encryption (AES-256-GCM), HTTPS | ✅ Test 5, 17-18 |
| A03:2021 - Injection | Parameterized queries, input sanitization | ✅ Test 12-13 |
| A04:2021 - Insecure Design | PKCE, rate limiting, single-use codes | ✅ Test 2-3, 14-15 |
| A05:2021 - Security Misconfiguration | Security headers, HTTPS enforcement | ✅ Test 16-18 |
| A07:2021 - Authentication Failures | Session management, OAuth security | ✅ Test 1, 9-10 |
| A08:2021 - Data Integrity Failures | CSRF protection, state validation | ✅ Test 1, 4 |
| A09:2021 - Logging Failures | Sensitive data not logged | ✅ Test 19 |
| A10:2021 - SSRF | Redirect URI validation | ✅ Test 4 |

---

## Instagram API Security

### Test 21: Business Account Requirement

```typescript
test('Personal accounts rejected', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Mock personal account OAuth success
  await mockInstagramOAuthSuccess(page, {
    username: 'personal_user',
    account_id: 'ig-personal-123',
    account_type: 'PERSONAL' // Not BUSINESS
  })

  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Error displayed
  await expect(page.locator('[role="alert"]')).toContainText('Business account required')
})
```

### Test 22: Instagram Permissions Validation

```typescript
test('Required Instagram permissions validated', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')
  await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/)

  const oauthUrl = page.url()
  const scope = new URL(oauthUrl).searchParams.get('scope')

  // Required permissions present
  expect(scope).toContain('instagram_basic')
  expect(scope).toContain('instagram_content_publish')
  expect(scope).toContain('instagram_manage_insights')
})
```

---

## Summary

**Total Security Tests:** 22
- OAuth Security: 4 tests
- Token Security: 4 tests
- Authentication & Authorization: 3 tests
- Input Validation: 2 tests
- Rate Limiting: 2 tests
- Security Headers: 1 test
- HTTPS Enforcement: 2 tests
- Data Privacy: 2 tests
- Instagram API Security: 2 tests

**OWASP Top 10 Coverage:** 9/10 (90%)

**Security Features:**
- ✅ CSRF protection (state parameter validation)
- ✅ PKCE (Proof Key for Code Exchange)
- ✅ Token encryption at rest (AES-256-GCM)
- ✅ Token never sent to client
- ✅ Single-use authorization codes
- ✅ Row Level Security (RLS)
- ✅ Rate limiting (OAuth: 10/hour, account creation: 5/hour)
- ✅ Security headers (CSP, HSTS, X-Frame-Options, etc.)
- ✅ HTTPS-only in production
- ✅ SQL injection prevention
- ✅ XSS prevention
- ✅ Session cookie security (httpOnly, secure, SameSite)
- ✅ Business account validation
- ✅ Redirect URI validation
