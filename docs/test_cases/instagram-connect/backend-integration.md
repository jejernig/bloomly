# Instagram Connect Page - Backend Integration Test Cases

**Test Suite:** Instagram Connect API Integration
**Page:** `/instagram/connect`
**Purpose:** Validate API endpoints, OAuth flow, and data persistence

## OAuth Initiation Endpoint

### 1. Initiate OAuth Flow

**GET** `/api/instagram/auth`
**Auth:** Required (Bearer token)

**Query Parameters:**
```typescript
interface OAuthInitParams {
  return?: string // Optional return page after connection
}
```

**Response Schema:**
```typescript
interface OAuthInitResponse {
  authorization_url: string // Instagram OAuth URL
  state: string // CSRF token for validation
  redirect_uri: string // Callback URL
}
```

**Test Cases:**

#### Test 1.1: OAuth Initiation Success

```typescript
test('OAuth initiation returns authorization URL', async () => {
  const response = await apiRequest<OAuthInitResponse>('/api/instagram/auth', {
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  expect(response.status).toBe(200)
  expect(response.data.authorization_url).toContain('api.instagram.com/oauth/authorize')
  expect(response.data.authorization_url).toContain(`client_id=${INSTAGRAM_APP_ID}`)
  expect(response.data.authorization_url).toContain('scope=instagram_basic,instagram_content_publish,instagram_manage_insights')
  expect(response.data.state).toBeDefined()
  expect(response.data.state.length).toBeGreaterThan(20) // CSRF token
  expect(response.data.redirect_uri).toContain('/instagram/callback')
})
```

#### Test 1.2: OAuth Initiation Unauthorized (401)

```typescript
test('OAuth initiation requires authentication', async () => {
  const response = await fetch('http://localhost:3060/api/instagram/auth')

  expect(response.status).toBe(401)
  expect(await response.json()).toEqual({ error: 'Unauthorized' })
})
```

#### Test 1.3: OAuth Initiation with Return Parameter

```typescript
test('OAuth initiation preserves return parameter', async () => {
  const response = await apiRequest<OAuthInitResponse>('/api/instagram/auth?return=analytics', {
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  expect(response.status).toBe(200)
  expect(response.data.redirect_uri).toContain('return=analytics')
})
```

---

## OAuth Callback Endpoint

### 2. OAuth Callback Handler

**GET** `/api/instagram/callback`
**Auth:** Required (session-based)

**Query Parameters:**
```typescript
interface OAuthCallbackParams {
  code: string // Authorization code from Instagram
  state: string // CSRF token for validation
  error?: string // Optional error from Instagram
  error_reason?: string
  error_description?: string
}
```

**Response:** Redirect to `/dashboard` or `/instagram/connect` with success/error message

**Test Cases:**

#### Test 2.1: Successful OAuth Callback

```typescript
test('OAuth callback processes valid authorization code', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  // Initiate OAuth
  const { data: oauthInit } = await apiRequest<OAuthInitResponse>('/api/instagram/auth')

  // Mock Instagram OAuth callback
  await page.goto(`http://localhost:3060/instagram/callback?code=valid-code-123&state=${oauthInit.state}`)

  // Should redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')

  // Success message displayed
  await expect(page.locator('[role="alert"]')).toContainText('Instagram account connected')
})
```

#### Test 2.2: OAuth Callback with Invalid State (CSRF)

```typescript
test('OAuth callback rejects mismatched state parameter', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  // Valid code but wrong state
  await page.goto('http://localhost:3060/instagram/callback?code=valid-code&state=wrong-state-token')

  // Should redirect to Instagram Connect with error
  await page.waitForURL('http://localhost:3060/instagram/connect')

  await expect(page.locator('[role="alert"]')).toContainText('Security validation failed')
})
```

#### Test 2.3: OAuth Callback with Error

```typescript
test('OAuth callback handles Instagram error response', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  // Instagram error callback
  await page.goto('http://localhost:3060/instagram/callback?error=access_denied&error_reason=user_denied&error_description=The+user+denied+your+request&state=valid-state')

  // Should redirect to Instagram Connect with error message
  await page.waitForURL('http://localhost:3060/instagram/connect')

  await expect(page.locator('[role="alert"]')).toContainText('cancelled')
})
```

---

## Token Exchange API

### 3. Exchange Authorization Code for Access Token

**POST** `/api/instagram/token-exchange`
**Auth:** Required
**Called internally by callback handler**

**Request Schema:**
```typescript
interface TokenExchangeRequest {
  code: string // Authorization code from Instagram
  redirect_uri: string
}
```

**Response Schema:**
```typescript
interface TokenExchangeResponse {
  access_token: string // Short-lived access token (1 hour)
  user_id: string // Instagram user ID
}
```

**Test Cases:**

#### Test 3.1: Token Exchange Success

```typescript
test('Token exchange returns short-lived access token', async () => {
  const response = await apiRequest<TokenExchangeResponse>('/api/instagram/token-exchange', {
    method: 'POST',
    body: JSON.stringify({
      code: 'valid-authorization-code-123',
      redirect_uri: 'http://localhost:3060/instagram/callback'
    }),
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  expect(response.status).toBe(200)
  expect(response.data.access_token).toBeDefined()
  expect(response.data.access_token.length).toBeGreaterThan(50)
  expect(response.data.user_id).toBeDefined()
})
```

#### Test 3.2: Token Exchange with Expired Code

```typescript
test('Token exchange fails with expired authorization code', async () => {
  const response = await apiRequest('/api/instagram/token-exchange', {
    method: 'POST',
    body: JSON.stringify({
      code: 'expired-code-123',
      redirect_uri: 'http://localhost:3060/instagram/callback'
    }),
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('expired')
})
```

---

## Long-Lived Token Exchange

### 4. Exchange Short-Lived for Long-Lived Token

**POST** `/api/instagram/long-lived-token`
**Auth:** Required
**Called internally after short-lived token obtained**

**Request Schema:**
```typescript
interface LongLivedTokenRequest {
  access_token: string // Short-lived token from previous step
}
```

**Response Schema:**
```typescript
interface LongLivedTokenResponse {
  access_token: string // Long-lived token (60 days)
  token_type: 'bearer'
  expires_in: number // Seconds until expiration (60 days)
}
```

**Test Cases:**

#### Test 4.1: Long-Lived Token Exchange Success

```typescript
test('Long-lived token exchange returns 60-day token', async () => {
  const response = await apiRequest<LongLivedTokenResponse>('/api/instagram/long-lived-token', {
    method: 'POST',
    body: JSON.stringify({
      access_token: 'short-lived-token-123'
    }),
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  expect(response.status).toBe(200)
  expect(response.data.access_token).toBeDefined()
  expect(response.data.token_type).toBe('bearer')
  expect(response.data.expires_in).toBe(60 * 24 * 60 * 60) // 60 days in seconds
})
```

---

## Account Storage

### 5. Store Connected Account

**POST** `/api/instagram/accounts`
**Auth:** Required

**Request Schema:**
```typescript
interface CreateAccountRequest {
  instagram_account_id: string
  access_token: string // Encrypted before storage
  token_expires_at: string // ISO timestamp
  username: string
  profile_picture_url: string
  follower_count: number
}
```

**Response Schema:**
```typescript
interface CreateAccountResponse {
  id: string // UUID
  user_id: string
  instagram_account_id: string
  username: string
  profile_picture_url: string
  follower_count: number
  is_active: boolean // True for first account
  connected_at: string // ISO timestamp
  token_expires_at: string
}
```

**Test Cases:**

#### Test 5.1: Store Instagram Account Success

```typescript
test('Store Instagram account in database', async () => {
  const response = await apiRequest<CreateAccountResponse>('/api/instagram/accounts', {
    method: 'POST',
    body: JSON.stringify({
      instagram_account_id: 'ig-account-123',
      access_token: 'long-lived-token-123',
      token_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      username: 'fashion_boutique',
      profile_picture_url: 'https://example.com/profile.jpg',
      follower_count: 5420
    }),
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  expect(response.status).toBe(201)
  expect(response.data.id).toBeDefined()
  expect(response.data.username).toBe('fashion_boutique')
  expect(response.data.is_active).toBe(true) // First account auto-activated
})
```

#### Test 5.2: Access Token Encrypted in Database

```typescript
test('Access token stored encrypted', async () => {
  await apiRequest('/api/instagram/accounts', {
    method: 'POST',
    body: JSON.stringify({
      instagram_account_id: 'ig-account-123',
      access_token: 'plain-text-token-123',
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

  // Token should be encrypted (not plain text)
  expect(data.access_token).not.toBe('plain-text-token-123')
  expect(data.access_token).toMatch(/^[A-Za-z0-9+/=]+$/) // Base64 encrypted
})
```

#### Test 5.3: Tier Limit Enforced on Storage

```typescript
test('Storage enforces tier account limits', async () => {
  // Free user attempting to add second account
  const response = await apiRequest('/api/instagram/accounts', {
    method: 'POST',
    body: JSON.stringify({
      instagram_account_id: 'ig-account-456',
      access_token: 'token-123',
      token_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      username: 'second_account',
      profile_picture_url: 'https://example.com/profile.jpg',
      follower_count: 3200
    }),
    headers: { 'Authorization': `Bearer ${freeUserToken}` }
  })

  expect(response.status).toBe(403) // Forbidden
  expect(response.error).toContain('Account limit reached')
  expect(response.error).toContain('Free plan: 1 account')
})
```

---

## List Connected Accounts

### 6. Retrieve User's Instagram Accounts

**GET** `/api/instagram/accounts`
**Auth:** Required

**Response Schema:**
```typescript
interface ListAccountsResponse {
  accounts: Array<{
    id: string
    instagram_account_id: string
    username: string
    profile_picture_url: string
    follower_count: number
    is_active: boolean
    connected_at: string
    token_expires_at: string
    token_status: 'valid' | 'expiring_soon' | 'expired'
  }>
}
```

**Test Cases:**

#### Test 6.1: List Accounts Success

```typescript
test('List accounts returns all user accounts', async () => {
  const response = await apiRequest<ListAccountsResponse>('/api/instagram/accounts', {
    headers: { 'Authorization': `Bearer ${professionalUserToken}` }
  })

  expect(response.status).toBe(200)
  expect(Array.isArray(response.data.accounts)).toBe(true)
  expect(response.data.accounts.length).toBeGreaterThan(0)

  const account = response.data.accounts[0]
  expect(account.id).toBeDefined()
  expect(account.username).toBeDefined()
  expect(account.is_active).toBeDefined()
  expect(account.token_status).toMatch(/^(valid|expiring_soon|expired)$/)
})
```

#### Test 6.2: List Accounts Sorted by Connection Date

```typescript
test('Accounts sorted by connected_at descending', async () => {
  const response = await apiRequest<ListAccountsResponse>('/api/instagram/accounts', {
    headers: { 'Authorization': `Bearer ${enterpriseUserToken}` }
  })

  const { accounts } = response.data
  
  for (let i = 0; i < accounts.length - 1; i++) {
    const current = new Date(accounts[i].connected_at).getTime()
    const next = new Date(accounts[i + 1].connected_at).getTime()
    expect(current).toBeGreaterThanOrEqual(next)
  }
})
```

#### Test 6.3: Token Status Calculation

```typescript
test('Token status calculated correctly', async () => {
  const response = await apiRequest<ListAccountsResponse>('/api/instagram/accounts', {
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  const account = response.data.accounts[0]
  const expiresAt = new Date(account.token_expires_at).getTime()
  const now = Date.now()
  const daysUntilExpiry = (expiresAt - now) / (24 * 60 * 60 * 1000)

  if (daysUntilExpiry < 0) {
    expect(account.token_status).toBe('expired')
  } else if (daysUntilExpiry <= 7) {
    expect(account.token_status).toBe('expiring_soon')
  } else {
    expect(account.token_status).toBe('valid')
  }
})
```

---

## Switch Active Account

### 7. Set Active Instagram Account

**PATCH** `/api/instagram/accounts/{account_id}/activate`
**Auth:** Required

**Response Schema:**
```typescript
interface ActivateAccountResponse {
  id: string
  username: string
  is_active: true
}
```

**Test Cases:**

#### Test 7.1: Activate Account Success

```typescript
test('Activate account sets is_active to true', async () => {
  const response = await apiRequest<ActivateAccountResponse>('/api/instagram/accounts/account-uuid-123/activate', {
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${professionalUserToken}` }
  })

  expect(response.status).toBe(200)
  expect(response.data.is_active).toBe(true)

  // Verify only one account is active
  const { data: accounts } = await apiRequest<ListAccountsResponse>('/api/instagram/accounts', {
    headers: { 'Authorization': `Bearer ${professionalUserToken}` }
  })

  const activeAccounts = accounts.accounts.filter(acc => acc.is_active)
  expect(activeAccounts.length).toBe(1)
  expect(activeAccounts[0].id).toBe('account-uuid-123')
})
```

#### Test 7.2: Activate Non-Existent Account (404)

```typescript
test('Activate non-existent account returns 404', async () => {
  const response = await apiRequest('/api/instagram/accounts/non-existent-uuid/activate', {
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  expect(response.status).toBe(404)
  expect(response.error).toContain('Account not found')
})
```

---

## Disconnect Account

### 8. Delete Instagram Account Connection

**DELETE** `/api/instagram/accounts/{account_id}`
**Auth:** Required

**Response:** 204 No Content

**Test Cases:**

#### Test 8.1: Disconnect Account Success

```typescript
test('Disconnect account removes from database', async () => {
  const response = await apiRequest('/api/instagram/accounts/account-uuid-123', {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${professionalUserToken}` }
  })

  expect(response.status).toBe(204)

  // Verify account removed
  const { data: accounts } = await apiRequest<ListAccountsResponse>('/api/instagram/accounts', {
    headers: { 'Authorization': `Bearer ${professionalUserToken}` }
  })

  const deletedAccount = accounts.accounts.find(acc => acc.id === 'account-uuid-123')
  expect(deletedAccount).toBeUndefined()
})
```

#### Test 8.2: Disconnect Active Account Activates Another

```typescript
test('Disconnect active account auto-activates another', async () => {
  // Professional user with 2 accounts
  const { data: beforeAccounts } = await apiRequest<ListAccountsResponse>('/api/instagram/accounts', {
    headers: { 'Authorization': `Bearer ${professionalUserToken}` }
  })

  const activeAccount = beforeAccounts.accounts.find(acc => acc.is_active)

  // Disconnect active account
  await apiRequest(`/api/instagram/accounts/${activeAccount.id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${professionalUserToken}` }
  })

  // Verify another account is now active
  const { data: afterAccounts } = await apiRequest<ListAccountsResponse>('/api/instagram/accounts', {
    headers: { 'Authorization': `Bearer ${professionalUserToken}` }
  })

  const newActiveAccount = afterAccounts.accounts.find(acc => acc.is_active)
  expect(newActiveAccount).toBeDefined()
  expect(newActiveAccount.id).not.toBe(activeAccount.id)
})
```

---

## Token Refresh

### 9. Refresh Long-Lived Token

**POST** `/api/instagram/refresh-token`
**Auth:** Required

**Request Schema:**
```typescript
interface RefreshTokenRequest {
  account_id: string
}
```

**Response Schema:**
```typescript
interface RefreshTokenResponse {
  access_token: string // New long-lived token
  expires_in: number // Seconds until expiration (60 days)
  token_expires_at: string // ISO timestamp
}
```

**Test Cases:**

#### Test 9.1: Token Refresh Success

```typescript
test('Token refresh returns new 60-day token', async () => {
  const response = await apiRequest<RefreshTokenResponse>('/api/instagram/refresh-token', {
    method: 'POST',
    body: JSON.stringify({ account_id: 'account-uuid-123' }),
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  expect(response.status).toBe(200)
  expect(response.data.access_token).toBeDefined()
  expect(response.data.expires_in).toBe(60 * 24 * 60 * 60) // 60 days

  const expiresAt = new Date(response.data.token_expires_at).getTime()
  const now = Date.now()
  const daysUntilExpiry = (expiresAt - now) / (24 * 60 * 60 * 1000)

  expect(daysUntilExpiry).toBeGreaterThan(59) // ~60 days
  expect(daysUntilExpiry).toBeLessThan(61)
})
```

#### Test 9.2: Token Refresh Updates Database

```typescript
test('Token refresh updates stored token', async () => {
  // Get original token expiration
  const { data: beforeAccounts } = await apiRequest<ListAccountsResponse>('/api/instagram/accounts', {
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  const account = beforeAccounts.accounts[0]
  const originalExpiration = new Date(account.token_expires_at).getTime()

  // Refresh token
  await apiRequest('/api/instagram/refresh-token', {
    method: 'POST',
    body: JSON.stringify({ account_id: account.id }),
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  // Get updated token expiration
  const { data: afterAccounts } = await apiRequest<ListAccountsResponse>('/api/instagram/accounts', {
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  const updatedAccount = afterAccounts.accounts[0]
  const newExpiration = new Date(updatedAccount.token_expires_at).getTime()

  // New expiration should be ~60 days from now (much later than original)
  expect(newExpiration).toBeGreaterThan(originalExpiration)
  expect(newExpiration - Date.now()).toBeGreaterThan(59 * 24 * 60 * 60 * 1000)
})
```

---

## Supabase Integration

### Database Schema

**Table:** `instagram_accounts`

```sql
CREATE TABLE instagram_accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  instagram_account_id VARCHAR(255) NOT NULL,
  access_token TEXT NOT NULL, -- AES-256-GCM encrypted
  token_expires_at TIMESTAMP NOT NULL,
  username VARCHAR(255) NOT NULL,
  profile_picture_url TEXT,
  follower_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT false,
  connected_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, instagram_account_id)
);

CREATE INDEX idx_instagram_accounts_user_id ON instagram_accounts(user_id);
CREATE INDEX idx_instagram_accounts_active ON instagram_accounts(user_id, is_active);
```

**Row Level Security (RLS):**

```sql
-- Users can only access their own Instagram accounts
CREATE POLICY instagram_accounts_select_policy ON instagram_accounts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY instagram_accounts_insert_policy ON instagram_accounts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY instagram_accounts_update_policy ON instagram_accounts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY instagram_accounts_delete_policy ON instagram_accounts
  FOR DELETE USING (auth.uid() = user_id);
```

---

## Summary

**Total API Tests:** 25
- OAuth Initiation: 3 tests
- OAuth Callback: 3 tests
- Token Exchange: 2 tests
- Long-Lived Token: 1 test
- Account Storage: 3 tests
- List Accounts: 3 tests
- Switch Active Account: 2 tests
- Disconnect Account: 2 tests
- Token Refresh: 2 tests

**API Endpoints:**
- GET `/api/instagram/auth` - Initiate OAuth
- GET `/api/instagram/callback` - OAuth callback handler
- POST `/api/instagram/token-exchange` - Short-lived token
- POST `/api/instagram/long-lived-token` - 60-day token
- POST `/api/instagram/accounts` - Store account
- GET `/api/instagram/accounts` - List accounts
- PATCH `/api/instagram/accounts/{id}/activate` - Switch active
- DELETE `/api/instagram/accounts/{id}` - Disconnect
- POST `/api/instagram/refresh-token` - Refresh token

**Security Features:**
- ✅ CSRF protection via state parameter
- ✅ Token encryption (AES-256-GCM)
- ✅ Row Level Security (RLS)
- ✅ Tier limit enforcement
- ✅ Token expiration tracking
- ✅ Auto-refresh trigger (7 days before expiration)
