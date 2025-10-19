# Settings Page - Test Documentation

**Page URL:** `/settings`
**Authentication:** Required (protected route)
**Purpose:** User account, subscription, and preference management

## Feature Overview

The Settings page is a comprehensive account management hub with:
- **Profile Management** - Name, email, avatar upload
- **Security Settings** - Password change, two-factor authentication (future)
- **Subscription Management** - Current tier display, upgrade/downgrade flows
- **Instagram Connections** - Add, remove, set primary Instagram Business accounts
- **Notification Preferences** - Email and push notification controls
- **Privacy Settings** - Data sharing, analytics opt-out
- **API Access** - API key generation and management (Enterprise only)
- **Account Deletion** - Permanent account deletion with confirmation

---

## URL Structure

**Base URL:** `/settings`

**Tabs (via URL hash):**
- `/settings#profile` - Profile settings (default)
- `/settings#security` - Security and password
- `/settings#subscription` - Billing and subscription
- `/settings#instagram` - Instagram account connections
- `/settings#notifications` - Notification preferences
- `/settings#privacy` - Privacy and data settings
- `/settings#api` - API key management (Enterprise only)
- `/settings#account` - Account deletion

---

## Data Models

### User Profile Model

```typescript
interface UserProfile {
  id: string                    // UUID
  email: string                 // Unique, validated
  full_name: string             // Max 100 characters
  avatar_url: string | null     // Cloudinary URL
  subscription_tier: TierLevel  // 'free' | 'professional' | 'enterprise'
  subscription_status: 'active' | 'canceled' | 'past_due' | 'suspended'
  subscription_renews_at: string | null  // ISO timestamp
  created_at: string            // ISO timestamp
  updated_at: string            // ISO timestamp
  email_verified: boolean
  two_factor_enabled: boolean   // Future feature
}

type TierLevel = 'free' | 'professional' | 'enterprise'
```

### Instagram Account Model

```typescript
interface InstagramAccount {
  id: string                    // UUID
  user_id: string               // Foreign key to users
  instagram_user_id: string     // Instagram Business Account ID
  username: string              // Instagram username
  access_token: string          // Encrypted access token
  token_expires_at: string      // ISO timestamp
  is_primary: boolean           // Only one primary per user
  profile_picture_url: string   // Instagram profile picture
  followers_count: number
  connected_at: string          // ISO timestamp
  last_sync_at: string | null   // ISO timestamp
}
```

### Notification Preferences Model

```typescript
interface NotificationPreferences {
  user_id: string               // Foreign key to users
  email_notifications: {
    post_published: boolean     // Post successfully published
    post_failed: boolean        // Post failed to publish
    subscription_renewal: boolean  // Subscription renewal reminder
    ai_limit_warning: boolean   // AI generation limit warning
    feature_updates: boolean    // Product feature announcements
    marketing: boolean          // Marketing and promotional emails
  }
  push_notifications: {
    enabled: boolean            // Master switch for push
    post_published: boolean
    post_failed: boolean
    ai_limit_warning: boolean
  }
  updated_at: string            // ISO timestamp
}
```

### Privacy Settings Model

```typescript
interface PrivacySettings {
  user_id: string               // Foreign key to users
  analytics_tracking: boolean   // Allow analytics tracking
  data_sharing: boolean         // Share anonymized usage data
  public_profile: boolean       // Show profile in public directory (future)
  updated_at: string            // ISO timestamp
}
```

### API Key Model (Enterprise Only)

```typescript
interface APIKey {
  id: string                    // UUID
  user_id: string               // Foreign key to users
  key: string                   // Hashed API key (show once on creation)
  name: string                  // User-defined key name
  last_used_at: string | null   // ISO timestamp
  created_at: string            // ISO timestamp
  expires_at: string | null     // ISO timestamp (optional expiry)
  revoked: boolean
}
```

---

## API Endpoints

### Profile Management

**GET** `/api/user/profile`
- Get current user profile
- Auth: Required
- Response: `UserProfile`

**PATCH** `/api/user/profile`
- Update profile fields (full_name, avatar_url)
- Auth: Required
- Request: `{ full_name?: string, avatar_url?: string }`
- Response: `{ data: UserProfile, message: string }`

**POST** `/api/user/avatar`
- Upload avatar image
- Auth: Required
- Request: FormData with image file
- Response: `{ avatar_url: string }`

### Security

**POST** `/api/auth/change-password`
- Change password
- Auth: Required
- Request: `{ current_password: string, new_password: string }`
- Response: `{ message: string }`

**POST** `/api/auth/change-email`
- Request email change (sends verification)
- Auth: Required
- Request: `{ new_email: string, password: string }`
- Response: `{ message: string }`

### Subscription

**GET** `/api/subscription`
- Get current subscription details
- Auth: Required
- Response: `{ tier: TierLevel, status: string, renews_at: string, usage: object }`

**POST** `/api/subscription/checkout`
- Create Stripe checkout session
- Auth: Required
- Request: `{ tier: 'professional' | 'enterprise' }`
- Response: `{ checkout_url: string }`

**POST** `/api/subscription/cancel`
- Cancel subscription (end of period)
- Auth: Required
- Response: `{ message: string, cancels_at: string }`

**POST** `/api/subscription/reactivate`
- Reactivate canceled subscription
- Auth: Required
- Response: `{ message: string }`

### Instagram Connections

**GET** `/api/instagram/accounts`
- List connected Instagram accounts
- Auth: Required
- Response: `{ data: InstagramAccount[] }`

**POST** `/api/instagram/connect`
- Initiate Instagram OAuth flow
- Auth: Required
- Response: `{ oauth_url: string }`

**DELETE** `/api/instagram/accounts/:id`
- Remove Instagram connection
- Auth: Required
- Response: `{ message: string }`

**PATCH** `/api/instagram/accounts/:id/primary`
- Set primary Instagram account
- Auth: Required
- Response: `{ message: string }`

### Notifications

**GET** `/api/user/notifications`
- Get notification preferences
- Auth: Required
- Response: `NotificationPreferences`

**PATCH** `/api/user/notifications`
- Update notification preferences
- Auth: Required
- Request: `Partial<NotificationPreferences>`
- Response: `{ data: NotificationPreferences, message: string }`

### Privacy

**GET** `/api/user/privacy`
- Get privacy settings
- Auth: Required
- Response: `PrivacySettings`

**PATCH** `/api/user/privacy`
- Update privacy settings
- Auth: Required
- Request: `Partial<PrivacySettings>`
- Response: `{ data: PrivacySettings, message: string }`

### API Keys (Enterprise Only)

**GET** `/api/api-keys`
- List API keys
- Auth: Required (Enterprise tier)
- Response: `{ data: APIKey[] }`

**POST** `/api/api-keys`
- Create new API key
- Auth: Required (Enterprise tier)
- Request: `{ name: string, expires_at?: string }`
- Response: `{ key: string, message: string }` (key shown once)

**DELETE** `/api/api-keys/:id`
- Revoke API key
- Auth: Required (Enterprise tier)
- Response: `{ message: string }`

### Account Deletion

**POST** `/api/user/delete`
- Permanently delete account
- Auth: Required
- Request: `{ password: string, confirmation: string }`
- Response: `{ message: string }`

---

## Tab Navigation

### Profile Tab (Default)

**Fields:**
- Full Name (text input, max 100 chars)
- Email (display only, "Change Email" link)
- Avatar (image upload, 5MB max, JPG/PNG/WEBP)

**Actions:**
- Save Changes (PATCH /api/user/profile)
- Upload Avatar (POST /api/user/avatar)
- Change Email (opens modal)

### Security Tab

**Fields:**
- Current Password (password input)
- New Password (password input, min 8 chars, complexity requirements)
- Confirm New Password (password input, must match)

**Actions:**
- Change Password (POST /api/auth/change-password)

**Future:**
- Enable Two-Factor Authentication (not implemented)

### Subscription Tab

**Display:**
- Current Tier (Free, Professional, Enterprise)
- Billing Status (Active, Canceled, Past Due)
- Renewal Date (if active)
- Usage Stats:
  - AI Generations: X / Total
  - Projects: X / Total
  - Instagram Accounts: X / Total

**Actions (Free User):**
- Upgrade to Professional ($29/mo)
- Upgrade to Enterprise ($99/mo)

**Actions (Professional User):**
- Upgrade to Enterprise ($99/mo)
- Cancel Subscription

**Actions (Enterprise User):**
- Cancel Subscription

**Actions (Canceled User):**
- Reactivate Subscription

### Instagram Tab

**Display:**
- List of connected Instagram Business accounts
- Primary account badge
- Followers count
- Last sync timestamp

**Actions:**
- Connect Instagram Account (initiates OAuth)
- Set as Primary (only one primary allowed)
- Remove Connection (with confirmation)

**Tier Limits:**
- Free: 1 account max
- Professional: 3 accounts max
- Enterprise: Unlimited accounts

### Notifications Tab

**Email Notifications:**
- ☑ Post Published
- ☑ Post Failed
- ☑ Subscription Renewal
- ☑ AI Limit Warning
- ☐ Feature Updates
- ☐ Marketing Emails

**Push Notifications:**
- ☐ Enable Push Notifications (master switch)
- ☑ Post Published
- ☑ Post Failed
- ☑ AI Limit Warning

**Actions:**
- Save Preferences (PATCH /api/user/notifications)

### Privacy Tab

**Settings:**
- ☑ Analytics Tracking (helps improve product)
- ☑ Data Sharing (anonymized usage data for research)
- ☐ Public Profile (future feature)

**Actions:**
- Save Settings (PATCH /api/user/privacy)
- Download My Data (GDPR compliance)
- Request Data Deletion (GDPR/CCPA compliance)

### API Tab (Enterprise Only)

**Display:**
- List of API keys
- Key name
- Created date
- Last used timestamp
- Expiry date (if set)

**Actions:**
- Create API Key (shows key once in modal)
- Copy Key (only available immediately after creation)
- Revoke Key (with confirmation)

**Tier Restriction:**
- Only visible to Enterprise users
- Returns 403 for Free/Professional tiers

### Account Tab

**Danger Zone:**
- Delete Account (permanent action)

**Confirmation Flow:**
1. Click "Delete Account" button
2. Modal opens with warning message
3. Enter password for verification
4. Type "DELETE" to confirm
5. Submit deletion request
6. Account deleted, redirect to goodbye page

**Safeguards:**
- Password verification required
- Confirmation text ("DELETE") required
- 30-day grace period (data recovery possible)
- Email notification sent

---

## Responsive Design

### Breakpoints

| Device | Width | Layout |
|--------|-------|--------|
| Mobile | 320-639px | Single column, tab navigation bottom sheet |
| Tablet | 640-1023px | Sidebar tabs, right panel content |
| Desktop | 1024px+ | Sidebar tabs (left), content area (right) |

### Mobile Optimizations

- Bottom tab navigation for easy thumb access
- Collapsible sections with accordions
- Larger touch targets (44x44px minimum)
- Simplified forms (one field per row)
- Sticky save button at bottom
- Toast notifications instead of inline alerts

---

## Error Handling

### Password Change Errors

```typescript
try {
  await changePassword(currentPassword, newPassword)
  toast.success('Password updated successfully')
} catch (error) {
  if (error.code === 'INVALID_CURRENT_PASSWORD') {
    toast.error('Current password is incorrect')
  } else if (error.code === 'WEAK_PASSWORD') {
    toast.error('Password must be at least 8 characters with uppercase, lowercase, and numbers')
  } else {
    toast.error('Failed to update password. Please try again.')
  }
}
```

### Subscription Upgrade Errors

```typescript
try {
  const { checkout_url } = await createCheckoutSession('professional')
  window.location.href = checkout_url
} catch (error) {
  if (error.code === 'ALREADY_SUBSCRIBED') {
    toast.error('You are already subscribed to this tier')
  } else if (error.code === 'PAYMENT_METHOD_REQUIRED') {
    toast.error('Please add a payment method first')
  } else {
    toast.error('Failed to start checkout. Please try again.')
  }
}
```

### Instagram Connection Errors

```typescript
try {
  const { oauth_url } = await initiateInstagramOAuth()
  window.open(oauth_url, '_blank', 'width=600,height=700')
} catch (error) {
  if (error.code === 'ACCOUNT_LIMIT_REACHED') {
    toast.error('You have reached your Instagram account limit. Upgrade to connect more.')
  } else if (error.code === 'ALREADY_CONNECTED') {
    toast.error('This Instagram account is already connected')
  } else {
    toast.error('Failed to connect Instagram. Please try again.')
  }
}
```

---

## Accessibility (WCAG 2.2 AA)

### Keyboard Navigation

- All tabs accessible via Tab key
- Arrow keys navigate between tabs
- Enter/Space activates buttons
- Escape closes modals
- Form fields have logical tab order

### Screen Reader Support

```html
<nav aria-label="Settings navigation">
  <button role="tab" aria-selected="true" aria-controls="profile-panel">
    Profile
  </button>
</nav>

<section role="tabpanel" id="profile-panel" aria-labelledby="profile-tab">
  <form aria-label="Profile settings">
    <label for="full-name">Full Name</label>
    <input id="full-name" type="text" aria-required="true" />
  </form>
</section>
```

### Focus Management

- Focus indicator visible (2px outline)
- Focus trapped in modals
- Focus returns to trigger after modal close
- Focus moved to error messages on validation failure

---

## Security Considerations

### Password Change

- Current password verification required
- New password complexity requirements:
  - Minimum 8 characters
  - At least 1 uppercase letter
  - At least 1 lowercase letter
  - At least 1 number
  - At least 1 special character (optional but recommended)
- Prevent password reuse (last 3 passwords)
- Rate limiting (5 attempts per hour)

### Email Change

- Password verification required
- Verification email sent to new address
- Old email notified of change attempt
- Change only confirmed after new email verification
- Revert link sent to old email (24-hour window)

### Instagram OAuth

- State parameter for CSRF protection
- Token encryption at rest
- Token rotation every 60 days
- Revocation capability

### Account Deletion

- Password verification required
- Confirmation text ("DELETE") required
- 30-day grace period before permanent deletion
- Email notification sent
- All data anonymized after grace period

---

## Performance Requirements

| Metric | Target | Measurement |
|--------|--------|-------------|
| Page Load Time | <1.5s | Initial render to interactive |
| Tab Switch | <100ms | Tab click to content update |
| Form Submit | <1s | Save button click to success |
| Avatar Upload | <3s | File select to uploaded |
| Subscription Redirect | <2s | Checkout button to Stripe |

---

## Testing Strategy

### Unit Tests (Jest)
- Form validation logic
- Tab switching state management
- Notification preferences updates
- Privacy settings toggles

### Integration Tests (Playwright)
- Profile update flow
- Password change flow
- Subscription upgrade flow
- Instagram connection flow
- Account deletion flow

### E2E Tests (Playwright)
- Complete settings configuration
- Tier upgrade with Stripe checkout
- Multi-account Instagram management
- Cross-tab state persistence

### Security Tests
- CSRF token validation
- Password complexity enforcement
- OAuth state validation
- RLS enforcement (user data isolation)

---

## Related Documentation

- [Dashboard Test Cases](../dashboard/README.md) - Navigation to settings
- [Subscription Tiers](../../architecture/subscription-tiers.md) - Tier limits
- [Instagram Integration](../../architecture/instagram-integration.md) - OAuth flow

---

## Summary

The Settings page provides comprehensive account management with:
- ✅ **Profile Management** - Name, email, avatar
- ✅ **Security** - Password change, email change
- ✅ **Subscription** - Upgrade/downgrade, cancel, reactivate
- ✅ **Instagram** - Connect, disconnect, set primary (1/3/unlimited per tier)
- ✅ **Notifications** - Email and push preferences
- ✅ **Privacy** - Analytics tracking, data sharing
- ✅ **API Keys** - Generation and management (Enterprise only)
- ✅ **Account Deletion** - Permanent deletion with 30-day grace period
- ✅ **WCAG 2.2 AA** - Keyboard navigation, screen readers, focus management
- ✅ **Responsive** - Mobile-first design with bottom sheet tabs
- ✅ **Secure** - Password verification, OAuth protection, RLS enforcement

**Total Components:** 8 tabs × 3-5 components each = 20+ components
**Total Test Categories:** 10 (per README template)
**Critical User Flows:** 8 (Profile, Security, Subscription, Instagram, Notifications, Privacy, API, Deletion)
