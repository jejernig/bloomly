# Instagram Connect Page - Test Documentation

**Page URL:** `/instagram/connect`
**Authentication:** Required (protected route)
**Purpose:** Connect Instagram Business accounts via OAuth for posting and analytics

## Feature Overview

The Instagram Connect page enables users to link their Instagram Business accounts to Bloomly using the Instagram Graph API OAuth flow. This integration allows:

- **Direct Publishing** - Post to Instagram without leaving the app
- **Analytics Integration** - Pull engagement metrics and follower data
- **Multiple Accounts** - Support for multiple Instagram accounts (tier-dependent)
- **Secure OAuth** - Industry-standard OAuth 2.0 with PKCE
- **Permission Management** - Granular permission control for user privacy

---

## OAuth Flow

### Instagram Graph API OAuth 2.0 with PKCE

```typescript
// Step 1: Initiate OAuth
const authUrl = `https://api.instagram.com/oauth/authorize
  ?client_id=${INSTAGRAM_APP_ID}
  &redirect_uri=${REDIRECT_URI}
  &scope=instagram_basic,instagram_content_publish,instagram_manage_insights
  &response_type=code
  &state=${csrf_token}`

// Step 2: Handle Callback
// GET /instagram/callback?code={auth_code}&state={csrf_token}

// Step 3: Exchange Code for Token
POST https://api.instagram.com/oauth/access_token
{
  client_id: INSTAGRAM_APP_ID,
  client_secret: INSTAGRAM_APP_SECRET,
  grant_type: 'authorization_code',
  redirect_uri: REDIRECT_URI,
  code: auth_code
}

// Step 4: Get Long-Lived Token
GET https://graph.instagram.com/access_token
  ?grant_type=ig_exchange_token
  &client_secret={INSTAGRAM_APP_SECRET}
  &access_token={short_lived_token}

// Step 5: Store Account Data
{
  user_id: string,
  instagram_account_id: string,
  access_token: string (encrypted),
  token_expires_at: timestamp,
  username: string,
  profile_picture_url: string,
  follower_count: number
}
```

---

## Required Permissions

| Permission | Purpose | Required |
|------------|---------|----------|
| `instagram_basic` | Access profile info, username | ✅ Yes |
| `instagram_content_publish` | Post images/videos to feed | ✅ Yes |
| `instagram_manage_insights` | Access analytics data | ✅ Yes |

**Note:** User must have an Instagram Business account (not personal). Personal accounts will show an error during OAuth.

---

## URL Parameters

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `code` | string | OAuth authorization code (callback) | `?code=AQB...` |
| `state` | string | CSRF token validation | `?state=abc123` |
| `error` | string | OAuth error code | `?error=access_denied` |
| `error_description` | string | Human-readable error | `?error_description=User+declined` |

---

## Tier Limitations

### Free Tier
- **Max Accounts:** 1
- **Account Switching:** Not available
- **Analytics Access:** Basic (last 7 days)

### Professional Tier
- **Max Accounts:** 3
- **Account Switching:** Enabled
- **Analytics Access:** Advanced (last 30 days)

### Enterprise Tier
- **Max Accounts:** Unlimited
- **Account Switching:** Enabled
- **Analytics Access:** Full (last 90 days)
- **Team Collaboration:** Multiple users per account

---

## Account Management

### Add Account Flow

```
1. User clicks "Connect Instagram"
2. Check tier limit (Free: 1, Pro: 3, Enterprise: unlimited)
3. Redirect to Instagram OAuth
4. User grants permissions
5. Callback to /instagram/callback
6. Exchange code for token
7. Store encrypted token in Supabase
8. Redirect to dashboard with success message
```

### Remove Account Flow

```
1. User clicks "Disconnect" on account card
2. Show confirmation modal
3. Revoke access token via Instagram API
4. Delete token from Supabase
5. Update account list
```

### Account Switching

```
1. User clicks dropdown on connected accounts
2. Select different Instagram account
3. Update active account in session
4. Refresh analytics data
```

---

## Security Features

### Token Storage
- **Encryption:** AES-256-GCM encryption at rest
- **Supabase RLS:** Row Level Security enforced
- **Token Rotation:** Automatic refresh before expiration
- **No Client Storage:** Tokens never sent to client

### OAuth Security
- **CSRF Protection:** State parameter validation
- **PKCE:** Proof Key for Code Exchange (recommended)
- **HTTPS Only:** Redirect URI must use HTTPS
- **Rate Limiting:** 10 OAuth attempts per hour per user

### Permission Scope
- **Minimal Permissions:** Only request necessary scopes
- **User Consent:** Explicit permission screen
- **Revocable:** User can disconnect anytime

---

## Error Handling

### Common OAuth Errors

| Error Code | Description | User Message |
|------------|-------------|--------------|
| `access_denied` | User declined permissions | "Permission denied. Try again." |
| `invalid_scope` | Requested scope not allowed | "Invalid permissions requested." |
| `server_error` | Instagram API error | "Instagram is temporarily unavailable." |
| `invalid_request` | Malformed OAuth request | "Connection failed. Try again." |

### Business Account Check

```typescript
// After OAuth, verify account type
const accountType = await getInstagramAccountType(access_token)

if (accountType !== 'BUSINESS') {
  throw new Error('Personal accounts not supported. Convert to Business account.')
}
```

### Tier Limit Enforcement

```typescript
const { data: accounts } = await supabase
  .from('instagram_accounts')
  .select('*')
  .eq('user_id', user.id)

const maxAccounts = {
  'free': 1,
  'professional': 3,
  'enterprise': Infinity
}[user.subscription_tier]

if (accounts.length >= maxAccounts) {
  throw new Error(`Upgrade to connect more accounts (current limit: ${maxAccounts})`)
}
```

---

## API Endpoints

### 1. Initiate OAuth

**GET** `/api/instagram/auth`
**Auth:** Required

**Response:**
```json
{
  "authUrl": "https://api.instagram.com/oauth/authorize?...",
  "state": "csrf-token-abc123"
}
```

### 2. OAuth Callback

**GET** `/api/instagram/callback?code={code}&state={state}`
**Auth:** Required

**Response:**
```json
{
  "success": true,
  "account": {
    "id": "instagram-account-id",
    "username": "fashion_boutique",
    "profile_picture": "https://...",
    "follower_count": 5420
  }
}
```

### 3. List Connected Accounts

**GET** `/api/instagram/accounts`
**Auth:** Required

**Response:**
```json
{
  "accounts": [
    {
      "id": "account-1",
      "username": "fashion_boutique",
      "profile_picture": "https://...",
      "follower_count": 5420,
      "connected_at": "2025-01-15T10:30:00Z",
      "is_active": true
    }
  ],
  "max_accounts": 3,
  "remaining": 2
}
```

### 4. Disconnect Account

**DELETE** `/api/instagram/accounts/{account_id}`
**Auth:** Required

**Response:**
```json
{
  "success": true,
  "message": "Account disconnected successfully"
}
```

### 5. Refresh Token

**POST** `/api/instagram/refresh-token`
**Auth:** Required

**Request:**
```json
{
  "account_id": "account-1"
}
```

**Response:**
```json
{
  "success": true,
  "expires_at": "2025-07-15T10:30:00Z"
}
```

---

## Token Lifecycle

### Short-Lived Token
- **Duration:** 1 hour
- **Usage:** Initial OAuth exchange only
- **Security:** Single-use, immediately exchanged

### Long-Lived Token
- **Duration:** 60 days
- **Usage:** API requests for posting and analytics
- **Refresh:** Automatic refresh 7 days before expiration
- **Storage:** Encrypted in Supabase

### Token Refresh Logic

```typescript
// Check if token expires soon
const expiresIn = account.token_expires_at - Date.now()
const sevenDays = 7 * 24 * 60 * 60 * 1000

if (expiresIn < sevenDays) {
  // Refresh token
  const newToken = await refreshInstagramToken(account.access_token)
  
  await supabase
    .from('instagram_accounts')
    .update({
      access_token: encrypt(newToken.access_token),
      token_expires_at: newToken.expires_in
    })
    .eq('id', account.id)
}
```

---

## Performance Requirements

| Metric | Target | Measurement |
|--------|--------|-------------|
| OAuth Redirect | <500ms | Initiate to Instagram redirect |
| Token Exchange | <2s | Callback to token stored |
| Account List Load | <1s | Fetch connected accounts |
| Disconnect | <500ms | Revoke token and delete |

---

## Responsive Design

### Breakpoints

| Device | Width | Layout | OAuth Experience |
|--------|-------|--------|------------------|
| Mobile | 320-639px | Single column | Full-screen OAuth |
| Tablet | 640-1023px | Two columns | Modal OAuth |
| Desktop | 1024px+ | Grid layout | Modal OAuth |

### Mobile Optimizations

- **Full-Screen OAuth:** Native feel on mobile
- **Large Touch Targets:** 44x44px minimum
- **Clear Instructions:** Step-by-step guidance
- **Error Recovery:** Helpful error messages with retry

---

## Accessibility (WCAG 2.2 AA)

### Keyboard Navigation

| Action | Shortcut |
|--------|----------|
| Connect Account | Tab + Enter |
| Disconnect Account | Tab + Enter |
| Switch Account | Tab + Arrow Keys + Enter |

### Screen Reader Support

```html
<button aria-label="Connect Instagram account">
  Connect Instagram
</button>

<div role="alert" aria-live="assertive">
  Instagram account connected successfully
</div>

<button aria-label="Disconnect @fashion_boutique">
  Disconnect
</button>
```

---

## Testing Strategy

### Unit Tests
- Token encryption/decryption
- Tier limit validation
- OAuth state generation
- Error handling utilities

### Integration Tests
- OAuth flow completion
- Token exchange
- Account list retrieval
- Account disconnection

### E2E Tests
- Full OAuth flow (with mock)
- Tier limit enforcement
- Multiple account management
- Error scenarios (denied access, business account check)

---

## Related Documentation

- [Dashboard Test Cases](../dashboard/README.md) - Instagram stats integration
- [Analytics Test Cases](../analytics/README.md) - Instagram analytics display
- [Editor Test Cases](../editor/README.md) - Instagram post creation

---

## Summary

The Instagram Connect page provides:
- ✅ **OAuth 2.0 with PKCE** - Secure authentication
- ✅ **Multiple Accounts** - Tier-based limits (1/3/unlimited)
- ✅ **Token Management** - Automatic refresh, encrypted storage
- ✅ **Business Account Check** - Validates account type
- ✅ **Error Recovery** - Clear error messages with retry
- ✅ **WCAG 2.2 AA** - Keyboard navigation, screen readers
- ✅ **Rate Limiting** - 10 OAuth attempts per hour
- ✅ **Mobile-First** - Responsive design, touch-optimized

**Total Components:** 8 (ConnectButton, AccountCard, AccountSwitcher, ErrorModal, etc.)
**Total Test Categories:** 10 (per README template)
**Critical User Flows:** 6 (Connect, Disconnect, Switch, Refresh Token, Tier Limit, Error Handling)
