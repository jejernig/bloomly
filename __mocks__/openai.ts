/**
 * Manual mock for OpenAI SDK
 *
 * Jest's auto-mocking doesn't work well with ES module default exports,
 * so we provide a manual mock that can be used with mockImplementation.
 */

import { jest } from '@jest/globals'

const OpenAIMock = jest.fn().mockImplementation(() => ({
  chat: {
    completions: {
      create: jest.fn(),
    },
  },
  images: {
    generate: jest.fn(),
  },
}))

export default OpenAIMock
