# Canvas Editor Page - Test Documentation

**Page URL:** `/editor`
**Authentication:** Required (protected route)
**Purpose:** Canvas-based design editor for creating Instagram posts

## Feature Overview

The Canvas Editor is a sophisticated Fabric.js 6.0.2-based design tool with:
- **Canvas Performance System** - Tiered optimizations based on object count (<10, 10-19, 20-49, 50-99, 100+)
- **Mobile Touch Support** - Pinch-to-zoom, pan gestures, touch-optimized controls
- **History Management** - 20-step undo/redo with command pattern
- **Auto-Save** - 30-second intervals with optimistic UI
- **AI Integration** - GPT-4 captions, DALL-E 3 image generation
- **Object Management** - Text, images, shapes, filters
- **Export** - PNG/JPEG with Instagram dimensions (1080x1080, 1080x1350)
- **Project/Template Loading** - Via `?project={id}` or `?template={id}` params

---

## URL Parameters

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `project` | string (UUID) | Load existing project | `?project=abc-123` |
| `template` | string (UUID) | Load template | `?template=def-456` |
| `ai` | boolean | Open AI panel on load | `?ai=true` |

---

## Canvas Performance Tiers

### Tier 1: <10 Objects (Full Features)
- Immediate rendering, no throttling
- All features enabled
- Multi-selection supported
- Animations enabled

### Tier 2: 10-19 Objects (Early Optimization)
- Disabled auto-rendering
- Selective rendering enabled (low-end devices)
- Object pooling inactive

### Tier 3: 20-49 Objects (Moderate Optimization)
- Virtualization enabled
- Selective rendering active
- Object pooling enabled
- Hit detection tolerance: 5px

### Tier 4: 50-99 Objects (Aggressive Optimization)
- Multi-selection disabled
- Viewport culling enabled
- Increased hit tolerance: 10px

### Tier 5: 100+ Objects (Maximum Optimization)
- Animations disabled
- Hit tolerance: 15px
- Render throttled to 60fps

---

## Device Profiling

**Automatic Detection:**
```typescript
const deviceProfile = detectDeviceProfile()
// Returns: 'high' | 'medium' | 'low'
// Based on: navigator.deviceMemory, hardwareConcurrency
```

**Profile Thresholds:**
- **High:** ≥8GB RAM, ≥8 cores
- **Medium:** 4-7GB RAM, 4-7 cores
- **Low:** <4GB RAM, <4 cores

---

## Canvas Operations

### Adding Objects

```typescript
const { addObject } = useCanvasStore()

addObject({
  id: `text-${Date.now()}`,
  type: 'text',
  x: 100, y: 100,
  width: 200, height: 50,
  properties: {
    text: 'Hello',
    fontSize: 24,
    fontFamily: 'Arial',
    color: '#000000'
  }
})
```

**Object Types:**
- `text` - Text layers with font controls
- `image` - Uploaded/AI-generated images
- `rect` - Rectangle shapes
- `circle` - Circle shapes
- `path` - Custom SVG paths

---

## History Management

**Undo/Redo Stack:**
- Max 20 steps (`maxHistorySteps`)
- Debounced 500ms to avoid snapshot spam
- Disabled during bulk operations: `set({ isHistoryDisabled: true })`

**Commands:**
```typescript
const { undo, redo, canUndo, canRedo } = useCanvasStore()

undo() // Revert last change
redo() // Reapply reverted change
```

---

## Auto-Save System

**External Auto-Save:**
```typescript
import { startAutoSave, stopAutoSave } from '@/stores/useCanvasStore'

startAutoSave(() => {
  const { canvasState } = useCanvasStore.getState()
  saveToSupabase(canvasState)
}, 30000) // 30 seconds

// Cleanup
stopAutoSave()
```

---

## Mobile Touch Gestures

### Pinch-to-Zoom
```typescript
const { handlePinchZoom } = useCanvasStore()

handlePinchZoom(scale, center)
// scale: 0.5-3.0 (50%-300%)
// center: { x, y } coordinates
```

### Pan Gesture
```typescript
const { handlePanGesture } = useCanvasStore()

handlePanGesture(delta)
// delta: { x, y } movement distance
```

**Touch State Tracking:**
```typescript
interface TouchGesture {
  type: 'pinch' | 'pan'
  startDistance?: number // For pinch
  startCenter?: { x, y } // For pinch
  startPoint?: { x, y } // For pan
}
```

---

## AI Features

### Caption Generation (GPT-4)

**API:** `POST /api/ai/generate-caption`
**Request:**
```json
{
  "prompt": "Fashion boutique summer sale",
  "tone": "casual" | "professional" | "playful",
  "length": "short" | "medium" | "long"
}
```

**Response:**
```json
{
  "caption": "Generated caption text",
  "hashtags": ["#fashion", "#summer"],
  "tokens_used": 150
}
```

### Image Generation (DALL-E 3)

**API:** `POST /api/ai/generate-image`
**Request:**
```json
{
  "prompt": "Fashion boutique storefront",
  "size": "1024x1024",
  "quality": "standard" | "hd"
}
```

**Response:**
```json
{
  "image_url": "https://...",
  "revised_prompt": "...",
  "tokens_used": 1
}
```

---

## Export Specifications

**Supported Formats:**
- PNG (lossless, transparency)
- JPEG (compressed, no transparency)

**Instagram Dimensions:**
- Square: 1080x1080px (1:1)
- Portrait: 1080x1350px (4:5)
- Landscape: 1080x566px (1.91:1)

**Export Quality:**
- PNG: 100% quality
- JPEG: 90% quality (optimize for Instagram)

**File Size Limits:**
- Max 8MB per image (Instagram limit)
- Auto-compress if exceeded

---

## Performance Requirements

| Metric | Target | Measurement |
|--------|--------|-------------|
| Canvas Load Time | <2s (mobile) | Initial render to interactive |
| Touch Response | <100ms | Tap to object selection |
| Render FPS | 60fps | Smooth animations |
| Undo/Redo | <50ms | History navigation |
| Auto-Save | <500ms | Background save operation |
| Export | <5s | 1080x1080 PNG generation |

---

## Responsive Design

### Breakpoints

| Device | Width | Canvas Width | Toolbar Layout |
|--------|-------|--------------|----------------|
| Mobile | 320-639px | 100% | Bottom sheet |
| Tablet | 640-1023px | 70% | Left sidebar |
| Desktop | 1024px+ | 60% | Left sidebar |

### Mobile Optimizations

- Bottom toolbar (thumb-friendly)
- Larger touch targets (44x44px minimum)
- Pinch-to-zoom enabled
- Simplified tool panels
- Reduced object count limits (max 50)

---

## Error Handling

### Canvas Initialization Failure

```typescript
try {
  initialize()
} catch (error) {
  toast.error('Failed to initialize canvas')
  // Fallback: Reload page or redirect to dashboard
}
```

### Project Load Failure

```typescript
try {
  await loadProject(projectId)
} catch (error) {
  toast.error('Failed to load project')
  initialize() // Start with empty canvas
}
```

### Export Failure

```typescript
try {
  const blob = await exportCanvas('png')
} catch (error) {
  toast.error('Failed to export. Try again.')
  // Log error for debugging
}
```

---

## Accessibility (WCAG 2.2 AA)

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Ctrl/Cmd + Z | Undo |
| Ctrl/Cmd + Shift + Z | Redo |
| Ctrl/Cmd + C | Copy |
| Ctrl/Cmd + V | Paste |
| Delete/Backspace | Delete selected |
| Ctrl/Cmd + S | Save |
| Escape | Deselect |
| Arrow Keys | Nudge selected object (1px) |
| Shift + Arrow | Nudge selected object (10px) |

### Screen Reader Support

```html
<canvas role="img" aria-label="Design canvas with {objectCount} objects">

<button aria-label="Undo last action">
<button aria-label="Add text layer">
```

### Focus Management

- Canvas container receives focus on load
- Toolbar buttons keyboard-navigable
- Object properties panel keyboard-accessible
- Modal dialogs trap focus

---

## Security Considerations

### XSS Prevention

- All user text sanitized before rendering
- No `eval()` or `Function()` with user input
- SVG uploads validated and sanitized

### File Upload Security

- Max file size: 10MB
- Allowed types: PNG, JPEG, SVG
- Server-side validation
- Virus scanning (ClamAV integration)

### Data Privacy

- Projects only visible to owner (RLS)
- Auto-save encrypted at rest
- AI prompts not stored long-term

---

## Testing Strategy

### Unit Tests (Jest)
- `useCanvasStore.test.tsx` - State management
- `PerformanceOptimizer.test.ts` - Tier logic
- `TouchGestureHandler.test.ts` - Mobile gestures

### Integration Tests (Playwright)
- Canvas initialization
- Object add/edit/delete
- Undo/redo functionality
- Export functionality
- AI integration

### E2E Tests (Playwright)
- Complete design workflow
- Project save/load
- Template application
- Mobile touch interactions

### Performance Tests
- Canvas load time (<2s)
- Render FPS (60fps)
- Memory usage (<500MB with 100 objects)
- Touch response (<100ms)

---

## Related Documentation

- [Dashboard Test Cases](../dashboard/README.md) - Navigation to editor
- [Projects Test Cases](../projects/README.md) - Project management
- [Templates Test Cases](../templates/README.md) - Template selection

---

## Summary

The Canvas Editor is the core feature of Bloomly, providing:
- ✅ **Fabric.js 6.0.2** - Production-ready canvas library
- ✅ **Tiered Performance** - Optimizations for 100+ objects
- ✅ **Mobile Touch** - Pinch, pan, touch-optimized
- ✅ **History Management** - 20-step undo/redo
- ✅ **AI Integration** - GPT-4 + DALL-E 3
- ✅ **Auto-Save** - 30-second intervals
- ✅ **Instagram Export** - 1080x1080, 1080x1350
- ✅ **WCAG 2.2 AA** - Keyboard shortcuts, screen readers
- ✅ **High Performance** - <2s load, 60fps

**Total Components:** 15+ (EditorLayout, Toolbar, Canvas, Properties, AI Panel, etc.)
**Total Test Categories:** 10 (per README template)
**Critical User Flows:** 8 (Create, Edit, Save, Export, Undo/Redo, AI, Mobile)
