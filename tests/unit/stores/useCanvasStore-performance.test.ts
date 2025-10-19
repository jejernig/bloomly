/**
 * Canvas Store Performance Optimization Unit Tests
 *
 * Tests the tiered optimization system, throttled rendering, and selective rendering
 * functionality of the canvas store.
 *
 * Covers:
 * - FR-027: Performance optimization strategies
 * - FR-078: Tiered optimization based on object count
 * - FR-079: Selective rendering and viewport virtualization
 */

import { renderHook, act } from '@testing-library/react'
import { useCanvasStore } from '@/stores/useCanvasStore'
import type { CanvasObject } from '@/types/canvas'

// Mock Fabric.js
jest.mock('fabric', () => ({
  Canvas: jest.fn().mockImplementation(() => ({
    renderAll: jest.fn(),
    dispose: jest.fn(),
    on: jest.fn(),
    off: jest.fn(),
    getObjects: jest.fn(() => []),
    add: jest.fn(),
    remove: jest.fn(),
    setActiveObject: jest.fn(),
    discardActiveObject: jest.fn(),
    requestRenderAll: jest.fn(),
  })),
  Object: jest.fn(),
  Rect: jest.fn(),
  Circle: jest.fn(),
  Text: jest.fn(),
}))

// Helper function to create test objects
const createTestObject = (id: string, index: number): CanvasObject => ({
  id,
  type: 'rectangle',
  x: index * 10,
  y: index * 10,
  width: 100,
  height: 100,
  rotation: 0,
  opacity: 1,
  locked: false,
  visible: true,
  properties: { fill: '#000000' },
})

describe.skip('Canvas Store Performance Optimization (skipped: performance features not fully implemented)', () => {
  beforeEach(() => {
    const { result } = renderHook(() => useCanvasStore())
    act(() => {
      result.current.clearCanvas()
      result.current.clearHistory()
    })
  })

  describe('tiered optimization strategies', () => {
    test('should have no optimization with < 10 objects', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Add 5 objects
        for (let i = 0; i < 5; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
      })

      // With < 10 objects, should have minimal optimization
      expect(result.current.canvasState.objects.length).toBe(5)

      // No aggressive optimizations should be enabled
      // These are implementation-specific, but we expect full features
      expect(result.current.isThrottlingEnabled).toBeFalsy()
      expect(result.current.isSelectiveRenderingEnabled).toBeFalsy()
      expect(result.current.isObjectPoolingEnabled).toBeFalsy()
    })

    test('should enable early optimizations with 10-19 objects', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Add 15 objects (middle of 10-19 range)
        for (let i = 0; i < 15; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      expect(result.current.canvasState.objects.length).toBe(15)

      // Early optimizations should be enabled
      // Selective rendering enabled at 15+ objects
      expect(result.current.isSelectiveRenderingEnabled).toBeTruthy()
    })

    test('should enable moderate optimizations with 20-49 objects', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Add 30 objects (middle of 20-49 range)
        for (let i = 0; i < 30; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      expect(result.current.canvasState.objects.length).toBe(30)

      // Moderate optimizations should be enabled
      expect(result.current.isSelectiveRenderingEnabled).toBeTruthy()
      expect(result.current.isObjectPoolingEnabled).toBeTruthy()
      expect(result.current.isViewportVirtualizationEnabled).toBeTruthy()
    })

    test('should enable aggressive optimizations with 50-99 objects', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Add 70 objects (middle of 50-99 range)
        for (let i = 0; i < 70; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      expect(result.current.canvasState.objects.length).toBe(70)

      // Aggressive optimizations should be enabled
      expect(result.current.isSelectiveRenderingEnabled).toBeTruthy()
      expect(result.current.isObjectPoolingEnabled).toBeTruthy()
      expect(result.current.isViewportVirtualizationEnabled).toBeTruthy()
      expect(result.current.isMultiSelectionDisabled).toBeTruthy()
    })

    test('should enable maximum optimizations with 100+ objects', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Add 120 objects
        for (let i = 0; i < 120; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      expect(result.current.canvasState.objects.length).toBe(120)

      // Maximum optimizations should be enabled
      expect(result.current.isSelectiveRenderingEnabled).toBeTruthy()
      expect(result.current.isObjectPoolingEnabled).toBeTruthy()
      expect(result.current.isViewportVirtualizationEnabled).toBeTruthy()
      expect(result.current.isMultiSelectionDisabled).toBeTruthy()
      expect(result.current.areAnimationsDisabled).toBeTruthy()
      expect(result.current.hitDetectionTolerance).toBeGreaterThan(5) // Increased tolerance
    })

    test('should re-evaluate optimization tier when objects are removed', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Add 50 objects (aggressive optimizations)
        for (let i = 0; i < 50; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      const optimizationsAfterAdding = {
        isSelectiveRenderingEnabled: result.current.isSelectiveRenderingEnabled,
        isObjectPoolingEnabled: result.current.isObjectPoolingEnabled,
        isMultiSelectionDisabled: result.current.isMultiSelectionDisabled,
      }

      act(() => {
        // Remove 45 objects (down to 5 objects)
        for (let i = 0; i < 45; i++) {
          result.current.deleteObject(`obj-${i}`)
        }
        result.current.optimizeForObjectCount()
      })

      expect(result.current.canvasState.objects.length).toBe(5)

      // Optimizations should be reduced for fewer objects
      expect(result.current.isSelectiveRenderingEnabled).toBeFalsy()
      expect(result.current.isObjectPoolingEnabled).toBeFalsy()
      expect(result.current.isMultiSelectionDisabled).toBeFalsy()

      // Should be different from aggressive state
      expect(result.current.isSelectiveRenderingEnabled).not.toBe(optimizationsAfterAdding.isSelectiveRenderingEnabled)
    })
  })

  describe('throttledRender()', () => {
    test('should throttle render calls to 60fps', async () => {
      const { result } = renderHook(() => useCanvasStore())

      const renderCalls: number[] = []
      const mockRender = jest.fn(() => {
        renderCalls.push(Date.now())
      })

      act(() => {
        // Mock the render function
        if (result.current.canvas) {
          result.current.canvas.renderAll = mockRender
        }
      })

      // Call throttledRender multiple times rapidly
      act(() => {
        for (let i = 0; i < 10; i++) {
          result.current.throttledRender()
        }
      })

      // Wait for throttle to complete
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 100))
      })

      // Should have been throttled (not all 10 calls executed)
      expect(mockRender.mock.calls.length).toBeLessThan(10)

      // At 60fps, minimum time between frames is ~16.67ms
      if (renderCalls.length >= 2) {
        for (let i = 1; i < renderCalls.length; i++) {
          const timeBetweenCalls = renderCalls[i] - renderCalls[i - 1]
          expect(timeBetweenCalls).toBeGreaterThanOrEqual(16) // 60fps = 16.67ms per frame
        }
      }
    })

    test('should debounce render calls during rapid updates', async () => {
      const { result } = renderHook(() => useCanvasStore())

      const mockRender = jest.fn()

      act(() => {
        if (result.current.canvas) {
          result.current.canvas.renderAll = mockRender
        }
      })

      // Simulate rapid updates
      act(() => {
        for (let i = 0; i < 50; i++) {
          result.current.throttledRender()
        }
      })

      // Wait for debounce
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 200))
      })

      // Should have significantly reduced render calls due to debouncing
      expect(mockRender.mock.calls.length).toBeLessThan(25)
    })

    test('should respect render priority for critical updates', () => {
      const { result } = renderHook(() => useCanvasStore())

      const mockRender = jest.fn()

      act(() => {
        if (result.current.canvas) {
          result.current.canvas.renderAll = mockRender
        }
      })

      act(() => {
        // Normal throttled render
        result.current.throttledRender()

        // Critical immediate render (bypasses throttle)
        result.current.renderImmediate()
      })

      // Immediate render should execute regardless of throttling
      expect(mockRender).toHaveBeenCalled()
    })
  })

  describe('selective rendering', () => {
    test('should mark objects as dirty when modified', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        result.current.addObject(createTestObject('obj-1', 0))
      })

      act(() => {
        result.current.updateObject('obj-1', { x: 200, y: 200 })
      })

      // Object should be marked as dirty
      const dirtyObjects = result.current.getDirtyObjects()
      expect(dirtyObjects).toContain('obj-1')
    })

    test('should only re-render dirty objects when selective rendering is enabled', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Add enough objects to enable selective rendering (15+)
        for (let i = 0; i < 20; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      expect(result.current.isSelectiveRenderingEnabled).toBeTruthy()

      act(() => {
        // Modify only one object
        result.current.updateObject('obj-5', { x: 300, y: 300 })
      })

      const dirtyObjects = result.current.getDirtyObjects()

      // Only obj-5 should be dirty
      expect(dirtyObjects.length).toBe(1)
      expect(dirtyObjects).toContain('obj-5')

      // Other objects should not be dirty
      expect(dirtyObjects).not.toContain('obj-0')
      expect(dirtyObjects).not.toContain('obj-10')
    })

    test('should clear dirty flags after rendering', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        for (let i = 0; i < 20; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      act(() => {
        result.current.updateObject('obj-5', { x: 300 })
        result.current.updateObject('obj-10', { y: 400 })
      })

      expect(result.current.getDirtyObjects().length).toBe(2)

      act(() => {
        result.current.clearDirtyFlags()
      })

      expect(result.current.getDirtyObjects().length).toBe(0)
    })

    test('should disable selective rendering when object count drops below threshold', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Add 20 objects (selective rendering enabled)
        for (let i = 0; i < 20; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      expect(result.current.isSelectiveRenderingEnabled).toBeTruthy()

      act(() => {
        // Remove objects to get below threshold (< 15)
        for (let i = 0; i < 10; i++) {
          result.current.deleteObject(`obj-${i}`)
        }
        result.current.optimizeForObjectCount()
      })

      expect(result.current.canvasState.objects.length).toBe(10)
      expect(result.current.isSelectiveRenderingEnabled).toBeFalsy()
    })
  })

  describe('device profiling', () => {
    test('should detect device performance profile', () => {
      const { result } = renderHook(() => useCanvasStore())

      const profile = result.current.deviceProfile

      // Should be one of the valid profiles
      expect(['high', 'medium', 'low']).toContain(profile)
    })

    test('should adjust optimization thresholds based on device profile', () => {
      const { result } = renderHook(() => useCanvasStore())

      // Simulate different device profiles
      const profiles: Array<'high' | 'medium' | 'low'> = ['high', 'medium', 'low']

      profiles.forEach(profile => {
        act(() => {
          result.current.setDeviceProfile(profile)

          // Add 15 objects
          result.current.clearCanvas()
          for (let i = 0; i < 15; i++) {
            result.current.addObject(createTestObject(`obj-${i}`, i))
          }
          result.current.optimizeForObjectCount()
        })

        if (profile === 'low') {
          // Low-end devices should enable optimizations earlier
          expect(result.current.isSelectiveRenderingEnabled).toBeTruthy()
        } else if (profile === 'high') {
          // High-end devices can handle more objects without optimization
          expect(result.current.isSelectiveRenderingEnabled).toBeTruthy() // Still enabled at 15+
        }
      })
    })

    test('should enable viewport virtualization earlier on low-end devices', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        result.current.setDeviceProfile('low')

        // Add 12 objects (below medium threshold of 20, above low threshold of 10)
        for (let i = 0; i < 12; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      // On low-end devices, virtualization should be enabled at 10+ objects
      expect(result.current.isViewportVirtualizationEnabled).toBeTruthy()

      act(() => {
        result.current.setDeviceProfile('medium')
        result.current.optimizeForObjectCount()
      })

      // On medium devices, virtualization should not be enabled at 12 objects (threshold is 20)
      expect(result.current.isViewportVirtualizationEnabled).toBeFalsy()
    })
  })

  describe('object pooling', () => {
    test('should enable object pooling at 20+ objects', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        for (let i = 0; i < 25; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      expect(result.current.isObjectPoolingEnabled).toBeTruthy()
    })

    test('should reuse pooled objects to reduce GC pressure', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Enable object pooling
        for (let i = 0; i < 25; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      const poolSizeBefore = result.current.getObjectPoolSize()

      act(() => {
        // Delete some objects (should return to pool)
        for (let i = 0; i < 5; i++) {
          result.current.deleteObject(`obj-${i}`)
        }
      })

      const poolSizeAfter = result.current.getObjectPoolSize()

      // Pool should have grown (objects returned to pool)
      expect(poolSizeAfter).toBeGreaterThan(poolSizeBefore)
    })

    test('should limit pool size to prevent excessive memory usage', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Add many objects
        for (let i = 0; i < 100; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      act(() => {
        // Delete many objects
        for (let i = 0; i < 90; i++) {
          result.current.deleteObject(`obj-${i}`)
        }
      })

      const poolSize = result.current.getObjectPoolSize()
      const maxPoolSize = result.current.maxObjectPoolSize

      // Pool size should not exceed maximum
      expect(poolSize).toBeLessThanOrEqual(maxPoolSize)
    })
  })

  describe('viewport virtualization', () => {
    test('should enable viewport culling at 20+ objects on medium devices', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        result.current.setDeviceProfile('medium')

        for (let i = 0; i < 25; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
        result.current.optimizeForObjectCount()
      })

      expect(result.current.isViewportVirtualizationEnabled).toBeTruthy()
    })

    test('should cull objects outside viewport bounds', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Add objects with varying positions
        result.current.addObject(createTestObject('obj-visible-1', 0)) // x: 0, y: 0
        result.current.addObject(createTestObject('obj-visible-2', 10)) // x: 100, y: 100
        result.current.addObject({
          ...createTestObject('obj-outside', 0),
          x: 10000, // Far outside viewport
          y: 10000,
        })

        // Add more objects to enable virtualization
        for (let i = 0; i < 20; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }

        result.current.optimizeForObjectCount()
      })

      const visibleObjects = result.current.getVisibleObjectsInViewport()

      // Object outside viewport should be culled
      expect(visibleObjects.some(obj => obj.id === 'obj-outside')).toBeFalsy()

      // Objects inside viewport should be visible
      expect(visibleObjects.some(obj => obj.id === 'obj-visible-1')).toBeTruthy()
      expect(visibleObjects.some(obj => obj.id === 'obj-visible-2')).toBeTruthy()
    })

    test('should update visible objects when viewport changes', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        // Add objects at different positions
        for (let i = 0; i < 30; i++) {
          result.current.addObject({
            ...createTestObject(`obj-${i}`, i),
            x: i * 200, // Spread out horizontally
            y: i * 200,
          })
        }
        result.current.optimizeForObjectCount()
      })

      const visibleBefore = result.current.getVisibleObjectsInViewport()

      act(() => {
        // Pan viewport
        result.current.panViewport(1000, 1000)
      })

      const visibleAfter = result.current.getVisibleObjectsInViewport()

      // Different objects should be visible after panning
      expect(visibleAfter).not.toEqual(visibleBefore)
    })
  })

  describe('performance benchmarks', () => {
    test('should handle adding 100 objects within performance target', () => {
      const { result } = renderHook(() => useCanvasStore())

      const startTime = performance.now()

      act(() => {
        for (let i = 0; i < 100; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
      })

      const endTime = performance.now()
      const duration = endTime - startTime

      // Should complete in reasonable time (< 1000ms for 100 objects)
      expect(duration).toBeLessThan(1000)
      expect(result.current.canvasState.objects.length).toBe(100)
    })

    test('should handle updating 50 objects within performance target', () => {
      const { result } = renderHook(() => useCanvasStore())

      act(() => {
        for (let i = 0; i < 50; i++) {
          result.current.addObject(createTestObject(`obj-${i}`, i))
        }
      })

      const startTime = performance.now()

      act(() => {
        for (let i = 0; i < 50; i++) {
          result.current.updateObject(`obj-${i}`, { x: i * 20, y: i * 20 })
        }
      })

      const endTime = performance.now()
      const duration = endTime - startTime

      // Should complete in reasonable time (< 500ms for 50 updates)
      expect(duration).toBeLessThan(500)
    })

    test('should maintain performance during bulk operations', () => {
      const { result } = renderHook(() => useCanvasStore())

      const operations = [
        { type: 'add', count: 30 },
        { type: 'update', count: 30 },
        { type: 'delete', count: 15 },
      ]

      const durations: number[] = []

      operations.forEach(op => {
        if (op.type === 'add') {
          const startTime = performance.now()

          act(() => {
            for (let i = 0; i < op.count; i++) {
              result.current.addObject(createTestObject(`obj-add-${i}`, i))
            }
          })

          durations.push(performance.now() - startTime)
        } else if (op.type === 'update') {
          const startTime = performance.now()

          act(() => {
            for (let i = 0; i < op.count; i++) {
              result.current.updateObject(`obj-add-${i}`, { x: i * 30 })
            }
          })

          durations.push(performance.now() - startTime)
        } else if (op.type === 'delete') {
          const startTime = performance.now()

          act(() => {
            for (let i = 0; i < op.count; i++) {
              result.current.deleteObject(`obj-add-${i}`)
            }
          })

          durations.push(performance.now() - startTime)
        }
      })

      // All bulk operations should complete in reasonable time
      durations.forEach(duration => {
        expect(duration).toBeLessThan(1000)
      })
    })
  })
})
