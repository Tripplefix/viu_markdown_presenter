# VIU Markdown Presenter - Strategic Implementation Plan

**Date:** November 7, 2025  
**Project:** VIU Markdown Presenter Enhancement  
**Current Stack:** Next.js 14, React 18, Marp, TypeScript, Netlify Functions

---

## Executive Summary

This document outlines a comprehensive, phased approach to enhance the VIU Markdown Presenter with enterprise-grade features including exports, SharePoint integration, real-time collaboration, and AI-powered presentation generation.

**Estimated Timeline:** 8-12 weeks (depending on team size)  
**Risk Level:** Medium (requires Azure/M365 tenant configuration)  
**Dependencies:** Microsoft 365 tenant, Azure AD app registration, SharePoint Embedded setup

---

## Phase 1: Code Review & Foundation Improvements (Week 1-2)

### 1.1 Current Code Analysis

#### Strengths
- ✅ Clean React component architecture
- ✅ Good separation of concerns (editor, preview, image browser)
- ✅ Marp integration working well
- ✅ Custom VIU theme properly implemented
- ✅ TypeScript for type safety
- ✅ Netlify deployment ready

#### Issues & Improvements Needed

##### **Critical Issues**
1. **Missing Error Boundaries**
   - Components can crash the entire app
   - No graceful error handling in async operations
   - **Fix:** Add React Error Boundaries around main components

2. **Memory Leaks Risk**
   - SlidePreview creates new Marp instances on every markdown change
   - No cleanup in useEffect hooks
   - **Fix:** Memoize Marp instance, add proper cleanup

3. **Performance Issues**
   - Marp re-renders on every keystroke
   - No debouncing on markdown updates
   - Fetch theme on every render
   - **Fix:** Debounce markdown changes (300ms), cache theme

4. **Export Function Not Implemented**
   - PDF export button has empty onClick handler
   - HTML export marked as "coming soon"
   - Backend function returns 501
   - **Fix:** Implement full export pipeline (Priority 2)

##### **Security Concerns**
1. **XSS Vulnerability**
   - `previewRef.current.innerHTML = finalHtml` is dangerous
   - Marp HTML rendering allows arbitrary HTML
   - **Fix:** Use DOMPurify to sanitize, or use dangerouslySetInnerHTML with caution

2. **No Input Validation**
   - Markdown content not validated before processing
   - **Fix:** Add content size limits, validate markdown structure

3. **CORS Not Configured**
   - May cause issues with SharePoint integration
   - **Fix:** Configure CORS in next.config.js

##### **Code Quality Issues**
1. **Inconsistent State Management**
   - Single state in page.tsx (good for now)
   - Will need proper state management with more features
   - **Recommendation:** Consider Zustand or Context API for Phase 3+

2. **No Loading States**
   - No feedback during Marp rendering
   - No error messages shown to user
   - **Fix:** Add loading spinners and error toast notifications

3. **Accessibility Issues**
   - Buttons lack aria-labels
   - No keyboard shortcuts
   - Preview area not accessible
   - **Fix:** Add ARIA attributes, keyboard navigation

4. **Missing Tests**
   - No unit tests or E2E tests
   - **Recommendation:** Add Vitest + React Testing Library

##### **Technical Debt**
1. **Hardcoded Configuration**
   - Theme paths hardcoded
   - No environment-based config
   - **Fix:** Move to environment variables

2. **Node Version Mismatch**
   - `netlify.toml` specifies Node 18
   - `package.json` @types/node is "^20"
   - **Fix:** Align to Node 20 (update netlify.toml)

3. **Outdated Dependencies**
   - Next.js 14.0.4 (latest is 14.2.x/15.x)
   - Should audit for security vulnerabilities
   - **Fix:** Update dependencies carefully

### 1.2 Immediate Fixes Required

```typescript
// Priority Fixes (Do These First)

1. Update netlify.toml NODE_VERSION to 20
2. Add debouncing to markdown editor (lodash.debounce or custom hook)
3. Memoize Marp instance in SlidePreview
4. Add Error Boundary wrapper in layout.tsx
5. Implement loading states in SlidePreview
6. Add DOMPurify for HTML sanitization
7. Update dependencies (Next.js, security patches)
8. Add proper TypeScript strict mode
9. Implement proper error logging (consider Sentry)
10. Add content size limits (max 1MB markdown)
```

### 1.3 File Structure Improvements

**Recommended Structure:**
```
src/
  app/
  components/
    ui/              # Shared UI components (Button, Toast, Modal)
    editor/          # Editor-specific components
    preview/         # Preview-specific components
  lib/               # Utility functions
    marp.ts          # Marp singleton instance
    debounce.ts      # Custom hooks
    sanitize.ts      # HTML sanitization
  hooks/             # Custom React hooks
    useDebounce.ts
    useMarp.ts
  types/             # TypeScript types
    markdown.ts
    presentation.ts
  config/            # Configuration
    marp.config.ts
    app.config.ts
  services/          # External service integrations
    sharepoint.ts    # SharePoint API
    export.ts        # Export service
    fluid.ts         # Fluid Framework
```

---

## Phase 2: PDF & HTML Export (Week 2-3)

### 2.1 Architecture Overview

**Export Flow:**
```
Frontend → API Route → Netlify Function → Puppeteer → PDF/HTML → Response
```

### 2.2 Implementation Steps

#### Step 2.2.1: Create Export Service (Frontend)
**File:** `src/services/export.ts`

```typescript
export interface ExportOptions {
  format: 'pdf' | 'html'
  markdown: string
  theme?: string
  filename?: string
}

export async function exportPresentation(options: ExportOptions) {
  // POST to /api/export
  // Handle loading states
  // Download file
  // Error handling
}
```

#### Step 2.2.2: Create API Route
**File:** `src/app/api/export/route.ts`

```typescript
export async function POST(request: Request) {
  // Parse request body
  // Call Netlify function
  // Return file or error
}
```

#### Step 2.2.3: Implement Netlify Function
**File:** `netlify/functions/export-pdf.ts`

**Technology Stack:**
- `@marp-team/marp-core` for rendering
- `puppeteer-core` + `@sparticuz/chromium` for PDF
- Already configured in netlify.toml ✅

**Implementation Details:**
```typescript
// 1. Receive markdown + theme
// 2. Initialize Marp with custom theme
// 3. Render to HTML
// 4. For PDF: Use Puppeteer to convert HTML → PDF
// 5. For HTML: Bundle CSS + HTML with inline styles
// 6. Return as base64 or stream
// 7. Add proper error handling and timeouts
```

**Key Considerations:**
- Memory limits: 3008MB configured ✅
- Timeout: 26s configured ✅
- Cold start: ~2-3s for Chromium
- Font loading: Include VIU fonts in bundle
- CSS: Must inline all styles for standalone files

#### Step 2.2.4: HTML Export Specifics
**Features:**
- Self-contained single HTML file
- Embedded CSS and fonts (base64)
- Embedded images (base64 if small, or references)
- Interactive navigation (optional)
- Print CSS for PDF printing

#### Step 2.2.5: Update UI
**File:** `src/app/page.tsx`

```typescript
// Add loading states
// Add success/error toasts
// Add filename input modal
// Add progress indicators
// Disable buttons during export
```

### 2.3 Testing Requirements

- [ ] Test with default markdown
- [ ] Test with large presentations (20+ slides)
- [ ] Test with custom fonts
- [ ] Test with images
- [ ] Test error scenarios (timeout, OOM)
- [ ] Test PDF quality at different DPI
- [ ] Test HTML rendering across browsers
- [ ] Test download on different devices/OS

### 2.4 Estimated Time
- Frontend service: 4 hours
- API route: 2 hours
- Netlify function implementation: 12 hours
- UI updates: 4 hours
- Testing & debugging: 8 hours
- **Total: ~30 hours (4-5 days)**

---

## Phase 3: SharePoint Integration for Assets (Week 4-5)

### 3.1 Technology Decision: SharePoint Embedded

**Why SharePoint Embedded:**
- Native M365 integration
- Modern file storage API
- Better for app-specific storage
- Isolated containers per application
- No need for full SharePoint site structure

**Alternative Considered:** Regular SharePoint Document Library
- Pros: Easier setup, existing infrastructure
- Cons: Requires site collection, more complex permissions
- **Verdict:** Use SharePoint Embedded for dedicated app storage

### 3.2 Prerequisites

1. **Azure AD App Registration**
   ```
   Required Permissions:
   - Files.ReadWrite.All (for SharePoint Embedded)
   - User.Read (for user info)
   - Containers.ReadWrite.All
   ```

2. **SharePoint Embedded Setup**
   ```
   - Create Container Type
   - Configure storage quota
   - Set up billing container
   ```

3. **Authentication Setup**
   ```
   - Implement MSAL (Microsoft Authentication Library)
   - Or use next-auth with Azure AD provider
   ```

### 3.3 Implementation Steps

#### Step 3.3.1: Authentication Layer
**Install Dependencies:**
```bash
npm install @azure/msal-browser @azure/msal-react
npm install @microsoft/microsoft-graph-client
npm install @microsoft/microsoft-graph-types
```

**Files to Create:**
- `src/lib/auth/msalConfig.ts` - MSAL configuration
- `src/lib/auth/authProvider.tsx` - Auth context provider
- `src/hooks/useAuth.ts` - Auth hook

#### Step 3.3.2: SharePoint Embedded Service
**File:** `src/services/sharepoint-embedded.ts`

```typescript
// Features:
// - Initialize container
// - Upload image
// - List images
// - Delete image
// - Generate SAS URLs for images
// - Handle permissions
```

#### Step 3.3.3: Image Browser Component Redesign
**File:** `src/components/ImageBrowser.tsx`

**Features:**
- File upload (drag & drop)
- Image grid view
- Search/filter
- Copy markdown syntax
- Delete images
- Upload progress
- Image preview
- Bulk operations

**UI Components Needed:**
- Upload dropzone
- Image grid with thumbnails
- Context menu for actions
- Search bar
- Loading states

#### Step 3.3.4: Image Insertion Flow
```
1. User uploads image → SharePoint Embedded container
2. Image gets unique URL (with SAS token)
3. User clicks "Insert" → Copies markdown: ![alt](url)
4. Paste into editor
5. Marp renders image in preview
```

### 3.4 Security Considerations

- **SAS Token Management:** Short-lived tokens (1-2 hours)
- **Image Validation:** Check file types, size limits
- **Virus Scanning:** Consider Microsoft Defender for Cloud
- **Access Control:** User-based container access
- **CORS:** Configure for SharePoint domains

### 3.5 Performance Optimizations

- Lazy load thumbnails
- Virtual scrolling for large image libraries
- Image CDN caching
- Compress uploads (client-side)
- Pagination for image list

### 3.6 Estimated Time
- Auth setup: 8 hours
- SharePoint Embedded integration: 16 hours
- Image browser UI: 12 hours
- Upload/download logic: 8 hours
- Testing & debugging: 12 hours
- **Total: ~56 hours (7-8 days)**

---

## Phase 4: Presentation Load/Save to SharePoint (Week 5-6)

### 4.1 Storage Strategy

**Option A: SharePoint Embedded (Recommended)**
- Store presentations in same container as images
- File structure: `/presentations/*.md`
- Metadata: title, author, created, modified

**Option B: SharePoint Document Library**
- Store in company-wide library
- Better for enterprise-wide access
- Easier discoverability

**Recommendation:** Use SharePoint Embedded for consistency

### 4.2 Implementation Steps

#### Step 4.2.1: Presentation Service
**File:** `src/services/presentations.ts`

```typescript
interface Presentation {
  id: string
  name: string
  markdown: string
  theme: string
  createdAt: Date
  modifiedAt: Date
  author: string
  thumbnail?: string
}

// Methods:
// - listPresentations()
// - getPresentation(id)
// - savePresentation(data)
// - deletePresentation(id)
// - duplicatePresentation(id)
// - exportMetadata()
```

#### Step 4.2.2: UI Components

**A. Presentation Manager Modal**
- List view of all presentations
- Search/filter
- Sort by date/name
- Open/Delete/Duplicate actions
- New presentation button

**B. Auto-save Functionality**
- Debounced auto-save (5 seconds after last edit)
- Save indicator in header
- Conflict detection
- Version history (optional)

**C. Header/Toolbar**
```
[VIU Logo] | [Presentation Name] | [Last Saved: 2m ago] | [User Avatar ▼]
```

#### Step 4.2.3: State Management Updates

Need centralized state for:
- Current presentation metadata
- Save status
- Dirty flag (unsaved changes)

**Recommendation:** Introduce Zustand store

**File:** `src/store/presentationStore.ts`

### 4.3 User Flows

#### Flow 1: Create New Presentation
```
1. Click "New" button
2. Enter presentation name
3. Choose template (optional)
4. Creates new file in SharePoint
5. Redirects to editor
```

#### Flow 2: Open Existing Presentation
```
1. Click "Open" button
2. Shows list of presentations
3. Click to open
4. Loads markdown into editor
5. Shows presentation name in header
```

#### Flow 3: Auto-save
```
1. User types in editor
2. After 5s of no typing → Auto-save triggers
3. Updates SharePoint file
4. Shows "Saved" indicator
5. Updates modified timestamp
```

### 4.4 Error Handling

- Network errors: Queue saves, retry
- Conflict detection: Show merge UI
- Permission errors: Clear error messages
- Offline mode: Save to localStorage, sync later

### 4.5 Estimated Time
- Presentation service: 12 hours
- UI components: 16 hours
- Auto-save logic: 8 hours
- State management: 6 hours
- Testing & debugging: 10 hours
- **Total: ~52 hours (6-7 days)**

---

## Phase 5: Real-Time Collaboration (Week 7-9)

### 5.1 Technology Evaluation

#### Option A: Microsoft Fluid Framework (Recommended)

**Pros:**
- Native Microsoft ecosystem
- Excellent TypeScript support
- Built for Office-style collaboration
- Rich CRDT data structures
- Azure Fluid Relay service
- Best for M365 integrated apps

**Cons:**
- Steeper learning curve
- Requires Azure Fluid Relay setup
- More complex than alternatives

**Cost:** Azure Fluid Relay (~$1-5/month for small teams)

#### Option B: Yjs + WebRTC/WebSocket

**Pros:**
- Popular open-source solution
- Great for text collaboration
- Provider flexibility (WebRTC, WebSocket, etc.)
- CodeMirror integration available
- Free to self-host

**Cons:**
- Need to host WebSocket server
- More manual setup
- Less integrated with M365

#### Option C: Liveblocks

**Pros:**
- Easiest to implement
- Beautiful presence UI
- Great DX
- Hosted service

**Cons:**
- Paid service ($0-99/month)
- Vendor lock-in
- Not M365 integrated

**Cons:**
- Third-party dependency
- Cost scales with users

#### **Recommendation: Microsoft Fluid Framework**
- Best alignment with M365 ecosystem
- Future-proof for enterprise features
- Professional collaboration features
- Native TypeScript support

### 5.2 Fluid Framework Implementation

#### Step 5.2.1: Setup Azure Fluid Relay
```
1. Create Azure Fluid Relay resource
2. Get tenant ID and key
3. Configure in environment variables
4. Set up token provider
```

#### Step 5.2.2: Install Dependencies
```bash
npm install @fluidframework/azure-client
npm install @fluidframework/map
npm install @fluidframework/sequence
npm install fluid-framework
```

#### Step 5.2.3: Create Fluid Container Schema
**File:** `src/services/fluid/schema.ts`

```typescript
// Define shared data structures:
// - SharedString for markdown content
// - SharedMap for presentation metadata
// - SharedMap for user presence
// - SharedMap for cursor positions
```

#### Step 5.2.4: Fluid Service
**File:** `src/services/fluid/fluidService.ts`

```typescript
// Methods:
// - initializeFluid()
// - createSession(presentationId)
// - joinSession(sessionId)
// - syncMarkdown()
// - updatePresence()
// - handleConflicts()
```

#### Step 5.2.5: Integrate with Editor

**Replace CodeMirror State Management:**
- Use Fluid SharedString instead of local state
- Implement Fluid → CodeMirror sync
- Implement CodeMirror → Fluid sync
- Handle operational transforms

**File:** `src/components/MarkdownEditor.tsx` (updated)

#### Step 5.2.6: Presence & Awareness Features

**A. User Avatars**
- Show who's editing in real-time
- Display in header/toolbar
- Colored indicators

**B. Cursor Positions**
- Show where other users are typing
- Colored cursor labels
- Selection highlights

**C. Edit Indicators**
- Show which slides others are viewing
- Highlight active sections

**D. Activity Feed** (Optional)
- Recent changes log
- Who changed what
- Undo/redo coordination

### 5.3 UI/UX Considerations

**Collaboration Header:**
```
[Presentation Name] | 👤 Alice, 👤 Bob, 👤 Charlie (+2) | [Share Button]
```

**Share Modal:**
- Copy session link
- Invite by email (M365 users)
- Set permissions (view/edit)
- Expiration settings

**Conflict Resolution:**
- Automatic CRDT-based merging
- No manual conflict resolution needed (Fluid handles this)
- Show notification if connection lost

### 5.4 Performance & Scalability

**Optimization Strategies:**
- Throttle presence updates (200ms)
- Batch operations
- Lazy load historical versions
- Connection state management
- Reconnection logic

**Limits:**
- Fluid handles 100s of concurrent users
- For this use case: 5-10 concurrent editors typical
- Larger presentations: Consider chunking by slides

### 5.5 Testing Strategy

- Test with multiple browser windows
- Test network interruptions
- Test with large documents
- Test concurrent edits to same section
- Test presence updates
- Load testing with 10+ users

### 5.6 Estimated Time
- Azure Fluid Relay setup: 4 hours
- Fluid integration: 20 hours
- Editor synchronization: 16 hours
- Presence UI: 12 hours
- Testing & debugging: 16 hours
- **Total: ~68 hours (8-9 days)**

---

## Phase 6: PowerPoint to Markdown Conversion (Week 9-10)

### 6.1 Technical Approach

**Challenge:** PPTX is complex (XML, embedded media, animations, styles)

**Strategy:** Use hybrid approach
1. Extract text structure (python-pptx or officegen)
2. Extract images and save to SharePoint
3. Map PowerPoint styles → Marp markdown
4. Use AI to improve conversion quality

### 6.2 Implementation Architecture

**Backend Function Required** (Node.js limitations with PPTX)

#### Option A: Python-based (Recommended)
**Technology:** Python + python-pptx + Azure Function

**Pros:**
- python-pptx is mature and well-documented
- Better PPTX parsing
- Can run as Azure Function

**Cons:**
- Separate runtime from Next.js
- Need Python environment

#### Option B: Node.js-based
**Technology:** Node.js + officegen/pptxgenjs

**Pros:**
- Same runtime as application
- Easier deployment

**Cons:**
- Less mature libraries
- Limited parsing capabilities

**Recommendation:** Python Azure Function for quality

### 6.3 Implementation Steps

#### Step 6.3.1: Create Python Azure Function
**File:** `azure-functions/pptx-converter/function_app.py`

```python
# Features:
# - Accept PPTX file upload
# - Parse slides using python-pptx
# - Extract text hierarchy
# - Extract images
# - Map styles to Marp classes
# - Return markdown + images array
```

#### Step 6.3.2: Conversion Logic

**Mapping Rules:**
```
PowerPoint → Marp Markdown

Title Slide → # Headline
Section Header → ## Section
Content Slide Title → ### Headline
Subtitle → #### Subheadline
Bullet Lists → > - List items (if 2-column)
Images → Upload to SharePoint, insert ![](url)
Tables → Markdown tables
Charts → [Convert to image]
SmartArt → [Convert to bullets]
Animations → [Ignore]
Speaker Notes → <!-- Comments -->
```

#### Step 6.3.3: Frontend Integration
**File:** `src/components/ImportModal.tsx`

**UI Flow:**
```
1. "Import PowerPoint" button
2. File upload dialog
3. Upload PPTX to conversion API
4. Show progress indicator
5. Preview conversion result
6. Allow manual adjustments
7. "Accept" → Load into editor
```

#### Step 6.3.4: Quality Improvements with AI

**Use Azure OpenAI to enhance conversion:**
```
Prompt:
"Convert this PowerPoint slide text to Marp markdown following VIU theme guidelines:
- Title: [extracted title]
- Content: [extracted text]
- Layout: [detected layout]

Apply these rules:
[Include ai-instructions.ts rules]

Output: Clean Marp markdown"
```

**Benefits:**
- Better structure recognition
- Improved formatting
- Smart content classification
- Style consistency

### 6.4 Edge Cases & Limitations

**What converts well:**
- Text content ✅
- Images ✅
- Basic layouts ✅
- Bullet lists ✅
- Tables ✅

**What converts poorly:**
- Custom animations ❌
- Embedded videos ⚠️ (need manual handling)
- Complex SmartArt ⚠️
- Custom fonts ⚠️
- Transitions ❌

**Strategy:** Show preview, allow manual fixes

### 6.5 Estimated Time
- Python function development: 20 hours
- Conversion logic: 16 hours
- Frontend UI: 8 hours
- AI enhancement: 8 hours
- Testing various PPTX formats: 12 hours
- **Total: ~64 hours (8 days)**

---

## Phase 7: AI-Powered Presentation Generation (Week 11-12)

### 7.1 Feature Overview

**Goal:** Generate presentations from SharePoint data + user prompt

**Example Use Case:**
```
Prompt: "Create a sales presentation for customer 'Acme Corp' 
using data from our SharePoint customer library"

Output: Complete markdown presentation with:
- Customer overview
- Sales history charts
- Product recommendations
- Contact information
```

### 7.2 Technical Architecture

**Components:**
1. **SharePoint Data Connector** - Fetch customer data
2. **Azure OpenAI** - Generate presentation content
3. **RAG (Retrieval Augmented Generation)** - Ground in SharePoint data
4. **Presentation Builder** - Structure markdown
5. **Template System** - Predefined presentation structures

### 7.3 Implementation Steps

#### Step 7.3.1: SharePoint Data Connector
**File:** `src/services/ai/dataConnector.ts`

```typescript
// Methods:
// - searchSharePoint(query) - Use Microsoft Graph search API
// - getListItems(libraryUrl, filter) - Get structured data
// - analyzeDataStructure() - Understand columns/schema
// - formatForAI() - Convert to AI-friendly format
```

#### Step 7.3.2: Azure OpenAI Integration
**Install Dependencies:**
```bash
npm install @azure/openai
```

**File:** `src/services/ai/openaiService.ts`

```typescript
// Methods:
// - generatePresentation(prompt, context)
// - analyzeData(sharepointData)
// - structureContent(rawContent)
// - applyThemeRules(markdown)
```

#### Step 7.3.3: RAG Implementation

**Strategy:**
1. User provides prompt + SharePoint library URL
2. Fetch relevant documents/data from SharePoint
3. Embed documents using Azure OpenAI embeddings
4. Store in vector database (Azure AI Search or in-memory)
5. Retrieve relevant chunks based on prompt
6. Feed to GPT-4 with system prompt
7. Generate markdown following VIU theme rules

**File:** `src/services/ai/ragService.ts`

#### Step 7.3.4: System Prompt Engineering

**File:** `src/services/ai/prompts.ts`

```typescript
const PRESENTATION_GENERATOR_PROMPT = `
You are an expert presentation designer for VIU design agency.
Generate Marp markdown presentations following these exact rules:

${aiInstructions} // Include existing ai-instructions.ts

Additional rules:
- Use data from provided context
- Create 5-10 slides maximum
- Include relevant statistics
- Use professional tone
- Apply VIU brand guidelines
- Structure: Title → Overview → Key Points → Conclusion

Data Context:
{context}

User Request:
{prompt}

Output valid Marp markdown only.
`
```

#### Step 7.3.5: Frontend UI
**File:** `src/components/AIGeneratorModal.tsx`

**UI Flow:**
```
1. "Generate with AI" button
2. Modal opens with form:
   - Prompt textarea
   - SharePoint library selector
   - Template dropdown (Sales, Marketing, Report, etc.)
   - Data filters (date range, categories)
3. "Generate" button
4. Loading state (shows steps: Fetching data → Analyzing → Generating)
5. Preview generated presentation
6. Options: Regenerate / Edit / Accept
7. Accept → Loads into editor
```

#### Step 7.3.6: Presentation Templates

**File:** `src/data/presentationTemplates.ts`

```typescript
export const templates = {
  sales: {
    name: "Sales Presentation",
    structure: ["title", "customer-overview", "products", "pricing", "next-steps"],
    dataRequirements: ["customer-info", "sales-history", "products"]
  },
  report: {
    name: "Monthly Report",
    structure: ["title", "summary", "metrics", "highlights", "action-items"],
    dataRequirements: ["metrics", "activities"]
  },
  // ... more templates
}
```

### 7.4 Advanced Features

#### A. Data Visualization
- Detect numerical data
- Generate markdown tables
- Suggest chart types
- Create ASCII art charts (simple)
- Or link to generated chart images

#### B. Smart Content Selection
- Prioritize recent data
- Highlight important metrics
- Summarize long documents
- Extract key insights

#### C. Iterative Refinement
- User can ask to regenerate specific slides
- Chat interface for adjustments
- "Make it shorter" / "Add more details"

#### D. Multi-Library Support
- Combine data from multiple SharePoint libraries
- Customer data + Product catalog + Financial reports
- Automatic relationship detection

### 7.5 Security & Compliance

**Data Handling:**
- Never store customer data permanently
- Use data only for generation session
- Clear context after generation
- Respect SharePoint permissions
- Audit log for generated presentations

**Azure OpenAI Configuration:**
- Use data processing in EU (if required)
- Enable content filtering
- Set token limits
- Implement rate limiting
- Monitor costs

### 7.6 Cost Management

**Azure OpenAI Pricing (approximate):**
- GPT-4: $0.03/1K input tokens, $0.06/1K output tokens
- Embeddings: $0.0001/1K tokens
- Typical presentation: ~3,000-5,000 tokens
- **Cost per generation: ~$0.20-0.50**

**Optimization:**
- Cache common queries
- Limit context size
- Use GPT-3.5 for simple tasks
- Implement usage quotas per user

### 7.7 Testing Strategy

- Test with various SharePoint structures
- Test with different data volumes
- Test prompt variations
- Test error scenarios (no data found)
- Test generated markdown validity
- User acceptance testing
- A/B test different prompts

### 7.8 Estimated Time
- SharePoint data connector: 12 hours
- Azure OpenAI integration: 16 hours
- RAG implementation: 20 hours
- Frontend UI: 16 hours
- Templates system: 8 hours
- Testing & refinement: 16 hours
- **Total: ~88 hours (11-12 days)**

---

## Phase 8: Polish & Production Readiness (Week 12)

### 8.1 Final Improvements

#### A. Error Handling & Logging
- Implement global error boundary
- Add Sentry or Application Insights
- Structured logging
- User-friendly error messages

#### B. Performance Optimization
- Code splitting
- Lazy loading components
- Image optimization
- Bundle size reduction
- Service worker for offline (optional)

#### C. Accessibility
- WCAG 2.1 AA compliance
- Keyboard navigation
- Screen reader support
- Color contrast checks
- Focus management

#### D. Testing
- Unit tests (Vitest)
- Integration tests
- E2E tests (Playwright)
- Load testing
- Security testing (OWASP)

#### E. Documentation
- User guide
- Developer documentation
- API documentation
- Deployment guide
- Troubleshooting guide

#### F. DevOps
- CI/CD pipeline
- Automated testing
- Staging environment
- Monitoring & alerts
- Backup strategy

### 8.2 Estimated Time
- Error handling: 8 hours
- Performance: 8 hours
- Accessibility: 8 hours
- Testing: 16 hours
- Documentation: 12 hours
- DevOps: 12 hours
- **Total: ~64 hours (8 days)**

---

## Dependencies & Prerequisites Checklist

### Microsoft 365 / Azure Setup
- [ ] Microsoft 365 tenant (E3/E5 or Business Premium)
- [ ] Azure subscription
- [ ] Azure AD app registration
  - [ ] Configure API permissions
  - [ ] Add redirect URIs
  - [ ] Generate client secret
- [ ] SharePoint Embedded setup
  - [ ] Create container type
  - [ ] Configure permissions
- [ ] Azure Fluid Relay resource
  - [ ] Get tenant ID and key
- [ ] Azure OpenAI service
  - [ ] Deploy GPT-4 model
  - [ ] Deploy embeddings model
- [ ] Azure Functions (for PPTX conversion)

### Development Environment
- [ ] Node.js 20 LTS
- [ ] Git repository access
- [ ] Netlify account (or alternative hosting)
- [ ] Environment variables configured
- [ ] Development SharePoint tenant

### Security & Compliance
- [ ] Data privacy assessment
- [ ] GDPR compliance check
- [ ] Security review
- [ ] Penetration testing
- [ ] Legal approval for AI usage

---

## Risk Assessment & Mitigation

### High Risk Items

**1. SharePoint Embedded Availability**
- **Risk:** Service limitations or regional availability
- **Mitigation:** Have fallback to regular SharePoint Document Library

**2. Azure OpenAI Rate Limits**
- **Risk:** Token limits, throttling, costs
- **Mitigation:** Implement caching, rate limiting, usage monitoring

**3. Real-time Collaboration Complexity**
- **Risk:** Fluid Framework learning curve, edge cases
- **Mitigation:** Start with basic features, iterate, extensive testing

**4. PowerPoint Conversion Quality**
- **Risk:** Poor conversion results, user dissatisfaction
- **Mitigation:** Set clear expectations, allow manual editing, iterative improvements

### Medium Risk Items

**5. Authentication Issues**
- **Risk:** MSAL complexity, permission errors
- **Mitigation:** Follow Microsoft docs, test extensively

**6. Export Function Performance**
- **Risk:** Timeouts, memory issues with large presentations
- **Mitigation:** Optimize Puppeteer, add progress indicators, test limits

**7. Browser Compatibility**
- **Risk:** Editor/preview issues in different browsers
- **Mitigation:** Test on Chrome, Firefox, Safari, Edge

---

## Success Metrics

### Phase 2 (Export)
- [ ] PDF export works for 20+ slide presentations
- [ ] Export completes in <30 seconds
- [ ] HTML export is self-contained and works offline

### Phase 3 (Assets)
- [ ] Users can upload images <10MB
- [ ] Images load in preview within 2 seconds
- [ ] 100+ images browsable without performance issues

### Phase 4 (Load/Save)
- [ ] Auto-save triggers within 5 seconds
- [ ] Load presentation in <3 seconds
- [ ] No data loss in network interruptions

### Phase 5 (Collaboration)
- [ ] 5+ concurrent users can edit
- [ ] Latency <500ms for cursor updates
- [ ] Zero conflicts in normal usage
- [ ] Presence updates in real-time

### Phase 6 (PPTX Import)
- [ ] 80%+ conversion accuracy for text
- [ ] All images extracted
- [ ] Basic layouts preserved

### Phase 7 (AI Generation)
- [ ] Generates valid Marp markdown 95%+ of time
- [ ] Generation completes in <60 seconds
- [ ] Users accept 70%+ of generations without major edits

---

## Technology Stack Summary

### Core Application
- **Framework:** Next.js 14 → 15 (upgrade recommended)
- **Language:** TypeScript (strict mode)
- **UI:** React 18, Tailwind CSS
- **Editor:** CodeMirror 6
- **Renderer:** @marp-team/marp-core

### Microsoft Integration
- **Auth:** MSAL (Microsoft Authentication Library)
- **Storage:** SharePoint Embedded / Microsoft Graph API
- **Collaboration:** Microsoft Fluid Framework + Azure Fluid Relay
- **AI:** Azure OpenAI (GPT-4, embeddings)

### Backend Services
- **Hosting:** Netlify (or Azure Static Web Apps)
- **Functions:** Netlify Functions (Node.js) + Azure Functions (Python)
- **PDF Generation:** Puppeteer + Chromium
- **PPTX Parsing:** python-pptx (Azure Function)

### DevOps & Monitoring
- **CI/CD:** GitHub Actions / Azure DevOps
- **Monitoring:** Application Insights / Sentry
- **Testing:** Vitest, Playwright
- **Analytics:** (Optional) Google Analytics / Azure Monitor

---

## Budget Estimate (Monthly Operating Costs)

| Service | Cost (USD/month) | Notes |
|---------|------------------|-------|
| Netlify Pro | $19-45 | Or use Azure Static Web Apps (~$9) |
| Azure Fluid Relay | $1-5 | Based on message volume |
| Azure OpenAI | $20-100 | Depends on usage (estimate 100 generations/month) |
| Azure Functions | $0-20 | Consumption plan, low usage |
| SharePoint Embedded | Included | With M365 license |
| Azure Storage | $1-5 | Blob storage for backups |
| Application Insights | $5-20 | Monitoring and logs |
| **Total Estimate** | **$46-195/month** | For 10-50 users |

**Note:** Most M365/Azure services included in existing subscriptions

---

## Timeline Summary

| Phase | Duration | Dependencies |
|-------|----------|--------------|
| 1. Code Review & Fixes | 1-2 weeks | None |
| 2. PDF/HTML Export | 1 week | Phase 1 |
| 3. SharePoint Assets | 1-2 weeks | Azure AD setup |
| 4. Load/Save Presentations | 1 week | Phase 3 |
| 5. Real-time Collaboration | 2-3 weeks | Azure Fluid Relay |
| 6. PowerPoint Import | 1-2 weeks | Azure Functions |
| 7. AI Generation | 2 weeks | Azure OpenAI, Phase 3 |
| 8. Polish & Production | 1 week | All phases |
| **Total** | **10-13 weeks** | **~400-500 hours** |

---

## Recommendations

### Immediate Actions (Week 1)
1. ✅ Fix critical code issues (debouncing, error boundaries, memory leaks)
2. ✅ Update Node.js version to 20
3. ✅ Update dependencies (security patches)
4. ✅ Set up Azure AD app registration
5. ✅ Create SharePoint Embedded container
6. ✅ Set up development environment variables

### Quick Wins (Week 2-3)
1. Implement PDF/HTML export (high value, moderate effort)
2. Add loading states and error handling
3. Improve UI/UX (toasts, progress indicators)
4. Add keyboard shortcuts

### Strategic Decisions Needed
1. **Hosting:** Netlify vs Azure Static Web Apps?
2. **Collaboration:** Start with Fluid or phase 2 with simpler solution?
3. **AI Generation:** MVP feature set vs full implementation?
4. **Budget:** Approval for Azure OpenAI costs?

### Alternative Approaches

**If budget/time is constrained:**

**Minimal Viable Product (6 weeks):**
- Phase 1: Code review ✅
- Phase 2: Export ✅
- Phase 3: Basic SharePoint integration (regular Document Library) ✅
- Skip real-time collaboration (Phase 5)
- Skip PowerPoint import (Phase 6)
- Simple AI generation (Phase 7 - basic version)

**Incremental Approach:**
- Launch Phases 1-4 first (core functionality)
- Gather user feedback
- Prioritize Phase 5-7 based on actual usage patterns

---

## Next Steps

### Immediate (This Week)
1. **Review and approve this plan**
2. **Set up Azure resources** (AD app, SharePoint Embedded)
3. **Fix critical code issues** (start Phase 1)
4. **Create development environment** (.env.local with all keys)

### Short Term (Next 2 Weeks)
1. **Complete Phase 1** (code improvements)
2. **Start Phase 2** (export functionality)
3. **Begin Azure setup** for Phase 3-7

### Questions to Address
1. Do you have access to Azure/M365 admin portal?
2. What's the budget approval process for Azure services?
3. Any compliance/security requirements specific to your organization?
4. Target launch date?
5. Number of expected users?
6. Priority order: Is this ranking still accurate?

---

## Conclusion

This plan provides a comprehensive roadmap to transform your VIU Markdown Presenter into an enterprise-grade, collaborative presentation platform with AI capabilities. The phased approach allows for:

- **Incremental value delivery** (working features every 1-2 weeks)
- **Risk mitigation** (test and validate before moving forward)
- **Flexibility** (can adjust priorities based on feedback)
- **Quality** (thorough testing and polish)

**Total Estimated Effort:** 400-500 hours (10-13 weeks with 1 full-time developer)

**Key Success Factors:**
1. Proper Azure/M365 setup and permissions
2. Thorough testing at each phase
3. User feedback integration
4. Security and compliance review
5. Documentation and training

Ready to proceed? Let me know which phase you'd like to start with, and I'll provide detailed implementation guidance!
