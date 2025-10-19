# Security Testing: [FEATURE_NAME]

**Purpose**: Validate security controls, vulnerability protection, authentication, authorization, and data protection for [FEATURE_NAME]

---

## 📋 Instructions for Using This Template

This template is designed to be **portable across any project**. Replace all placeholders in `[BRACKETS]` with your project-specific values:

### Security Placeholders

- `[FEATURE_NAME]` - Name of the feature being tested (e.g., "User Profile", "Payment", "Admin Dashboard")
- `[/feature-route]` - URL route to the feature (e.g., "/profile", "/admin", "/checkout")
- `[API_ENDPOINT]` - Backend API endpoint (e.g., "/api/v1/users")
- `[ROLE_1]`, `[ROLE_2]`, `[ADMIN_ROLE]` - User roles in your system
- `[SENSITIVE_DATA]` - Types of sensitive data (e.g., "credit card", "SSN", "health records")
- `[AUTH_METHOD]` - Authentication method (e.g., "JWT", "OAuth2", "Session-based")

### Example Transformation

**Template Version**:

```markdown
## Authentication Testing

### Scenario: Unauthorized Access

**Given** user is not authenticated
**When** attempts to access [/feature-route]
**Then** is redirected to login page
```

**Your Implementation** (E-commerce):

```markdown
## Authentication Testing

### Scenario: Unauthorized Access

**Given** user is not authenticated
**When** attempts to access /checkout
**Then** is redirected to login page
```

**Your Implementation** (Healthcare Portal):

```markdown
## Authentication Testing

### Scenario: Unauthorized Access

**Given** user is not authenticated
**When** attempts to access /patient-records
**Then** is redirected to login page
```

---

## Security Success Criteria

### Authentication & Authorization

- ✅ Unauthorized users cannot access protected resources
- ✅ Users can only access resources they have permission for
- ✅ Session management is secure (timeout, invalidation, hijacking protection)
- ✅ Multi-factor authentication works correctly (if applicable)
- ✅ Password policies are enforced

### Data Protection

- ✅ Sensitive data is encrypted in transit (HTTPS/TLS)
- ✅ Sensitive data is encrypted at rest
- ✅ [SENSITIVE_DATA] is never exposed in logs or error messages
- ✅ Personal data can be deleted upon request (GDPR/CCPA compliance)
- ✅ Data access is properly audited and logged

### Input Validation & Injection Protection

- ✅ All user inputs are validated and sanitized
- ✅ SQL injection attacks are prevented
- ✅ XSS (Cross-Site Scripting) attacks are prevented
- ✅ Command injection is prevented
- ✅ Path traversal attacks are blocked

### API Security

- ✅ API endpoints require proper authentication
- ✅ Rate limiting is implemented
- ✅ CORS is properly configured
- ✅ API responses don't leak sensitive information
- ✅ API versioning doesn't expose vulnerabilities

### OWASP Top 10 Compliance

- ✅ All OWASP Top 10 vulnerabilities have been tested
- ✅ Security headers are properly configured
- ✅ Dependencies are scanned for known vulnerabilities
- ✅ Error handling doesn't expose system information
- ✅ Security monitoring and logging is in place

---

## Authentication Testing

### Scenario 1: Unauthorized Access to Protected Resource

**Given** user is not authenticated
**When** attempts to access [/feature-route]
**Then** is redirected to login page
**And** original URL is preserved for post-login redirect
**And** no data from protected resource is visible

**Maestro Test Pattern**:

```yaml
- launchApp
- evalScript:
    label: Clear authentication state
    script: |
      localStorage.removeItem('auth_token');
      sessionStorage.clear();

# Attempt to access protected route
- tapOn:
    text: 'Navigate to [FEATURE_NAME]'

- extendedWaitUntil:
    visible: 'Sign in to your account'
    timeout: 3000

- evalScript:
    label: Verify redirect to login
    script: |
      const currentURL = window.location.pathname;
      if (!currentURL.includes('/login') && !currentURL.includes('/sign-in')) {
        throw new Error('Unauthorized access not blocked - user was not redirected to login');
      }
```

### Scenario 2: Session Timeout

**Given** user is authenticated and viewing [FEATURE_NAME]
**When** session expires due to inactivity
**Then** user is logged out automatically
**And** is redirected to login page
**And** sees message: "Your session has expired"
**And** can log back in to resume work

**Security Requirements**:

- Session timeout period: [15-30 minutes recommended]
- Warning before timeout: [2-5 minutes before]
- Secure session storage (HttpOnly, Secure, SameSite cookies)
- Session invalidation on logout

### Scenario 3: Concurrent Session Management

**Given** user is logged in on Device A
**When** logs in on Device B with same credentials
**Then** [choose one]:

- **Option A**: Device A session is invalidated (single session)
- **Option B**: Both sessions remain active (allow multiple devices)
- **Option C**: User is prompted to choose which session to keep

**Security Consideration**: Document your multi-device strategy and test accordingly.

### Scenario 4: Invalid/Expired Token Handling

**Given** user has expired [AUTH_METHOD] token
**When** makes API request to [API_ENDPOINT]
**Then** receives 401 Unauthorized response
**And** is redirected to login page
**And** token is cleared from storage

**Token Security**:

- Tokens should have reasonable expiration times
- Refresh tokens should be securely stored
- Token renewal should be handled transparently
- Revoked tokens should be permanently invalid

---

## Authorization Testing (Role-Based Access Control)

### Scenario 1: Insufficient Permissions

**Given** user is authenticated as [ROLE_1]
**When** attempts to access [ADMIN_ROLE]-only feature
**Then** receives 403 Forbidden response
**And** sees user-friendly error message
**And** is NOT shown sensitive information

**What to Test**:

- [ ] Regular user cannot access admin routes
- [ ] User cannot modify another user's data
- [ ] User cannot escalate their own privileges
- [ ] API endpoints enforce authorization (not just UI)

### Scenario 2: Horizontal Privilege Escalation

**Given** [ROLE_1] user with ID=123
**When** attempts to access /api/users/456/[resource]
**Then** request is denied with 403 Forbidden
**And** no data from user 456 is returned
**And** attempt is logged for security monitoring

**Example Attack Vectors**:

```
# Direct object reference manipulation
GET /api/users/456/profile  (trying to access another user's profile)
PUT /api/orders/789         (trying to modify another user's order)
DELETE /api/documents/321   (trying to delete another user's document)
```

### Scenario 3: Vertical Privilege Escalation

**Given** user is [ROLE_1] (non-admin)
**When** attempts to perform admin-only action
**Then** action is blocked
**And** receives 403 Forbidden
**And** no system state is changed

**Example Admin-Only Actions**:

- Accessing user management pages
- Modifying system settings
- Viewing audit logs
- Deleting other users' content
- Accessing financial/sensitive reports

---

## Input Validation & Injection Protection

### Scenario 1: SQL Injection Prevention

**Given** [FEATURE_NAME] accepts user input
**When** malicious SQL is entered in input fields
**Then** input is properly sanitized/escaped
**And** no SQL injection occurs
**And** no database error is exposed to user

**SQL Injection Test Strings**:

```sql
' OR '1'='1
'; DROP TABLE users; --
admin'--
1' UNION SELECT NULL, NULL, NULL--
' OR 1=1--
```

**Maestro Test Pattern**:

```yaml
- tapOn:
    text: '[Input Field Label]'
- inputText: "' OR '1'='1"
- tapOn:
    text: 'Submit'

- evalScript:
    label: Verify SQL injection is blocked
    script: |
      // Check for SQL error messages (should NOT appear)
      const errorMessages = document.body.textContent;

      if (errorMessages.includes('SQL') ||
          errorMessages.includes('mysql') ||
          errorMessages.includes('ORA-') ||
          errorMessages.includes('syntax error')) {
        throw new Error('SQL error message exposed to user - potential SQL injection vulnerability');
      }

      // Verify generic error or input sanitization
      const validationError = document.querySelector('[data-testid="input-error"]');
      if (validationError) {
        console.log('Input properly validated/sanitized');
      }
```

### Scenario 2: XSS (Cross-Site Scripting) Prevention

**Given** user can input text that will be displayed
**When** malicious JavaScript is entered
**Then** script does not execute
**And** input is sanitized/escaped
**And** renders as plain text if displayed

**XSS Test Strings**:

```html
<script>alert('XSS')</script>
<img src=x onerror=alert('XSS')>
<svg onload=alert('XSS')>
javascript:alert('XSS')
<iframe src="javascript:alert('XSS')"></iframe>
```

**Types of XSS to Test**:

- **Stored XSS**: Malicious script saved to database and displayed to other users
- **Reflected XSS**: Malicious script in URL parameter reflected in page
- **DOM-based XSS**: JavaScript execution through DOM manipulation

**Test Coverage**:

- [ ] Text inputs (forms, comments, chat)
- [ ] URL parameters
- [ ] HTTP headers (User-Agent, Referer)
- [ ] File uploads (filenames, metadata)
- [ ] Rich text editors

### Scenario 3: Command Injection Prevention

**Given** [FEATURE_NAME] executes system commands based on user input
**When** malicious command syntax is entered
**Then** input is validated and sanitized
**And** no unauthorized command execution occurs
**And** dangerous characters are blocked

**Command Injection Test Strings**:

```bash
; ls -la
| cat /etc/passwd
&& rm -rf /
`whoami`
$(cat /etc/passwd)
```

**Note**: Only applicable if your feature executes system commands (file operations, image processing, etc.)

### Scenario 4: Path Traversal Prevention

**Given** [FEATURE_NAME] accesses files based on user input
**When** path traversal sequences are entered
**Then** access is restricted to allowed directories
**And** no unauthorized file access occurs
**And** error doesn't reveal file system structure

**Path Traversal Test Strings**:

```
../../../etc/passwd
....//....//....//etc/passwd
..%2F..%2F..%2Fetc/passwd
%2e%2e%2f%2e%2e%2f%2e%2e%2fetc/passwd
```

---

## Sensitive Data Protection

### Scenario 1: Sensitive Data in Transit

**Given** [FEATURE_NAME] transmits sensitive data
**When** data is sent between client and server
**Then** connection uses HTTPS/TLS
**And** TLS version is 1.2 or higher
**And** strong cipher suites are used
**And** certificate is valid and trusted

**TLS Configuration Check**:

```bash
# Test TLS configuration
curl -I https://[your-domain][/feature-route]

# Check for HSTS header
# Strict-Transport-Security: max-age=31536000; includeSubDomains
```

**Security Headers Checklist**:

- [ ] `Strict-Transport-Security` (HSTS)
- [ ] `X-Content-Type-Options: nosniff`
- [ ] `X-Frame-Options: DENY` or `SAMEORIGIN`
- [ ] `X-XSS-Protection: 1; mode=block`
- [ ] `Content-Security-Policy` (CSP)
- [ ] `Referrer-Policy: no-referrer` or `strict-origin-when-cross-origin`

### Scenario 2: Sensitive Data at Rest

**Given** [SENSITIVE_DATA] is stored in database
**When** data is persisted
**Then** sensitive fields are encrypted
**And** encryption keys are properly managed
**And** database backups are also encrypted

**Data to Encrypt**:

- Passwords (hashed with bcrypt/scrypt/Argon2)
- Credit card numbers
- Social Security Numbers
- Health records
- Personal Identifiable Information (PII)
- API keys and secrets

### Scenario 3: Sensitive Data in Logs

**Given** application logs events
**When** errors or actions are logged
**Then** [SENSITIVE_DATA] is never logged
**And** PII is redacted from logs
**And** authentication tokens are not logged

**Bad Logging Examples** (DO NOT DO THIS):

```
❌ "User login failed: username=admin, password=P@ssw0rd123"
❌ "API request: Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5..."
❌ "Credit card payment: cardNumber=4111111111111111"
```

**Good Logging Examples**:

```
✅ "User login failed: username=admin"
✅ "API request: Authorization: [REDACTED]"
✅ "Credit card payment: cardNumber=************1111"
```

### Scenario 4: Sensitive Data in Error Messages

**Given** an error occurs in [FEATURE_NAME]
**When** error message is displayed to user
**Then** message is generic and user-friendly
**And** no system internals are exposed
**And** no [SENSITIVE_DATA] is included

**Bad Error Messages**:

```
❌ "Database connection failed: mysql://admin:password@db.internal.com:3306/users"
❌ "NullPointerException at UserService.java:42"
❌ "Invalid credit card: 4111-1111-1111-1111"
```

**Good Error Messages**:

```
✅ "An error occurred. Please try again later."
✅ "Invalid payment information. Please check and try again."
✅ "We couldn't process your request. Contact support if this continues."
```

---

## API Security Testing

### Scenario 1: API Authentication Bypass

**Given** [API_ENDPOINT] requires authentication
**When** request is made without auth token
**Then** receives 401 Unauthorized
**And** no data is returned
**And** error message is generic

**When** request is made with invalid token
**Then** receives 401 Unauthorized
**And** token is not leaked in error response

**Test Coverage**:

- [ ] Missing Authorization header
- [ ] Invalid/malformed token
- [ ] Expired token
- [ ] Token from different user
- [ ] Revoked token

### Scenario 2: API Rate Limiting

**Given** [API_ENDPOINT] has rate limits
**When** excessive requests are made from same client
**Then** receives 429 Too Many Requests after limit
**And** Retry-After header indicates when to retry
**And** legitimate requests are not blocked

**Rate Limiting Strategy**:

- Per-user limits: [e.g., 100 requests/minute]
- Per-IP limits: [e.g., 1000 requests/hour]
- Per-endpoint limits: [varies by endpoint]
- Burst allowance: [e.g., 20 requests immediate, then throttle]

**Maestro Test Pattern**:

```yaml
- evalScript:
    label: Test rate limiting
    script: |
      const endpoint = '[API_ENDPOINT]';
      const requests = [];

      // Make rapid requests to trigger rate limit
      for (let i = 0; i < 150; i++) {
        requests.push(
          fetch(endpoint, {
            headers: { 'Authorization': 'Bearer ' + localStorage.getItem('auth_token') }
          })
        );
      }

      const responses = await Promise.all(requests);
      const rateLimited = responses.filter(r => r.status === 429);

      if (rateLimited.length === 0) {
        throw new Error('Rate limiting not working - no 429 responses received');
      }

      console.log(`Rate limiting working: ${rateLimited.length} requests blocked`);
```

### Scenario 3: CORS Configuration

**Given** API is accessed from web application
**When** cross-origin requests are made
**Then** CORS headers are properly configured
**And** only allowed origins can access API
**And** credentials are handled securely

**CORS Headers to Validate**:

```http
Access-Control-Allow-Origin: https://[your-domain]  (NOT *)
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Allow-Credentials: true
Access-Control-Max-Age: 86400
```

**Security Requirement**: Never use `Access-Control-Allow-Origin: *` with `Access-Control-Allow-Credentials: true`

### Scenario 4: API Response Data Leakage

**Given** API returns data to client
**When** response is received
**Then** only authorized data is included
**And** no internal IDs or system info is exposed
**And** no other users' data is leaked

**Data Leakage Examples to Prevent**:

```json
❌ {
  "user": {
    "id": 123,
    "name": "John Doe",
    "internal_user_id": "EMP-456",        // Internal system ID
    "db_table": "users_production",       // Database info
    "admin": false,
    "admin_secret_key": null              // Sensitive field (even if null)
  }
}

✅ {
  "user": {
    "id": 123,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

---

## OWASP Top 10 Testing

### A01:2021 – Broken Access Control

**Test Coverage**:

- [ ] URL-based access control bypass (force browsing)
- [ ] Missing function level access control
- [ ] Insecure direct object references (IDOR)
- [ ] Horizontal/vertical privilege escalation
- [ ] CORS misconfiguration

**Scenario**: Force Browsing to Admin Pages

```
# Even if link is hidden, can user access by typing URL?
/admin
/admin/users
/api/admin/settings
```

### A02:2021 – Cryptographic Failures

**Test Coverage**:

- [ ] Sensitive data transmitted over HTTP
- [ ] Weak encryption algorithms
- [ ] Hardcoded secrets in code
- [ ] Unencrypted backups
- [ ] Weak password hashing

**Scenario**: Check for Hardcoded Secrets

```bash
# Search codebase for potential secrets
grep -r "password\s*=\s*['\"]" .
grep -r "api_key\s*=\s*['\"]" .
grep -r "secret\s*=\s*['\"]" .
```

### A03:2021 – Injection

**Test Coverage**:

- [ ] SQL injection
- [ ] NoSQL injection
- [ ] OS command injection
- [ ] LDAP injection
- [ ] XPath injection

**Already covered in Input Validation section above.**

### A04:2021 – Insecure Design

**Test Coverage**:

- [ ] Missing security requirements in design
- [ ] Inadequate threat modeling
- [ ] Missing security controls
- [ ] Lack of defense in depth
- [ ] No security by design principles

### A05:2021 – Security Misconfiguration

**Test Coverage**:

- [ ] Default credentials still active
- [ ] Error messages expose stack traces
- [ ] Directory listing enabled
- [ ] Unnecessary features/ports/services enabled
- [ ] Missing security headers

**Scenario**: Check for Default Credentials

```
# Common default credentials to test
admin/admin
admin/password
root/root
test/test
```

### A06:2021 – Vulnerable and Outdated Components

**Test Coverage**:

- [ ] Dependencies with known vulnerabilities
- [ ] Outdated frameworks/libraries
- [ ] No dependency scanning in CI/CD
- [ ] No SBOM (Software Bill of Materials)

**Automated Scanning**:

```bash
# NPM
npm audit

# Check specific package
npm ls [package-name]

# Fix vulnerabilities
npm audit fix
```

### A07:2021 – Identification and Authentication Failures

**Test Coverage**:

- [ ] Weak password policies
- [ ] Credential stuffing attacks
- [ ] No brute force protection
- [ ] Session fixation
- [ ] Insecure password recovery

**Scenario**: Brute Force Protection

```
# Should be blocked after N failed attempts
POST /api/login (attempt 1) - 401
POST /api/login (attempt 2) - 401
POST /api/login (attempt 3) - 401
...
POST /api/login (attempt 10) - 429 Too Many Requests
```

### A08:2021 – Software and Data Integrity Failures

**Test Coverage**:

- [ ] No integrity verification for downloads/updates
- [ ] No CI/CD pipeline security
- [ ] Unverified deserialization
- [ ] No code signing

### A09:2021 – Security Logging and Monitoring Failures

**Test Coverage**:

- [ ] No logging of security events
- [ ] Logs don't capture enough information
- [ ] No monitoring/alerting
- [ ] No incident response procedures

**Security Events to Log**:

- Login attempts (success and failure)
- Authorization failures
- Input validation failures
- Critical errors
- Configuration changes

### A10:2021 – Server-Side Request Forgery (SSRF)

**Test Coverage**:

- [ ] URL validation for external requests
- [ ] No allow-list for external domains
- [ ] Internal resources accessible from user input
- [ ] No network segmentation

**SSRF Test Examples**:

```
# Try to access internal resources
http://localhost/admin
http://127.0.0.1/
http://169.254.169.254/  (AWS metadata endpoint)
http://internal-service/
```

---

## Security Headers Validation

### Scenario: Security Headers Present and Configured

**When** page [/feature-route] loads
**Then** security headers are present
**And** headers are properly configured

**Maestro Test Pattern**:

```yaml
- launchApp
- evalScript:
    label: Validate security headers
    script: |
      // Fetch page to check headers
      const response = await fetch(window.location.href);
      const headers = response.headers;

      const securityHeaders = {
        'strict-transport-security': headers.get('strict-transport-security'),
        'x-content-type-options': headers.get('x-content-type-options'),
        'x-frame-options': headers.get('x-frame-options'),
        'content-security-policy': headers.get('content-security-policy')
      };

      console.log('Security Headers:', JSON.stringify(securityHeaders, null, 2));

      // Validate HSTS
      if (!securityHeaders['strict-transport-security']) {
        throw new Error('Missing HSTS header');
      }

      // Validate X-Content-Type-Options
      if (securityHeaders['x-content-type-options'] !== 'nosniff') {
        throw new Error('X-Content-Type-Options not set to nosniff');
      }

      // Validate X-Frame-Options
      const frameOptions = securityHeaders['x-frame-options'];
      if (!frameOptions || (frameOptions !== 'DENY' && frameOptions !== 'SAMEORIGIN')) {
        throw new Error('X-Frame-Options not properly configured');
      }
```

**Required Security Headers**:

```http
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), microphone=(), camera=()
```

---

## Password Security Testing

### Scenario 1: Password Strength Requirements

**Given** user is creating/changing password
**When** enters password
**Then** password must meet minimum requirements
**And** weak passwords are rejected
**And** clear guidance is provided

**Minimum Password Requirements**:

- [ ] Minimum length: 8-12 characters
- [ ] Contains uppercase letters
- [ ] Contains lowercase letters
- [ ] Contains numbers
- [ ] Contains special characters
- [ ] Not in common password list
- [ ] Not similar to username/email

### Scenario 2: Password Storage

**Given** user password is stored
**When** stored in database
**Then** password is hashed (not encrypted)
**And** strong hashing algorithm is used (bcrypt, scrypt, Argon2)
**And** salt is unique per password
**And** work factor is appropriate (bcrypt rounds ≥ 10)

**NEVER**: Store passwords in plain text or use weak algorithms (MD5, SHA1)

### Scenario 3: Password Recovery

**Given** user requests password reset
**When** reset process is initiated
**Then** reset token is securely generated
**And** token expires after reasonable time (15-60 minutes)
**And** token is single-use only
**And** old password is not revealed
**And** reset link is sent securely (HTTPS)

---

## File Upload Security

### Scenario 1: File Type Validation

**Given** [FEATURE_NAME] allows file uploads
**When** user uploads file
**Then** file type is validated (whitelist approach)
**And** file extension and MIME type are both checked
**And** only allowed file types are accepted
**And** executable files are blocked

**Allowed File Types** (example):

- Images: .jpg, .jpeg, .png, .gif, .webp
- Documents: .pdf, .docx, .xlsx
- Archives: .zip (if necessary)

**Blocked File Types**:

- Executables: .exe, .bat, .sh, .cmd
- Scripts: .js, .php, .py, .rb
- Other: .html, .svg (can contain scripts)

### Scenario 2: File Size Validation

**Given** file is being uploaded
**When** file size is checked
**Then** file does not exceed maximum size limit
**And** upload is rejected if too large
**And** user sees clear error message

**Recommended Limits**:

- Profile images: 2-5 MB
- Documents: 10-25 MB
- Video: 100-500 MB (if applicable)

### Scenario 3: Malicious File Detection

**Given** file is uploaded
**When** file content is scanned
**Then** malware is detected and blocked
**And** virus scanning is performed
**And** suspicious files are quarantined
**And** admin is notified of malicious uploads

---

## Security Test Coverage Checklist

- [ ] Authentication bypass tested (unauthorized access blocked)
- [ ] Authorization tested (users can only access permitted resources)
- [ ] Session management tested (timeout, hijacking prevention)
- [ ] SQL injection prevention validated
- [ ] XSS prevention validated
- [ ] Command injection prevention tested (if applicable)
- [ ] Path traversal prevention tested
- [ ] Sensitive data encrypted in transit (HTTPS/TLS)
- [ ] Sensitive data encrypted at rest
- [ ] Sensitive data not exposed in logs or errors
- [ ] API authentication enforced
- [ ] API rate limiting implemented
- [ ] CORS properly configured
- [ ] Security headers present and configured
- [ ] Password policies enforced
- [ ] Password storage secure (hashed with strong algorithm)
- [ ] File upload validation implemented
- [ ] OWASP Top 10 vulnerabilities tested
- [ ] Dependency vulnerabilities scanned and resolved
- [ ] Security monitoring and logging in place

---

## Related Documentation

- **[README.md](./README.md)** - Feature overview
- **[role-based.md](./role-based.md)** - Authorization and RBAC testing
- **[edge-cases.md](./edge-cases.md)** - Error handling and input validation
- **[backend-integration.md](./backend-integration.md)** - API security testing
- **OWASP Top 10**: https://owasp.org/www-project-top-ten/
- **Security Headers**: https://securityheaders.com/

---

## Notes for Test Authors

### Security Testing Best Practices

1. **Test from Attacker Perspective**: Think like a hacker - where are the weak points?
2. **Defense in Depth**: Test security at multiple layers (UI, API, database)
3. **Assume Breach Mentality**: What happens if one layer is compromised?
4. **Never Trust Client-Side Validation**: Always validate on server
5. **Least Privilege Principle**: Users should have minimum necessary permissions
6. **Fail Securely**: Errors should default to denying access, not granting it
7. **Keep Security Updated**: Regularly update dependencies and scan for vulnerabilities

### Common Security Mistakes to Avoid

❌ **Avoid**:

- Security through obscurity (hiding vulnerabilities instead of fixing)
- Client-side only validation
- Exposing system internals in error messages
- Using blacklists instead of whitelists
- Storing sensitive data unencrypted
- Ignoring dependency vulnerabilities
- No rate limiting or brute force protection

✅ **Do**:

- Implement defense in depth
- Validate on both client and server
- Use generic error messages for users
- Use whitelists for allowed inputs
- Encrypt all sensitive data
- Regularly scan and update dependencies
- Implement rate limiting and account lockout

### Security Resources

- **OWASP Top 10**: https://owasp.org/www-project-top-ten/
- **OWASP Testing Guide**: https://owasp.org/www-project-web-security-testing-guide/
- **CWE (Common Weakness Enumeration)**: https://cwe.mitre.org/
- **CVE (Common Vulnerabilities and Exposures)**: https://cve.mitre.org/
- **Security Headers**: https://securityheaders.com/
- **Mozilla Observatory**: https://observatory.mozilla.org/
