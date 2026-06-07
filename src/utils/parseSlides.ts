interface Slide {
  title: string
  content: string
  kind?: 'chapter' | 'content'
}

import i18n from '@/i18n'

/**
 * Parse HTML content or result_json to extract slides
 * Supports multiple formats:
 * 1. HTML with <div class="slide"> elements
 * 2. result_json.all_steps array (LLM step responses)
 * 3. Fallback to structured data (summary, traits, recommendations)
 *
 */
export function parseSlides(resultJson: any): Slide[] {
  const slides: Slide[] = []

  // Try to parse from all_steps (LLM responses)
  if (resultJson.all_steps && Array.isArray(resultJson.all_steps)) {
    resultJson.all_steps.forEach((step: any, idx: number) => {
      const content: string = step.content || step.text || ''
      const displayTitle: string | null = step.title || null
      const stepNo: number = step.step_no ?? idx + 1

      // Chapter slide — one per step (mirrors worker chapter-slide emission)
      const lang = i18n.language || 'he'
      const stepPrefix = lang === 'he' ? 'שלב' : 'Step'
      const chapterTitle = displayTitle || `${stepPrefix} ${stepNo}`
      slides.push({ title: chapterTitle, content: '', kind: 'chapter' })

      // Content slides — split by LLM sub-headers (same rule as worker)
      const contentSlides = parseStepContent(content, displayTitle)
      contentSlides.forEach((s) => slides.push({ ...s, kind: 'content' }))
    })
  }

  // If no slides yet, try presentation.html_content
  if (slides.length === 0 && resultJson.presentation?.html_content) {
    const htmlSlides = parseHtmlSlides(resultJson.presentation.html_content)
    slides.push(...htmlSlides)
  }

  // If still no slides, create from structured data
  if (slides.length === 0) {
    slides.push(...createSlidesFromStructuredData(resultJson))
  }

  return slides
}

/**
 * Parse a single LLM step content to extract slides.
 * If the content has sub-headers (*SubTitle* or **SubTitle**), each sub-section
 * becomes a separate slide. Otherwise returns a single slide.
 * If displayTitle is provided (from prompt step DB title), it's used for the first section.
 */
function parseStepContent(content: string, displayTitle?: string | null): Slide[] {
  if (!content || !content.trim()) return []

  const slides: Slide[] = []
  
  // Normalize line endings
  const normalizedContent = content
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
  
  // Pattern 1: Match headers with asterisks: *Title* or **Title** on their own line
  // Pattern 2: Match short lines (likely sub-headers) that are followed by longer content
  // A sub-header is typically: a short line (<60 chars) followed by empty line and content
  
  const headerPattern = /(?:^|\n)\s*\*\*?([^*\n]+)\*\*?\s*(?:\n|$)/g
  
  // Find all header positions
  const headers: { title: string; index: number; length: number }[] = []
  let match: RegExpExecArray | null
  
  while ((match = headerPattern.exec(normalizedContent)) !== null) {
    headers.push({
      title: match[1].trim(),
      index: match.index,
      length: match[0].length
    })
  }
  
  // If no asterisk headers found, try to detect short-line headers
  // A paragraph that is short and followed by longer paragraphs might be a sub-header
  if (headers.length <= 1) {
    const paragraphs = normalizedContent.split(/\n\n+/)
    
    // Check if we have short "header-like" paragraphs
    for (let i = 0; i < paragraphs.length; i++) {
      const para = paragraphs[i].trim()
      // Short single-line paragraph (no internal line breaks, under 80 chars) could be a header
      if (para.length > 0 && para.length < 80 && !para.includes('\n') && i < paragraphs.length - 1) {
        // Check if next paragraph is longer (actual content)
        const nextPara = paragraphs[i + 1]?.trim() || ''
        if (nextPara.length > para.length * 1.5 || nextPara.includes('\n')) {
          // This looks like a header
          // Calculate the index in original content
          let idx = 0
          for (let j = 0; j < i; j++) {
            idx = normalizedContent.indexOf(paragraphs[j], idx) + paragraphs[j].length
            // Skip the double newlines
            while (normalizedContent[idx] === '\n') idx++
          }
          idx = normalizedContent.indexOf(para, idx)
          
          headers.push({
            title: para.replace(/^\*+|\*+$/g, '').trim(), // Remove any surrounding asterisks
            index: idx,
            length: para.length
          })
        }
      }
    }
    
    // Sort headers by index
    headers.sort((a, b) => a.index - b.index)
  }
  
  if (headers.length === 0) {
    // No headers found - create single slide with displayTitle or first line
    if (displayTitle) {
      return [{
        title: displayTitle,
        content: formatContent(normalizedContent.trim())
      }]
    }
    
    // Fallback: use first line as title
    const lines = normalizedContent.trim().split('\n')
    if (lines.length > 0) {
      return [{
        title: lines[0].substring(0, 50) + (lines[0].length > 50 ? '...' : ''),
        content: formatContent(lines.slice(1).join('\n'))
      }]
    }
    return []
  }
  
  // Create a slide for each header and its following content
  for (let i = 0; i < headers.length; i++) {
    const header = headers[i]
    const nextHeader = headers[i + 1]
    
    // Content starts after this header, ends at next header or end of content
    const contentStart = header.index + header.length
    const contentEnd = nextHeader ? nextHeader.index : normalizedContent.length
    let sectionContent = normalizedContent.substring(contentStart, contentEnd).trim()
    
    // Remove the header text from the beginning of content if it's duplicated
    if (sectionContent.startsWith(header.title)) {
      sectionContent = sectionContent.substring(header.title.length).trim()
    }
    
    // For the first header, use displayTitle if provided
    const slideTitle = (i === 0 && displayTitle) ? displayTitle : header.title
    
    slides.push({
      title: slideTitle,
      content: formatContent(sectionContent)
    })
  }
  
  return slides
}

/**
 * Parse HTML content to extract slides
 */
function parseHtmlSlides(html: string): Slide[] {
  const slides: Slide[] = []
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')

  // Look for slides with class="slide"
  const slideElements = doc.querySelectorAll('.slide, [class*="slide"]')
  
  slideElements.forEach((slideEl) => {
    const titleEl = slideEl.querySelector('h1, h2, h3, .title, .slide-title')
    const title = titleEl?.textContent?.trim() || 'Slide'
    
    // Get content (everything except title)
    const contentEl = slideEl.cloneNode(true) as HTMLElement
    
    // Remove title from cloned content if it exists
    if (titleEl) {
      const clonedTitle = contentEl.querySelector('h1, h2, h3, .title, .slide-title')
      if (clonedTitle && clonedTitle.parentNode) {
        clonedTitle.parentNode.removeChild(clonedTitle)
      }
    }
    
    slides.push({
      title,
      content: contentEl.innerHTML.trim()
    })
  })

  return slides
}

/**
 * Create slides from structured data (fallback)
 */
function createSlidesFromStructuredData(resultJson: any): Slide[] {
  const slides: Slide[] = []

  // Title slide
  slides.push({
    title: i18n.t('diagnosis:slides.diagnosisResults'),
    content: `<p class="text-xl">${i18n.t('diagnosis:slides.comprehensiveAnalysis')}</p>`
  })

  // Summary slide
  if (resultJson.summary) {
    slides.push({
      title: i18n.t('diagnosis:slides.summary'),
      content: `<p class="text-lg leading-relaxed whitespace-pre-wrap">${resultJson.summary}</p>`
    })
  }

  // Traits slides
  if (resultJson.traits && Array.isArray(resultJson.traits)) {
    resultJson.traits.forEach((trait: any) => {
      slides.push({
        title: trait.name || i18n.t('diagnosis:slides.trait'),
        content: `
          <div class="text-right">
            <div class="text-3xl font-bold text-purple-600 mb-4">${trait.score || ''}/10</div>
            <p class="text-lg leading-relaxed whitespace-pre-wrap">${trait.description || ''}</p>
          </div>
        `
      })
    })
  }

  // Recommendations slide
  if (resultJson.recommendations && Array.isArray(resultJson.recommendations)) {
    const recommendationsList = resultJson.recommendations
      .map((rec: string) => `<li class="text-right mb-2">• ${rec}</li>`)
      .join('')
    
    slides.push({
      title: i18n.t('diagnosis:slides.recommendations'),
      content: `<ul class="text-lg text-right space-y-2">${recommendationsList}</ul>`
    })
  }

  return slides
}

/**
 * Format content: convert line breaks to <br>, preserve paragraphs.
 * Also converts any remaining *text* or **text** patterns to styled spans.
 */
function formatContent(content: string): string {
  if (!content) return ''
  
  // Strip any remaining asterisk-wrapped patterns that might be inline headers
  // Convert them to styled text (not a full header since they weren't on their own line)
  let processed = content
  
  // Handle **bold** patterns
  processed = processed.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  
  // Handle *italic* patterns (single asterisks)
  processed = processed.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  
  // Split by double line breaks for paragraphs
  const paragraphs = processed.split(/\n\n+/)
  
  return paragraphs
    .map(p => {
      const formatted = p.trim().replace(/\n/g, '<br>')
      return formatted ? `<p class="mb-4 whitespace-pre-wrap">${formatted}</p>` : ''
    })
    .filter(Boolean)
    .join('')
}
