/**
 * Renders an admin-uploaded HTML landing page inside a sandboxed iframe.
 *
 * The uploaded HTML is sanitised with DOMPurify, then a first-party bridge
 * script is injected. The bridge intercepts submit on [data-bhl-checkout-form],
 * reads fullName / email / acceptTerms, and sends them to the parent via
 * postMessage. The parent calls startGuestCheckout — product and coupon are
 * resolved server-side from the landing page slug.
 *
 * HTML authoring contract — the form must include:
 *   <form data-bhl-checkout-form>
 *     <input name="fullName" />          (or name="full_name")
 *     <input name="email" type="email" />
 *     <input name="acceptTerms" type="checkbox" /> (or name="accept_terms")
 *     <button type="submit">...</button>
 *   </form>
 */
import DOMPurify from 'dompurify'
import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/** Message shape sent from the iframe bridge to the parent. */
export interface BhlCheckoutSubmitPayload {
  fullName: string
  email: string
}

interface UploadedLandingPageRendererProps {
  /** Raw HTML string fetched from the API. */
  htmlContent: string
  /** Called when the form inside the HTML is submitted. */
  onCheckoutSubmit: (payload: BhlCheckoutSubmitPayload) => void
  /** Set to true while the parent is processing the checkout API call. */
  checkoutPending: boolean
}

// -------------------------------------------------------------------------- //
// Bridge script injected into the iframe (runs as trusted code by us)        //
// -------------------------------------------------------------------------- //
// IMPORTANT: this string must not contain any user data. It is a static
// literal that we construct, not anything derived from the uploaded HTML.
const BRIDGE_SCRIPT = `
(function () {
  'use strict';
  var PARENT_ORIGIN = window.parent.location.origin;

  function getVal(form, names) {
    for (var i = 0; i < names.length; i++) {
      var el = form.elements[names[i]];
      if (el) return el.type === 'checkbox' ? el.checked : (el.value || '');
    }
    return '';
  }

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || !form.hasAttribute('data-bhl-checkout-form')) return;
    e.preventDefault();
    var payload = {
      type: 'bhl:checkout-submit',
      fullName: String(getVal(form, ['fullName', 'full_name'])).trim(),
      email: String(getVal(form, ['email'])).trim(),
    };
    window.parent.postMessage(payload, PARENT_ORIGIN);
  }, true);

  // Listen for a disable/enable signal from the parent while checkout is pending
  window.addEventListener('message', function (e) {
    if (e.origin !== PARENT_ORIGIN) return;
    if (!e.data || e.data.type !== 'bhl:checkout-state') return;
    var btns = document.querySelectorAll('[data-bhl-checkout-form] [type="submit"]');
    btns.forEach(function (btn) {
      btn.disabled = e.data.pending === true;
    });
  });
})();
`

// -------------------------------------------------------------------------- //
// Sanitise + inject bridge                                                    //
// -------------------------------------------------------------------------- //
function buildSrcDoc(raw: string): string {
  const clean = DOMPurify.sanitize(raw, {
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onsubmit', 'onchange', 'oninput',
                  'onfocus', 'onblur', 'onkeydown', 'onkeyup', 'onkeypress',
                  'onmousedown', 'onmouseup', 'onmouseover', 'onmouseout',
                  'onmousemove', 'ondblclick', 'oncontextmenu', 'onwheel',
                  'ondragstart', 'ondrop', 'onscroll', 'onresize'],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'base', 'link[rel="import"]'],
  })
  return `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"></head><body>${clean}\n<script>${BRIDGE_SCRIPT}<\/script></body></html>`
}

// -------------------------------------------------------------------------- //
// Component                                                                   //
// -------------------------------------------------------------------------- //
export function UploadedLandingPageRenderer({
  htmlContent,
  onCheckoutSubmit,
  checkoutPending,
}: UploadedLandingPageRendererProps): JSX.Element {
  const { t } = useTranslation('landing')
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [iframeHeight, setIframeHeight] = useState<number>(600)
  const srcDoc = buildSrcDoc(htmlContent)

  // Forward checkout-state to iframe so it can disable the submit button
  useEffect(() => {
    const iframeWin = iframeRef.current?.contentWindow
    if (!iframeWin) return
    iframeWin.postMessage({ type: 'bhl:checkout-state', pending: checkoutPending }, window.location.origin)
  }, [checkoutPending])

  // Listen for checkout-submit from iframe bridge
  useEffect(() => {
    const handler = (event: MessageEvent): void => {
      if (event.source !== iframeRef.current?.contentWindow) return
      if (!event.data || event.data.type !== 'bhl:checkout-submit') return
      const { fullName, email } = event.data as BhlCheckoutSubmitPayload & { type: string }
      onCheckoutSubmit({ fullName, email })
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [onCheckoutSubmit])

  // Auto-resize iframe to its content height
  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe) return undefined
    const onLoad = (): void => {
      try {
        const body = iframe.contentDocument?.body
        if (body) setIframeHeight(Math.max(600, body.scrollHeight + 32))
      } catch {
        // cross-origin guard — in production this won't throw because we serve
        // the HTML via our own origin endpoint
      }
    }
    iframe.addEventListener('load', onLoad)
    return () => iframe.removeEventListener('load', onLoad)
  }, [srcDoc])

  return (
    <div className="w-full" dir="rtl">
      {checkoutPending && (
        <div className="fixed inset-0 bg-white/60 flex items-center justify-center z-50">
          <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
        </div>
      )}
      <iframe
        ref={iframeRef}
        title={t('defaultTitle')}
        srcDoc={srcDoc}
        sandbox="allow-forms allow-same-origin allow-scripts"
        style={{ width: '100%', height: `${iframeHeight}px`, border: 'none' }}
        onLoad={() => {
          try {
            const body = iframeRef.current?.contentDocument?.body
            if (body) setIframeHeight(Math.max(600, body.scrollHeight + 32))
          } catch { /* best-effort */ }
        }}
      />
    </div>
  )
}
