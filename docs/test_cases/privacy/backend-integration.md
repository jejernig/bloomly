# Privacy Policy Page - Backend Integration Test Cases

**Test Suite:** Privacy Policy API Integration
**Page:** `/privacy`
**Purpose:** Validate API endpoints, data flow, and error handling

## API Endpoints

### 1. Get Current Privacy Policy

**GET** `/api/privacy`
**Auth:** Not required (public)
**Cache:** 1 hour (browser), 24 hours (CDN)

**Response Schema:**
```typescript
interface PrivacyPolicyResponse {
  version: string
  effectiveDate: string
  lastUpdated: string
  content: {
    sections: Array<{
      id: string
      title: string
      content: string
    }>
  }
  summary: string
}
```

#### Test 1.1: Successful Privacy Fetch

```typescript
test('Privacy policy API returns 200 with valid data', async () => {
  const response = await apiRequest<PrivacyPolicyResponse>('/api/privacy')

  expect(response.status).toBe(200)
  expect(response.data.version).toBeDefined()
  expect(response.data.content.sections).toHaveLength(11) // 11 sections
  expect(response.data.content.sections[0].id).toBe('information-collection')
})
```

#### Test 1.2: ETag Caching

```typescript
test('Privacy API returns ETag header', async () => {
  const response = await fetch('http://localhost:3060/api/privacy')

  const etag = response.headers.get('etag')
  expect(etag).toBeDefined()
  expect(etag).toMatch(/^"[a-f0-9]+"$/)
})
```

---

### 2. Get Privacy Policy Version History

**GET** `/api/privacy/versions`
**Auth:** Not required (public)

#### Test 2.1: Version History Fetched

```typescript
test('Version history API returns all versions', async () => {
  const response = await apiRequest('/api/privacy/versions')

  expect(response.status).toBe(200)
  expect(Array.isArray(response.data)).toBe(true)
  expect(response.data.length).toBeGreaterThanOrEqual(4) // v1.0, v1.5, v2.0, v2.1

  // Verify structure
  response.data.forEach(version => {
    expect(version).toHaveProperty('version')
    expect(version).toHaveProperty('effectiveDate')
    expect(version).toHaveProperty('summary')
  })
})
```

---

### 3. Get Specific Privacy Policy Version

**GET** `/api/privacy/versions/{version}`
**Auth:** Not required (public)

#### Test 3.1: Specific Version Fetched

```typescript
test('Specific version API returns correct data', async () => {
  const response = await apiRequest('/api/privacy/versions/v2.0')

  expect(response.status).toBe(200)
  expect(response.data.version).toBe('2.0')
  expect(response.data.content.sections).toHaveLength(11)
})
```

#### Test 3.2: Non-Existent Version Returns 404

```typescript
test('Non-existent version returns 404', async () => {
  const response = await fetch('http://localhost:3060/api/privacy/versions/v99.9')

  expect(response.status).toBe(404)
})
```

---

### 4. Generate PDF

**GET** `/api/privacy/pdf`
**Auth:** Not required (public)

#### Test 4.1: PDF Generated Successfully

```typescript
test('PDF generation API returns PDF file', async () => {
  const response = await fetch('http://localhost:3060/api/privacy/pdf')

  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toBe('application/pdf')
  expect(response.headers.get('content-disposition')).toContain('attachment')
  expect(response.headers.get('content-disposition')).toContain('Bloomly-Privacy-Policy')
})
```

---

## Data Flow

### Component → API → Database

```
┌─────────────────────────────────┐
│     PrivacyPolicyPage.tsx        │
│  (useEffect on mount)            │
└───────────┬─────────────────────┘
            │ apiRequest('/api/privacy')
            ▼
┌─────────────────────────────────┐
│   /api/privacy                   │
│   (no auth required)             │
└───────────┬─────────────────────┘
            │ Supabase Query
            ▼
┌─────────────────────────────────┐
│   PostgreSQL                     │
│   - privacy_policy table         │
└───────────┬─────────────────────┘
            │ Current version + content
            ▼
┌─────────────────────────────────┐
│   PrivacyPolicyPage.tsx          │
│   (setState with transformed)    │
└─────────────────────────────────┘
```

---

## Database Schema

```sql
CREATE TABLE privacy_policy (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  version VARCHAR(20) NOT NULL UNIQUE,
  effective_date DATE NOT NULL,
  last_updated TIMESTAMP NOT NULL DEFAULT NOW(),
  content JSONB NOT NULL,
  summary TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- RLS: Privacy policy is public
CREATE POLICY privacy_policy_select_policy ON privacy_policy
  FOR SELECT USING (true);

-- Indexes for performance
CREATE INDEX idx_privacy_policy_version ON privacy_policy(version);
CREATE INDEX idx_privacy_policy_effective_date ON privacy_policy(effective_date DESC);
```

---

## Caching Strategy

### ETag Validation

```typescript
test('ETag returns 304 Not Modified', async () => {
  const response1 = await fetch('http://localhost:3060/api/privacy')
  const etag = response1.headers.get('etag')

  const response2 = await fetch('http://localhost:3060/api/privacy', {
    headers: { 'If-None-Match': etag }
  })

  expect(response2.status).toBe(304)
})
```

### Cache-Control Headers

```typescript
test('Cache-Control headers set correctly', async () => {
  const response = await fetch('http://localhost:3060/api/privacy')

  const cacheControl = response.headers.get('cache-control')
  expect(cacheControl).toContain('public')
  expect(cacheControl).toContain('max-age=3600') // 1 hour browser cache
})
```

---

## Error Handling

### Test 5: API Timeout

```typescript
test('Privacy API handles timeout gracefully', async ({ page }) => {
  await page.route('**/api/privacy', route => {
    // Never resolve (simulates timeout)
  })

  await page.goto('http://localhost:3060/privacy')

  // Wait for timeout (10s)
  await page.waitForTimeout(11000)

  // Fallback data should be shown
  await expect(page.locator('h1')).toContainText('Privacy Policy')
  await expect(page.locator('[role="alert"]')).toContainText('timeout')
})
```

---

## Summary

**Total API Tests:** 10
- Get Current Privacy: 2 tests
- Version History: 1 test
- Specific Version: 2 tests
- PDF Generation: 1 test
- Caching: 2 tests
- Error Handling: 2 tests

**API Endpoints:**
- GET `/api/privacy` - Current privacy policy (public, cached 1h)
- GET `/api/privacy/versions` - Version history (public)
- GET `/api/privacy/versions/{version}` - Specific version (public)
- GET `/api/privacy/pdf` - Generate PDF (public)

**Performance Targets:**
- API Response Time: <500ms
- Cache Duration: 1 hour (browser), 24 hours (CDN)
- Timeout: 10s
- PDF Generation: <3s
