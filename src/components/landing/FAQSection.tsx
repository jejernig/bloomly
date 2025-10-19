'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

const faqs = [
  {
    question: 'How does the AI content generation work?',
    answer: 'Our AI uses GPT-4 and DALL-E 3 to analyze your brand style, product images, and preferences. It generates Instagram-optimized captions, hashtags, and design suggestions tailored specifically for fashion boutiques. You maintain full creative control and can edit everything before publishing.'
  },
  {
    question: 'Can I connect multiple Instagram accounts?',
    answer: 'Yes! Free tier supports 1 Instagram account, Professional tier supports 3 accounts, and Enterprise tier supports unlimited accounts. This is perfect for boutiques managing multiple locations or brands.'
  },
  {
    question: 'What subscription plan is right for my boutique?',
    answer: 'Start with our Free tier to test features (5 AI generations/month). Most boutiques upgrade to Professional ($29/mo) for 100 generations and brand kits. Enterprise ($99/mo) is ideal for multi-location boutiques or agencies managing multiple clients.'
  },
  {
    question: 'How long does it take to create a post?',
    answer: 'Most users create publication-ready Instagram posts in under 5 minutes. Choose a template, customize with our drag-and-drop editor, generate AI captions, and publish directly to Instagram—all in one seamless workflow.'
  },
  {
    question: 'Is my content data secure and private?',
    answer: 'Absolutely. We use bank-level encryption, comply with GDPR and CCPA regulations, and are SOC 2 Type II certified. Your designs, brand assets, and customer data are never shared or used to train AI models. You retain full ownership of all content you create.'
  },
  {
    question: 'Can I cancel my subscription anytime?',
    answer: 'Yes, cancel anytime with no penalties. Your subscription remains active until the end of your billing period, and you can export all your projects and data. We also offer a 14-day money-back guarantee for paid plans.'
  },
  {
    question: 'Do you offer integrations with other platforms?',
    answer: 'Currently, we support direct publishing to Instagram Business accounts. We\'re actively developing integrations for Facebook, Pinterest, and Shopify. Enterprise customers can access our API for custom integrations.'
  },
  {
    question: 'What kind of support do you provide?',
    answer: 'Free tier gets email support (48-hour response time). Professional includes priority email support (24-hour response) plus live chat. Enterprise customers receive dedicated account management, phone support, and custom onboarding training.'
  }
]

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index)
  }

  return (
    <section id="faq" className="py-16 sm:py-20 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12 sm:mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-lg sm:text-xl text-gray-600 max-w-3xl mx-auto">
            Everything you need to know about Bloomly.io and creating stunning Instagram content for your boutique.
          </p>
        </div>

        <div className="max-w-3xl mx-auto">
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-lg overflow-hidden transition-all hover:border-pink-300"
              >
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 bg-white hover:bg-gray-50 transition-colors"
                  aria-expanded={openIndex === index}
                  aria-controls={`faq-answer-${index}`}
                >
                  <span className="text-lg font-semibold text-gray-900 pr-4">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 text-pink-600 flex-shrink-0 transition-transform duration-200 ${
                      openIndex === index ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id={`faq-answer-${index}`}
                  className={`transition-all duration-200 overflow-hidden ${
                    openIndex === index ? 'max-h-96' : 'max-h-0'
                  }`}
                >
                  <div className="px-6 pb-5 pt-2">
                    <p className="text-gray-700 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 text-center">
          <p className="text-gray-600 mb-4">
            Still have questions?
          </p>
          <a
            href="/help"
            className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-pink-600 hover:bg-pink-700 transition-colors shadow-sm"
          >
            Contact Support
          </a>
        </div>
      </div>
    </section>
  )
}