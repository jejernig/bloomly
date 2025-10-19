import { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Privacy Policy | Bloomly.io',
  description: 'Privacy Policy for Bloomly.io - Learn how we collect, use, and protect your personal information as an AI-powered Instagram content creation platform for fashion boutiques.',
  robots: {
    index: true,
    follow: true,
  },
}

export default function PrivacyPolicyPage() {
  const currentDate = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })

  return (
    <main className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 py-8">
      <div className="max-w-7xl mx-auto px-6 sm:px-8">
        {/* Header */}
        <div className="mb-8">
          <Link 
            href="/" 
            className="inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors mb-6 no-print"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Back to Bloomly.io
          </Link>
          
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <div className="mb-4">
              <h1 className="text-4xl font-bold text-gray-900 mb-2">Privacy Policy</h1>
              <div className="text-sm text-gray-600">
                <p><strong>Version:</strong> 2.1</p>
                <p><strong>Effective Date:</strong> {currentDate}</p>
                <p><strong>Last Updated:</strong> {currentDate}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8 prose prose-lg max-w-none">
          {/* Section 1: Introduction and Data Controller Information */}
          <section id="introduction" className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">1. Introduction and Data Controller Information</h2>
            <p className="text-gray-700 mb-4">
              Bloomly.io (&ldquo;Company,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your personal information when you use our AI-powered Instagram content creation platform for fashion boutiques.
            </p>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">1.1 Data Controller Identity</h3>
            <div className="bg-gray-50 rounded-lg p-6 mb-4">
              <p className="text-gray-700"><strong>Company Name:</strong> Bloomly.io</p>
              <p className="text-gray-700"><strong>Email:</strong> privacy@bloomly.io</p>
              <p className="text-gray-700"><strong>Data Protection Officer:</strong> dpo@bloomly.io</p>
              <p className="text-gray-700"><strong>Website:</strong> https://bloomly.io</p>
              <p className="text-gray-700"><strong>Support:</strong> support@bloomly.io</p>
            </div>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">1.2 Scope of This Policy</h3>
            <p className="text-gray-700 mb-4">This Privacy Policy applies to all users of our Service, including:</p>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li>Fashion boutique owners and staff</li>
              <li>Content creators and marketers</li>
              <li>Anyone accessing our website, mobile application, or AI design tools</li>
            </ul>
          </section>

          {/* Section 2: Information We Collect */}
          <section id="information-we-collect" className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">2. Information We Collect</h2>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">2.1 Information You Provide Directly</h3>
            
            <h4 className="text-lg font-medium text-gray-700 mb-2">Account Information</h4>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li>Full name and business name</li>
              <li>Email address and phone number</li>
              <li>Password (encrypted)</li>
              <li>Business address and billing information</li>
            </ul>
            
            <h4 className="text-lg font-medium text-gray-700 mb-2">Content and Preferences</h4>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li>Instagram content and captions you create</li>
              <li>Design preferences and brand kits</li>
              <li>Templates and assets you upload</li>
              <li>Project data and collaboration settings</li>
            </ul>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">2.2 Information Collected Automatically</h3>
            <p className="text-gray-700 mb-4">We automatically collect certain information about your device and usage patterns:</p>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li>Device information (type, operating system, browser)</li>
              <li>IP address and location data</li>
              <li>Usage analytics and feature interactions</li>
              <li>Canvas editor activity and performance metrics</li>
              <li>Session duration and navigation patterns</li>
            </ul>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">2.3 Information from Third-Party Sources</h3>
            
            <h4 className="text-lg font-medium text-gray-700 mb-2">Instagram Business API</h4>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li>Instagram account profile information</li>
              <li>Post performance and engagement metrics</li>
              <li>Follower demographics and audience insights</li>
            </ul>
            
            <h4 className="text-lg font-medium text-gray-700 mb-2">Google OAuth</h4>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li>Email address and profile information</li>
              <li>Authentication tokens for secure login</li>
            </ul>
            
            <h4 className="text-lg font-medium text-gray-700 mb-2">Payment Processors</h4>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li>Payment transaction details (processed by Stripe)</li>
              <li>Billing history and subscription status</li>
            </ul>
          </section>

          {/* Section 3: How We Use Your Information */}
          <section id="how-we-use" className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">3. How We Use Your Information</h2>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">Service Provision</h3>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li>AI-powered design tools and content creation</li>
              <li>Instagram integration and publishing</li>
              <li>Project management and collaboration features</li>
              <li>Analytics and performance tracking for Instagram content</li>
            </ul>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">AI-Powered Services</h3>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li>Content generation and design suggestions</li>
              <li>Machine learning model improvement</li>
              <li>Personalized template recommendations</li>
              <li>Fashion-specific content optimization</li>
            </ul>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">Communication & Support</h3>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li>Customer support and technical assistance</li>
              <li>Service updates and feature announcements</li>
              <li>Billing and subscription notifications</li>
              <li>Security alerts and account notifications</li>
            </ul>
          </section>

          {/* Section 4: Your Privacy Rights */}
          <section id="privacy-rights" className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">4. Your Privacy Rights</h2>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">GDPR Rights (EU/EEA Users)</h3>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-4">
              <ul className="list-disc list-inside text-gray-700 pl-4">
                <li><strong>Right of Access:</strong> Request copies of your personal information</li>
                <li><strong>Right to Rectification:</strong> Correct inaccurate or incomplete data</li>
                <li><strong>Right to Erasure:</strong> Request deletion of your personal data (&ldquo;right to be forgotten&rdquo;)</li>
                <li><strong>Right to Restrict Processing:</strong> Limit how we process your data</li>
                <li><strong>Right to Data Portability:</strong> Receive your data in a structured, machine-readable format</li>
                <li><strong>Right to Object:</strong> Object to processing based on legitimate interests</li>
              </ul>
              <p className="text-gray-700 mt-4"><strong>Response Time:</strong> Within 30 days (GDPR)</p>
            </div>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">CCPA Rights (California Users)</h3>
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-4">
              <ul className="list-disc list-inside text-gray-700 pl-4">
                <li><strong>Right to Know:</strong> Request disclosure of data collection and sharing practices</li>
                <li><strong>Right to Delete:</strong> Request deletion of personal information we collect</li>
                <li><strong>Right to Correct:</strong> Request correction of inaccurate personal information</li>
                <li><strong>Right to Opt-Out:</strong> Opt-out of sale or sharing of personal information</li>
                <li><strong>Right to Portability:</strong> Request a copy of your data in a portable format</li>
                <li><strong>Non-Discrimination:</strong> We will not discriminate against you for exercising your rights</li>
              </ul>
              <p className="text-gray-700 mt-4"><strong>Response Time:</strong> 45 days (CCPA)</p>
            </div>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">How to Exercise Your Rights</h3>
            <p className="text-gray-700 mb-4">To exercise any of these rights, please contact us at:</p>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li>Email: privacy@bloomly.io</li>
              <li>Data Protection Officer: dpo@bloomly.io</li>
              <li>Support: support@bloomly.io</li>
            </ul>
          </section>

          {/* Section 5: Data Security and Protection */}
          <section id="data-security" className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">5. Data Security and Protection</h2>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">Technical Safeguards</h3>
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-4">
              <ul className="list-disc list-inside text-gray-700 pl-4">
                <li><strong>Encryption:</strong> TLS 1.3 in transit, AES-256 at rest</li>
                <li><strong>Access Controls:</strong> Role-based access and multi-factor authentication</li>
                <li><strong>Infrastructure:</strong> SOC 2 Type II compliant cloud providers</li>
                <li><strong>Monitoring:</strong> 24/7 security monitoring and incident response</li>
                <li><strong>Backups:</strong> Automated daily backups with disaster recovery procedures</li>
              </ul>
            </div>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">Organizational Safeguards</h3>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-4">
              <ul className="list-disc list-inside text-gray-700 pl-4">
                <li><strong>Privacy by Design:</strong> Data protection integrated into development lifecycle</li>
                <li><strong>Staff Training:</strong> Regular security and privacy training for all employees</li>
                <li><strong>Vendor Management:</strong> Third-party security assessments and compliance requirements</li>
                <li><strong>Incident Response:</strong> Documented procedures for data breach response and notification</li>
              </ul>
            </div>
          </section>

          {/* Section 6: Cookies and Tracking */}
          <section id="cookies" className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">6. Cookies and Tracking</h2>
            <p className="text-gray-700 mb-4">We use cookies and similar tracking technologies to enhance your experience:</p>
            
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li><strong>Essential Cookies (Always Active)</strong>: Required for authentication, security, and core functionality</li>
              <li><strong>Analytics Cookies (With Consent)</strong>: Help us understand usage patterns and improve the Service</li>
              <li><strong>Marketing Cookies (With Consent)</strong>: Enable personalized content and targeted advertising</li>
            </ul>
            
            <p className="text-gray-700 mb-4">
              <strong>Cookie Management:</strong> You can control cookies through your browser settings. Note that disabling certain cookies may limit Service functionality.
            </p>
            
            <p className="text-gray-700 mb-4">
              <strong>Global Privacy Control (GPC):</strong> We respect Global Privacy Control (GPC) preferences and honor opt-out signals from your browser.
            </p>
          </section>

          {/* Section 7: Data Retention and International Transfers */}
          <section id="data-retention" className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">7. Data Retention and International Transfers</h2>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">Data Retention</h3>
            <div className="bg-gray-50 rounded-lg p-6 mb-4">
              <ul className="list-disc list-inside text-gray-700 pl-4">
                <li><strong>Active Accounts:</strong> Retained while account remains active</li>
                <li><strong>Inactive Accounts:</strong> Deleted after 3 years of inactivity</li>
                <li><strong>Closed Accounts:</strong> Core data deleted within 30 days (some data may be retained for legal compliance)</li>
                <li><strong>Billing Records:</strong> Retained for 7 years for tax and accounting purposes</li>
                <li><strong>Support Tickets:</strong> Retained for 3 years for quality assurance</li>
              </ul>
            </div>
            
            <h3 className="text-xl font-medium text-gray-800 mb-3">International Data Transfers</h3>
            <p className="text-gray-700 mb-4">
              We may transfer your personal information to countries outside your jurisdiction. We ensure adequate protection through:
            </p>
            <ul className="list-disc list-inside text-gray-700 pl-4 mb-4">
              <li><strong>Standard Contractual Clauses:</strong> EU-approved data transfer mechanisms</li>
              <li><strong>Adequacy Decisions:</strong> Transfers to countries with adequacy decisions from the EU Commission</li>
              <li><strong>Privacy Shield Alternatives:</strong> Compliance with post-Schrems II frameworks</li>
            </ul>
          </section>

          {/* Section 8: Contact Us */}
          <section id="contact" className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">8. Contact Us</h2>
            <p className="text-gray-700 mb-4">
              For questions about this Privacy Policy or to exercise your privacy rights, please contact us:
            </p>
            <div className="bg-gray-50 rounded-lg p-6">
              <p className="text-gray-700"><strong>Email:</strong> privacy@bloomly.io</p>
              <p className="text-gray-700"><strong>Support:</strong> support@bloomly.io</p>
              <p className="text-gray-700"><strong>Data Protection Officer:</strong> dpo@bloomly.io</p>
              <p className="text-gray-700"><strong>Website:</strong> https://bloomly.io</p>
            </div>
          </section>
        </div>

        {/* Navigation */}
        <div className="mt-8 flex justify-between items-center">
          <Link 
            href="/terms" 
            className="text-pink-600 hover:text-pink-700 font-medium"
          >
            View Terms of Service
          </Link>
          <Link 
            href="/" 
            className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  )
}