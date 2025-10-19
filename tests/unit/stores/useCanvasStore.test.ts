/**
 * @file tests/unit/stores/useCanvasStore.test.ts
 * @description Unit tests for canvas store core operations
 * @covers FR-020, FR-021, FR-022, FR-023, FR-024, FR-025
 */

import { renderHook, act } from '@testing-library/react'
import { useCanvasStore } from '@/stores/useCanvasStore'
import type { CanvasObject, CanvasState } from '@/types/canvas'

// Mock Fabric.js
const createMockFabricObject = (id?: string) => ({
  id,
  left: 0,
  top: 0,
  width: 100,
  height: 100,
  scaleX: 1,
  scaleY: 1,
  angle: 0,
  opacity: 1,
  visible: true,
  selectable: true,
  set: jest.fn(function(this: any, key: any, value?: any) {
    if (typeof key === 'object') {
      Object.assign(this, key)
    } else {
      this[key] = value
    }
    return this
  }),
  getBoundingRect: jest.fn(() => ({
    left: 0,
    top: 0,
    width: 100,
    height: 100,
  })),
})

jest.mock('fabric', () => ({
  Canvas: jest.fn().mockImplementation(() => ({
    add: jest.fn(),
    remove: jest.fn(),
    renderAll: jest.fn(),
    getObjects: jest.fn(() => []),
    dispose: jest.fn(),
    setDimensions: jest.fn(),
    setZoom: jest.fn(),
    setViewportTransform: jest.fn(),
    toJSON: jest.fn(() => ({ objects: [] })),
  })),
  IText: jest.fn().mockImplementation((text: string, options: any) => {
    const obj = createMockFabricObject(options?.id)
    Object.assign(obj, options, { text })
    return obj
  }),
  Rect: jest.fn().mockImplementation((options: any) => {
    const obj = createMockFabricObject(options?.id)
    Object.assign(obj, options)
    return obj
  }),
  Circle: jest.fn().mockImplementation((options: any) => {
    const obj = createMockFabricObject(options?.id)
    Object.assign(obj, options)
    return obj
  }),
  Text: jest.fn().mockImplementation((text: string, options: any) => {
    const obj = createMockFabricObject(options?.id)
    Object.assign(obj, options, { text })
    return obj
  }),
  Image: {
    fromURL: jest.fn().mockImplementation((url: string, options: any) => {
      return Promise.resolve({
        ...createMockFabricObject(),
        src: url,
        ...options,
      })
    }),
  },
  Point: jest.fn().mockImplementation((x: number, y: number) => ({ x, y })),
  ActiveSelection: jest.fn().mockImplementation((objects: any[], options: any) => ({
    ...createMockFabricObject(),
    objects,
    ...options,
  })),
}))

describe('useCanvasStore', () => {
  let mockCanvas: any

  beforeEach(() => {
    // Reset Zustand store to initial state
    useCanvasStore.setState({
      canvas: null,
      canvasState: {
        width: 1080,
        height: 1080,
        backgroundColor: '#ffffff',
        objects: [],
      },
      selectedObjectId: null,
      selectedObjectIds: [],
      history: [],
      historyStep: -1, // -1 means no history (match store default)
      isHistoryDisabled: false,
      dirtyObjects: new Set(),
      optimizationTier: 0,
      deviceProfile: 'high',
    })

    // Create mock canvas with object tracking
    const canvasObjects: any[] = []

    mockCanvas = {
      add: jest.fn((obj: any) => {
        canvasObjects.push(obj)
      }),
      remove: jest.fn((obj: any) => {
        const index = canvasObjects.indexOf(obj)
        if (index > -1) {
          canvasObjects.splice(index, 1)
        }
      }),
      renderAll: jest.fn(),
      getObjects: jest.fn(() => [...canvasObjects]),
      dispose: jest.fn(),
      setDimensions: jest.fn(),
      setZoom: jest.fn(),
      setViewportTransform: jest.fn(),
      toJSON: jest.fn(() => ({ objects: [] })),
      off: jest.fn(),
      on: jest.fn(),
      setActiveObject: jest.fn(),
      discardActiveObject: jest.fn(),
      getContext: jest.fn(() => ({
        save: jest.fn(),
        restore: jest.fn(),
        beginPath: jest.fn(),
        rect: jest.fn(),
        clip: jest.fn(),
      })),
      getWidth: jest.fn(() => 1080),
      getHeight: jest.fn(() => 1080),
      backgroundColor: '#ffffff',
      renderOnAddRemove: true,
      skipTargetFind: false,
      imageSmoothingEnabled: true,
      selection: true,
      allowTouchScrolling: true,
      perPixelTargetFind: false,
      targetFindTolerance: 5,
      viewportTransform: [1, 0, 0, 1, 0, 0],
      clear: jest.fn(() => {
        canvasObjects.length = 0
      }),
      bringObjectForward: jest.fn((obj: any) => {
        const index = canvasObjects.indexOf(obj)
        if (index > -1 && index < canvasObjects.length - 1) {
          canvasObjects.splice(index, 1)
          canvasObjects.splice(index + 1, 0, obj)
        }
      }),
      sendObjectBackwards: jest.fn((obj: any) => {
        const index = canvasObjects.indexOf(obj)
        if (index > 0) {
          canvasObjects.splice(index, 1)
          canvasObjects.splice(index - 1, 0, obj)
        }
      }),
      bringObjectToFront: jest.fn((obj: any) => {
        const index = canvasObjects.indexOf(obj)
        if (index > -1) {
          canvasObjects.splice(index, 1)
          canvasObjects.push(obj)
        }
      }),
      sendObjectToBack: jest.fn((obj: any) => {
        const index = canvasObjects.indexOf(obj)
        if (index > -1) {
          canvasObjects.splice(index, 1)
          canvasObjects.unshift(obj)
        }
      }),
      relativePan: jest.fn(),
      absolutePan: jest.fn(),
      zoomToPoint: jest.fn(),
      centerObject: jest.fn(),
      toDataURL: jest.fn(() => 'data:image/png;base64,mock'),
      toSVG: jest.fn(() => '<svg></svg>'),
    }
  })

  // Helper function to setup canvas for each test
  const setupCanvasTest = () => {
    const { result } = renderHook(() => useCanvasStore())
    act(() => {
      result.current.setCanvas(mockCanvas)
    })
    return { result }
  }

  describe('addObject()', () => {
    test('should add object to canvas state', () => {
      const { result } = setupCanvasTest()

      const newObject: CanvasObject = {
        id: 'text-1',
        type: 'text',
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        properties: {
          text: 'Hello World',
          fontSize: 24,
          fontFamily: 'Arial',
          color: '#000000',
          textAlign: 'left',
        },
      }

      act(() => {
        result.current.addObject(newObject)
      })

      expect(result.current.canvasState.objects).toHaveLength(1)
      expect(result.current.canvasState.objects[0]).toEqual(newObject)
    })

    test('should add multiple objects', () => {
      const { result } = setupCanvasTest()

      const object1: CanvasObject = {
        id: 'text-1',
        type: 'text',
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        properties: {
          text: 'Object 1',
          fontSize: 24,
          fontFamily: 'Arial',
          color: '#000000',
          textAlign: 'left',
        },
      }

      const object2: CanvasObject = {
        id: 'rect-1',
        type: 'shape',
        x: 200,
        y: 200,
        width: 100,
        height: 100,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        properties: {
          shapeType: 'rectangle',
          fill: '#FF0000',
          stroke: '#000000',
          strokeWidth: 2,
        },
      }

      act(() => {
        result.current.addObject(object1)
        result.current.addObject(object2)
      })

      expect(result.current.canvasState.objects).toHaveLength(2)
      expect(result.current.canvasState.objects[0].id).toBe('text-1')
      expect(result.current.canvasState.objects[1].id).toBe('rect-1')
    })

    test('should trigger optimization when adding objects', () => {
      const { result } = setupCanvasTest()
      const optimizeSpy = jest.spyOn(result.current, 'optimizeForObjectCount')

      act(() => {
        for (let i = 0; i < 5; i++) {
          result.current.addObject({
            id: `obj-${i}`,
            type: 'shape',
            x: i * 50,
            y: i * 50,
            width: 100,
            height: 100,
            rotation: 0,
            opacity: 1,
            locked: false,
            visible: true,
            properties: {
              shapeType: 'rectangle',
              fill: '#000000',
              stroke: '#000000',
              strokeWidth: 0,
            },
          })
        }
      })

      expect(result.current.canvasState.objects).toHaveLength(5)
      // optimizeForObjectCount should be called
      expect(optimizeSpy).toHaveBeenCalled()
    })

    test('should not add object with duplicate ID', () => {
      const { result } = setupCanvasTest()

      const object: CanvasObject = {
        id: 'duplicate-id',
        type: 'text',
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        properties: {
          text: 'First',
          fontSize: 24,
          fontFamily: 'Arial',
          color: '#000000',
          textAlign: 'left',
        },
      }

      act(() => {
        result.current.addObject(object)
      })

      expect(result.current.canvasState.objects).toHaveLength(1)

      // Try to add object with same ID
      act(() => {
        result.current.addObject({
          ...object,
          properties: { ...object.properties, text: 'Second' },
        })
      })

      // Should still have only 1 object (duplicate rejected)
      expect(result.current.canvasState.objects).toHaveLength(1)
      expect(result.current.canvasState.objects[0].properties.text).toBe('First')
    })
  })

  describe('updateObject()', () => {
    test('should update existing object properties', () => {
      const { result } = setupCanvasTest()

      const object: CanvasObject = {
        id: 'text-1',
        type: 'text',
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        properties: {
          text: 'Original',
          fontSize: 24,
          fontFamily: 'Arial',
          color: '#000000',
          textAlign: 'left',
        },
      }

      act(() => {
        result.current.addObject(object)
      })

      act(() => {
        result.current.updateObject('text-1', {
          x: 200,
          y: 200,
          properties: {
            ...object.properties,
            text: 'Updated',
            fontSize: 32,
          },
        })
      })

      const updatedObject = result.current.canvasState.objects[0]
      expect(updatedObject.x).toBe(200)
      expect(updatedObject.y).toBe(200)
      expect(updatedObject.properties.text).toBe('Updated')
      expect(updatedObject.properties.fontSize).toBe(32)
    })

    test('should partially update object properties', () => {
      const { result } = setupCanvasTest()

      const object: CanvasObject = {
        id: 'rect-1',
        type: 'shape',
        x: 100,
        y: 100,
        width: 200,
        height: 200,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        properties: {
          shapeType: 'rectangle',
          fill: '#FF0000',
          stroke: '#000000',
          strokeWidth: 2,
        },
      }

      act(() => {
        result.current.addObject(object)
      })

      act(() => {
        result.current.updateObject('rect-1', {
          opacity: 0.5,
        })
      })

      const updatedObject = result.current.canvasState.objects[0]
      expect(updatedObject.opacity).toBe(0.5)
      expect(updatedObject.x).toBe(100) // Unchanged
      expect(updatedObject.y).toBe(100) // Unchanged
    })

    test('should not update non-existent object', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
      })

      const originalLength = result.current.canvasState.objects.length

      act(() => {
        result.current.updateObject('non-existent-id', { x: 200 })
      })

      expect(result.current.canvasState.objects).toHaveLength(originalLength)
      expect(result.current.canvasState.objects[0].x).toBe(100) // Unchanged
    })

    test('should mark object as dirty when updated', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
      })

      act(() => {
        result.current.updateObject('obj-1', { x: 200 })
      })

      expect(result.current.dirtyObjects.has('obj-1')).toBe(true)
    })
  })

  describe('deleteObject()', () => {
    test('should delete object from canvas state', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
      })

      expect(result.current.canvasState.objects).toHaveLength(1)

      act(() => {
        result.current.deleteObject('obj-1')
      })

      expect(result.current.canvasState.objects).toHaveLength(0)
    })

    test('should delete correct object from multiple objects', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.addObject({
          id: 'obj-2',
          type: 'shape',
          x: 200,
          y: 200,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#FF0000',
          },
        })
        result.current.addObject({
          id: 'obj-3',
          type: 'shape',
          x: 300,
          y: 300,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#00FF00',
          },
        })
      })

      expect(result.current.canvasState.objects).toHaveLength(3)

      act(() => {
        result.current.deleteObject('obj-2')
      })

      expect(result.current.canvasState.objects).toHaveLength(2)
      expect(result.current.canvasState.objects.find((obj) => obj.id === 'obj-1')).toBeDefined()
      expect(result.current.canvasState.objects.find((obj) => obj.id === 'obj-2')).toBeUndefined()
      expect(result.current.canvasState.objects.find((obj) => obj.id === 'obj-3')).toBeDefined()
    })

    test('should not error when deleting non-existent object', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
      })

      const originalLength = result.current.canvasState.objects.length

      expect(() => {
        act(() => {
          result.current.deleteObject('non-existent-id')
        })
      }).not.toThrow()

      expect(result.current.canvasState.objects).toHaveLength(originalLength)
    })

    test('should clear selection when deleted object is selected', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
      })

      act(() => {
        result.current.setSelectedObject('obj-1')
      })

      expect(result.current.selectedObjectId).toBe('obj-1')

      act(() => {
        result.current.deleteObject('obj-1')
      })

      expect(result.current.selectedObjectId).toBeNull()
    })
  })

  describe('undo/redo history', () => {
    test('should save state to history after operations', () => {
      const { result } = setupCanvasTest()

      const initialHistoryLength = result.current.history.length

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.saveToHistory()
      })

      expect(result.current.history.length).toBeGreaterThan(initialHistoryLength)
    })

    test('should undo last operation', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.saveToHistory()
      })

      expect(result.current.canvasState.objects).toHaveLength(1)

      act(() => {
        result.current.undo()
      })

      expect(result.current.canvasState.objects).toHaveLength(0)
    })

    test('should redo after undo', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.saveToHistory()
      })

      act(() => {
        result.current.undo()
      })

      expect(result.current.canvasState.objects).toHaveLength(0)

      act(() => {
        result.current.redo()
      })

      expect(result.current.canvasState.objects).toHaveLength(1)
      expect(result.current.canvasState.objects[0].id).toBe('obj-1')
    })

    test('should handle multiple undo operations', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.saveToHistory()

        result.current.addObject({
          id: 'obj-2',
          type: 'shape',
          x: 200,
          y: 200,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#FF0000',
          },
        })
        result.current.saveToHistory()

        result.current.addObject({
          id: 'obj-3',
          type: 'shape',
          x: 300,
          y: 300,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#00FF00',
          },
        })
        result.current.saveToHistory()
      })

      expect(result.current.canvasState.objects).toHaveLength(3)

      act(() => {
        result.current.undo() // Remove obj-3
      })
      expect(result.current.canvasState.objects).toHaveLength(2)

      act(() => {
        result.current.undo() // Remove obj-2
      })
      expect(result.current.canvasState.objects).toHaveLength(1)

      act(() => {
        result.current.undo() // Remove obj-1
      })
      expect(result.current.canvasState.objects).toHaveLength(0)
    })

    test('should handle multiple redo operations', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.saveToHistory()

        result.current.addObject({
          id: 'obj-2',
          type: 'shape',
          x: 200,
          y: 200,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#FF0000',
          },
        })
        result.current.saveToHistory()
      })

      act(() => {
        result.current.undo()
        result.current.undo()
      })

      expect(result.current.canvasState.objects).toHaveLength(0)

      act(() => {
        result.current.redo() // Restore obj-1
      })
      expect(result.current.canvasState.objects).toHaveLength(1)

      act(() => {
        result.current.redo() // Restore obj-2
      })
      expect(result.current.canvasState.objects).toHaveLength(2)
    })

    test('should limit history to maxHistorySteps (20 steps)', () => {
      const { result } = setupCanvasTest()

      expect(result.current.maxHistorySteps).toBe(20)

      // Add 25 operations
      act(() => {
        for (let i = 0; i < 25; i++) {
          result.current.addObject({
            id: `obj-${i}`,
            type: 'shape',
            x: i * 50,
            y: i * 50,
            width: 100,
            height: 100,
            rotation: 0,
            opacity: 1,
            locked: false,
            visible: true,
            properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
          })
          result.current.saveToHistory()
        }
      })

      // History should be capped at 20
      expect(result.current.history.length).toBeLessThanOrEqual(20)
    })

    test('should clear redo history after new operation', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.saveToHistory()

        result.current.addObject({
          id: 'obj-2',
          type: 'shape',
          x: 200,
          y: 200,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#FF0000',
          },
        })
        result.current.saveToHistory()
      })

      act(() => {
        result.current.undo() // Now can redo obj-2
      })

      const historyStepBeforeNewOp = result.current.historyStep

      act(() => {
        result.current.addObject({
          id: 'obj-3',
          type: 'shape',
          x: 300,
          y: 300,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#00FF00',
          },
        })
        result.current.saveToHistory()
      })

      // Cannot redo obj-2 anymore (history was truncated)
      act(() => {
        result.current.redo()
      })

      // Should have obj-1 and obj-3, but not obj-2
      expect(result.current.canvasState.objects).toHaveLength(2)
      expect(result.current.canvasState.objects.find((obj) => obj.id === 'obj-1')).toBeDefined()
      expect(result.current.canvasState.objects.find((obj) => obj.id === 'obj-2')).toBeUndefined()
      expect(result.current.canvasState.objects.find((obj) => obj.id === 'obj-3')).toBeDefined()
    })

    test('should not undo when at beginning of history', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.saveToHistory()
      })

      act(() => {
        result.current.undo()
      })

      const stateAfterFirstUndo = result.current.canvasState.objects.length

      act(() => {
        result.current.undo() // Should not go beyond beginning
      })

      expect(result.current.canvasState.objects).toHaveLength(stateAfterFirstUndo)
    })

    test('should not redo when at end of history', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.saveToHistory()
      })

      const currentState = result.current.canvasState.objects.length

      act(() => {
        result.current.redo() // Should not go beyond end
      })

      expect(result.current.canvasState.objects).toHaveLength(currentState)
    })

    test('should respect isHistoryDisabled flag', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.saveToHistory()
      })

      const historyLengthBefore = result.current.history.length

      // Disable history
      act(() => {
        result.current.isHistoryDisabled = true
        result.current.addObject({
          id: 'obj-2',
          type: 'shape',
          x: 200,
          y: 200,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#FF0000',
          },
        })
        result.current.saveToHistory()
      })

      // History should not have grown
      expect(result.current.history.length).toBe(historyLengthBefore)
    })

    test('should clear history', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.saveToHistory()

        result.current.addObject({
          id: 'obj-2',
          type: 'shape',
          x: 200,
          y: 200,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#FF0000',
          },
        })
        result.current.saveToHistory()
      })

      expect(result.current.history.length).toBeGreaterThan(0)

      act(() => {
        result.current.clearHistory()
      })

      expect(result.current.history.length).toBe(0)
      expect(result.current.historyStep).toBe(-1) // -1 means no history
    })
  })

  describe('duplicateObject()', () => {
    test('should duplicate object with new ID', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#FF0000',
          },
        })
      })

      act(() => {
        result.current.duplicateObject('obj-1')
      })

      expect(result.current.canvasState.objects).toHaveLength(2)
      
      const original = result.current.canvasState.objects[0]
      const duplicate = result.current.canvasState.objects[1]

      expect(duplicate.id).not.toBe(original.id)
      expect(duplicate.type).toBe(original.type)
      expect(duplicate.width).toBe(original.width)
      expect(duplicate.height).toBe(original.height)
      expect(duplicate.properties).toEqual(original.properties)
    })

    test('should offset duplicated object position', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#FF0000',
          },
        })
      })

      act(() => {
        result.current.duplicateObject('obj-1')
      })

      const original = result.current.canvasState.objects[0]
      const duplicate = result.current.canvasState.objects[1]

      // Duplicate should be offset (typically +10, +10 or similar)
      expect(duplicate.x).not.toBe(original.x)
      expect(duplicate.y).not.toBe(original.y)
    })
  })

  describe('moveObject()', () => {
    test('should move object up in layer order', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.addObject({
          id: 'obj-2',
          type: 'shape',
          x: 200,
          y: 200,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#FF0000',
          },
        })
      })

      expect(result.current.canvasState.objects[0].id).toBe('obj-1')
      expect(result.current.canvasState.objects[1].id).toBe('obj-2')

      act(() => {
        result.current.moveObject('obj-1', 'up')
      })

      expect(result.current.canvasState.objects[0].id).toBe('obj-2')
      expect(result.current.canvasState.objects[1].id).toBe('obj-1')
    })

    test('should move object down in layer order', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({
          id: 'obj-1',
          type: 'shape',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#000000',
          },
        })
        result.current.addObject({
          id: 'obj-2',
          type: 'shape',
          x: 200,
          y: 200,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          properties: {
            shapeType: 'rectangle',
            fill: '#FF0000',
          },
        })
      })

      expect(result.current.canvasState.objects[0].id).toBe('obj-1')
      expect(result.current.canvasState.objects[1].id).toBe('obj-2')

      act(() => {
        result.current.moveObject('obj-2', 'down')
      })

      expect(result.current.canvasState.objects[0].id).toBe('obj-2')
      expect(result.current.canvasState.objects[1].id).toBe('obj-1')
    })

    test('should move object to top', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({ id: 'obj-1', type: 'shape', x: 0, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, locked: false, visible: true, properties: { shapeType: 'rectangle', fill: '#000000' } })
        result.current.addObject({ id: 'obj-2', type: 'shape', x: 0, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, locked: false, visible: true, properties: { shapeType: 'rectangle', fill: '#000000' } })
        result.current.addObject({ id: 'obj-3', type: 'shape', x: 0, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, locked: false, visible: true, properties: { shapeType: 'rectangle', fill: '#000000' } })
      })

      act(() => {
        result.current.moveObject('obj-1', 'top')
      })

      expect(result.current.canvasState.objects[2].id).toBe('obj-1')
    })

    test('should move object to bottom', () => {
      const { result } = setupCanvasTest()

      act(() => {
        result.current.addObject({ id: 'obj-1', type: 'shape', x: 0, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, locked: false, visible: true, properties: { shapeType: 'rectangle', fill: '#000000' } })
        result.current.addObject({ id: 'obj-2', type: 'shape', x: 0, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, locked: false, visible: true, properties: { shapeType: 'rectangle', fill: '#000000' } })
        result.current.addObject({ id: 'obj-3', type: 'shape', x: 0, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, locked: false, visible: true, properties: { shapeType: 'rectangle', fill: '#000000' } })
      })

      act(() => {
        result.current.moveObject('obj-3', 'bottom')
      })

      expect(result.current.canvasState.objects[0].id).toBe('obj-3')
    })
  })
})
