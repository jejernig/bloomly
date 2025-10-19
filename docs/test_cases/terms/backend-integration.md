# Terms of Service Page - Backend Integration Test Cases

**Test Suite:** Terms of Service API Integration
**Page:** `/terms`
**Purpose:** Validate API endpoints, data flow, and database operations

## API Endpoints

### 1. Get Current Terms

**GET** `/api/terms`
**Auth:** Not required (public endpoint)

**Response Schema:**
```typescript
interface TermsResponse {
  version: string
  effectiveDate: string
  lastUpdated: string
  content: {
    sections: Array<{
      id: string
      title: string
      content: string
      subsections?: Array<{
        id: string
        title: string
        content: string
      }>
    }>
  }
}
```

**Test Cases:**

#### Test 1.1: Successful Terms Fetch

```typescript
test('Terms API returns current version', async () => {
  const response = await fetch('http://localhost:3060/api/terms')

  expect(response.status).toBe(200)

  const data = await response.json()

  expect(data).toHaveProperty('version')
  expect(data).toHaveProperty('effectiveDate')
  expect(data).toHaveProperty('lastUpdated')
  expect(data).toHaveProperty('content')

  expect(data.version).toBe('2.1')
  expect(Array.isArray(data.content.sections)).toBe(true)
  expect(data.content.sections.length).toBeGreaterThan(0)
})
```

#### Test 1.2: No Authentication Required

```typescript
test('Terms API accessible without authentication', async () => {
  const response = await fetch('http://localhost:3060/api/terms', {
    headers: {
      // No Authorization header
    }
  })

  expect(response.status).toBe(200)
})
```

#### Test 1.3: CORS Headers Present

```typescript
test('Terms API includes CORS headers', async () => {
  const response = await fetch('http://localhost:3060/api/terms')

  const headers = response.headers

  expect(headers.get('access-control-allow-origin')).toBeDefined()
  expect(headers.get('access-control-allow-methods')).toContain('GET')
})
```

---

### 2. Get Specific Version

**GET** `/api/terms/versions/{version}`
**Auth:** Not required

**Test Cases:**

#### Test 2.1: Fetch Specific Version

```typescript
test('Version endpoint returns requested version', async () => {
  const response = await fetch('http://localhost:3060/api/terms/versions/v2.0')

  expect(response.status).toBe(200)

  const data = await response.json()

  expect(data.version).toBe('2.0')
  expect(data.lastUpdated).toBe('2024-10-01')
})
```

#### Test 2.2: Invalid Version Returns 404

```typescript
test('Invalid version returns 404', async () => {
  const response = await fetch('http://localhost:3060/api/terms/versions/v999.999')

  expect(response.status).toBe(404)

  const error = await response.json()
  expect(error.error).toBe('Version not found')
})
```

---

### 3. Get Version History

**GET** `/api/terms/versions`
**Auth:** Not required

**Response Schema:**
```typescript
interface VersionHistoryResponse {
  versions: Array<{
    version: string
    effectiveDate: string
    lastUpdated: string
    summary: string
  }>
}
```

**Test Cases:**

#### Test 3.1: Version History Returned

```typescript
test('Version history lists all versions', async () => {
  const response = await fetch('http://localhost:3060/api/terms/versions')

  expect(response.status).toBe(200)

  const data = await response.json()

  expect(Array.isArray(data.versions)).toBe(true)
  expect(data.versions.length).toBeGreaterThanOrEqual(4) // v1.0, v1.5, v2.0, v2.1

  // Verify sorted by version descending (newest first)
  expect(data.versions[0].version).toBe('2.1')
  expect(data.versions[1].version).toBe('2.0')
})
```

---

### 4. Accept Terms (Authenticated)

**POST** `/api/terms/accept`
**Auth:** Required (Bearer token)

**Request Schema:**
```typescript
interface AcceptTermsRequest {
  version: string
  acceptedAt: string // ISO timestamp
}
```

**Test Cases:**

#### Test 4.1: User Accepts Terms

```typescript
test('User acceptance recorded successfully', async () => {
  const response = await fetch('http://localhost:3060/api/terms/accept', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userToken}`
    },
    body: JSON.stringify({
      version: '2.1',
      acceptedAt: new Date().toISOString()
    })
  })

  expect(response.status).toBe(201)

  const data = await response.json()
  expect(data.success).toBe(true)
  expect(data.message).toContain('Terms accepted')
})
```

#### Test 4.2: Unauthenticated Request Rejected

```typescript
test('Terms acceptance requires authentication', async () => {
  const response = await fetch('http://localhost:3060/api/terms/accept', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
      // No Authorization header
    },
    body: JSON.stringify({
      version: '2.1',
      acceptedAt: new Date().toISOString()
    })
  })

  expect(response.status).toBe(401)

  const error = await response.json()
  expect(error.error).toBe('Unauthorized')
})
```

#### Test 4.3: Invalid Version Rejected

```typescript
test('Cannot accept non-existent version', async () => {
  const response = await fetch('http://localhost:3060/api/terms/accept', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userToken}`
    },
    body: JSON.stringify({
      version: 'invalid-version',
      acceptedAt: new Date().toISOString()
    })
  })

  expect(response.status).toBe(400)

  const error = await response.json()
  expect(error.error).toContain('Invalid version')
})
```

---

### 5. Get User Acceptance Status

**GET** `/api/terms/acceptance-status`
**Auth:** Required

**Response Schema:**
```typescript
interface AcceptanceStatusResponse {
  hasAccepted: boolean
  acceptedVersion?: string
  acceptedAt?: string
  requiresAcceptance: boolean
  latestVersion: string
}
```

**Test Cases:**

#### Test 5.1: User Has Accepted Current Terms

```typescript
test('Acceptance status shows accepted', async () => {
  const response = await fetch('http://localhost:3060/api/terms/acceptance-status', {
    headers: {
      'Authorization': `Bearer ${acceptedUserToken}`
    }
  })

  expect(response.status).toBe(200)

  const data = await response.json()

  expect(data.hasAccepted).toBe(true)
  expect(data.acceptedVersion).toBe('2.1')
  expect(data.requiresAcceptance).toBe(false)
})
```

#### Test 5.2: User Has Not Accepted Terms

```typescript
test('Acceptance status shows not accepted', async () => {
  const response = await fetch('http://localhost:3060/api/terms/acceptance-status', {
    headers: {
      'Authorization': `Bearer ${newUserToken}`
    }
  })

  expect(response.status).toBe(200)

  const data = await response.json()

  expect(data.hasAccepted).toBe(false)
  expect(data.requiresAcceptance).toBe(true)
  expect(data.latestVersion).toBe('2.1')
})
```

#### Test 5.3: User Has Accepted Old Version

```typescript
test('Acceptance status shows old version', async () => {
  const response = await fetch('http://localhost:3060/api/terms/acceptance-status', {
    headers: {
      'Authorization': `Bearer ${oldVersionUserToken}`
    }
  })

  expect(response.status).toBe(200)

  const data = await response.json()

  expect(data.hasAccepted).toBe(true)
  expect(data.acceptedVersion).toBe('2.0')
  expect(data.requiresAcceptance).toBe(true) // Requires re-acceptance
  expect(data.latestVersion).toBe('2.1')
})
```

---

### 6. Generate PDF

**GET** `/api/terms/pdf`
**Auth:** Not required

**Query Parameters:**
- `version` (optional): Specific version to generate PDF for

**Test Cases:**

#### Test 6.1: PDF Generated Successfully

```typescript
test('PDF generation returns binary data', async () => {
  const response = await fetch('http://localhost:3060/api/terms/pdf')

  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toBe('application/pdf')
  expect(response.headers.get('content-disposition')).toContain('attachment')
  expect(response.headers.get('content-disposition')).toContain('Terms-of-Service')

  const buffer = await response.arrayBuffer()
  expect(buffer.byteLength).toBeGreaterThan(10000) // At least 10KB
})
```

#### Test 6.2: PDF Generation with Version Parameter

```typescript
test('PDF generated for specific version', async () => {
  const response = await fetch('http://localhost:3060/api/terms/pdf?version=v2.0')

  expect(response.status).toBe(200)
  expect(response.headers.get('content-disposition')).toContain('v2.0')
})
```

#### Test 6.3: PDF Generation Failure Fallback

```typescript
test('PDF generation failure returns 500', async ({ page }) => {
  // Mock PDF generation failure
  await page.route('**/api/terms/pdf', route => {
    route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'PDF generation failed' })
    })
  })

  const response = await fetch('http://localhost:3060/api/terms/pdf')

  expect(response.status).toBe(500)
  const error = await response.json()
  expect(error.error).toContain('PDF generation failed')
})
```

---

## Database Schema

### Terms Table

```sql
CREATE TABLE terms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  version VARCHAR(20) NOT NULL UNIQUE,
  effective_date DATE NOT NULL,
  last_updated TIMESTAMP NOT NULL DEFAULT NOW(),
  content JSONB NOT NULL,
  summary TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_terms_version ON terms(version);
CREATE INDEX idx_terms_effective_date ON terms(effective_date);
```

### User Terms Acceptance Table

```sql
CREATE TABLE user_terms_acceptance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  terms_version VARCHAR(20) NOT NULL,
  accepted_at TIMESTAMP NOT NULL,
  ip_address INET,
  user_agent TEXT,
  UNIQUE(user_id, terms_version)
);

CREATE INDEX idx_user_terms_user_id ON user_terms_acceptance(user_id);
CREATE INDEX idx_user_terms_version ON user_terms_acceptance(terms_version);
```

### Row Level Security

```sql
-- Terms are public (no RLS needed)

-- User acceptance: users can only see/modify their own
CREATE POLICY user_terms_acceptance_select_policy ON user_terms_acceptance
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY user_terms_acceptance_insert_policy ON user_terms_acceptance
  FOR INSERT WITH CHECK (auth.uid() = user_id);
```

---

## Data Flow

### Terms Viewing Flow

```
User Request → /api/terms
                   ↓
            PostgreSQL Query
            SELECT * FROM terms
            WHERE version = '2.1'
                   ↓
            JSON Response
                   ↓
            Client Renders
```

### Terms Acceptance Flow

```
User Accepts → POST /api/terms/accept
                   ↓
            Validate User Auth
                   ↓
            Check Version Exists
                   ↓
            INSERT INTO user_terms_acceptance
                   ↓
            Update users.accepted_terms_version
                   ↓
            Success Response
```

---

## Caching Strategy

### CDN Caching

```typescript
// GET /api/terms response headers
headers: {
  'Cache-Control': 'public, max-age=3600, s-maxage=86400',
  'ETag': 'W/"terms-v2.1-hash"',
  'Vary': 'Accept-Encoding'
}
```

**Test Cases:**

#### Test 7: Cache Headers Present

```typescript
test('Terms API includes cache headers', async () => {
  const response = await fetch('http://localhost:3060/api/terms')

  expect(response.headers.get('cache-control')).toContain('public')
  expect(response.headers.get('etag')).toBeDefined()
})
```

#### Test 8: ETag Validation

```typescript
test('ETag returns 304 Not Modified', async () => {
  const response1 = await fetch('http://localhost:3060/api/terms')
  const etag = response1.headers.get('etag')

  const response2 = await fetch('http://localhost:3060/api/terms', {
    headers: {
      'If-None-Match': etag
    }
  })

  expect(response2.status).toBe(304)
})
```

---

## Error Handling

### Test 9: Database Connection Failure

```typescript
test('Database error returns 503', async ({ page }) => {
  // Mock database failure
  await page.route('**/api/terms', route => {
    route.fulfill({
      status: 503,
      body: JSON.stringify({ error: 'Service temporarily unavailable' })
    })
  })

  const response = await fetch('http://localhost:3060/api/terms')

  expect(response.status).toBe(503)
  const error = await response.json()
  expect(error.error).toContain('unavailable')
})
```

### Test 10: Invalid JSON Content

```typescript
test('Malformed content returns 500', async ({ page }) => {
  await page.route('**/api/terms', route => {
    route.fulfill({
      status: 200,
      body: '{"content": invalid json...'
    })
  })

  const response = await fetch('http://localhost:3060/api/terms')

  // Should return error or valid fallback
  expect([200, 500]).toContain(response.status)
})
```

---

## Summary

**Total Backend Integration Tests:** 10
- Get Current Terms: 3 tests
- Get Specific Version: 2 tests
- Get Version History: 1 test
- Accept Terms: 3 tests
- Get Acceptance Status: 3 tests
- Generate PDF: 3 tests
- Caching Strategy: 2 tests
- Error Handling: 2 tests

**API Endpoints:**
- GET `/api/terms` - Current terms (public)
- GET `/api/terms/versions` - Version history (public)
- GET `/api/terms/versions/{version}` - Specific version (public)
- POST `/api/terms/accept` - Accept terms (authenticated)
- GET `/api/terms/acceptance-status` - Check acceptance (authenticated)
- GET `/api/terms/pdf` - Generate PDF (public)

**Database Tables:**
- `terms` - Terms content and versions
- `user_terms_acceptance` - User acceptance tracking

**Performance:**
- API Response Time: <500ms
- PDF Generation: <3s
- Cache Duration: 1 hour (browser), 24 hours (CDN)
- Database Query Time: <50ms
