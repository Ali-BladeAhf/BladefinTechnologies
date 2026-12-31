'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { useLenis } from 'lenis/react'
import AppIcon from './AppIcon'
import DialogCloseButton from './DialogCloseButton'
import hrHandshake from '../assets/images/careers/hr-handshake.jpg'
import hrInterview from '../assets/images/careers/hr-interview.jpg'
import { assetSrc } from '../lib/asset'
import { lenisEase } from '../lib/motion'
import publicAxios from '../store/api/publicAxios'
import { useToast } from './toast/ToastProvider'
import { isValidEmail, toastIfInvalid } from '../lib/formToast'
import { canSubmitForm } from '../lib/clientSubmitGuard'
import '../styles/CareersApplyModal.css'
import '../styles/DialogCloseButton.css'

const HR_SHOTS = [
  {
    src: assetSrc(hrHandshake),
    alt: 'Hiring conversation and team collaboration',
    variant: 'primary',
  },
  {
    src: assetSrc(hrInterview),
    alt: 'Interview and resume review session',
    variant: 'secondary',
  },
]

const GENDER_OPTIONS = ['Male', 'Female']

const EMPTY_FORM = {
  fullName: '',
  email: '',
  phone: '',
  gender: '',
  currentTitle: '',
  desiredRole: '',
  roleType: '',
  notes: '',
}

const ALLOWED_CV_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
]

const ALLOWED_CV_EXTENSIONS = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png']
const MAX_CV_BYTES = 10 * 1024 * 1024

function isAllowedCvFile(file) {
  if (!file) return false
  if (ALLOWED_CV_TYPES.includes(file.type)) return true
  const lower = file.name.toLowerCase()
  return ALLOWED_CV_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

function UploadFolderArt() {
  return (
    <svg
      className="careers-apply__drop-art"
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M18 34c0-5.5 4.5-10 10-10h18.2l6.4 6.2H92c5.5 0 10 4.5 10 10v36c0 5.5-4.5 10-10 10H28c-5.5 0-10-4.5-10-10V34Z"
        fill="#0a5a5f"
      />
      <path
        d="M18 42h84v34c0 5.5-4.5 10-10 10H28c-5.5 0-10-4.5-10-10V42Z"
        fill="#003a3e"
      />
      <rect x="42" y="18" width="28" height="36" rx="3" fill="#ffffff" stroke="#d7e2e3" />
      <path d="M48 28h16M48 34h16M48 40h10" stroke="#9aabad" strokeWidth="2" strokeLinecap="round" />
      <rect x="58" y="28" width="26" height="34" rx="3" fill="#ffffff" stroke="#d7e2e3" />
      <rect x="63" y="34" width="10" height="8" rx="1.5" fill="#0a8a8f" opacity="0.85" />
      <rect x="75" y="34" width="5" height="8" rx="1" fill="#5ec4c8" />
      <path d="M63 48h16M63 54h12" stroke="#9aabad" strokeWidth="2" strokeLinecap="round" />
      <circle cx="28" cy="28" r="3.5" fill="#5ec4c8" opacity="0.7" />
      <circle cx="96" cy="30" r="2.5" fill="#0a8a8f" opacity="0.55" />
      <path
        d="M22 52c4-6 8-4 10 1M100 48c-3-5-7-3-9 2"
        stroke="#5ec4c8"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  )
}

function UploadProgressArt({ progress }) {
  const clamped = Math.max(0, Math.min(100, progress))
  const radius = 22
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - clamped / 100)

  return (
    <div className="careers-apply__upload-progress" aria-hidden="true">
      <svg className="careers-apply__upload-ring" viewBox="0 0 56 56">
        <circle
          className="careers-apply__upload-ring-track"
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          strokeWidth="4"
        />
        <circle
          className="careers-apply__upload-ring-value"
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="careers-apply__upload-pct">{Math.round(clamped)}%</span>
    </div>
  )
}

export default function CareersApplyModal({ open, roleTitle, roleLocation, onClose }) {
  const toast = useToast()
  const lenis = useLenis()
  const genderListId = useId()
  const backdropRef = useRef(null)
  const panelRef = useRef(null)
  const genderRef = useRef(null)
  const fileInputRef = useRef(null)
  const isClosingRef = useRef(false)
  const openTlRef = useRef(null)
  const closeTlRef = useRef(null)
  const scrollLockRef = useRef({ y: 0 })
  const closeWithMotionRef = useRef(() => {})
  const uploadRafRef = useRef(null)
  const uploadTokenRef = useRef(0)

  const [form, setForm] = useState(EMPTY_FORM)
  const [cvFile, setCvFile] = useState(null)
  const [cvPhase, setCvPhase] = useState('idle') // idle | uploading | ready
  const [uploadProgress, setUploadProgress] = useState(0)
  const [genderOpen, setGenderOpen] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [status, setStatus] = useState('')
  const [statusError, setStatusError] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const clearUploadSimulation = () => {
    if (uploadRafRef.current != null) {
      cancelAnimationFrame(uploadRafRef.current)
      uploadRafRef.current = null
    }
  }

  useEffect(() => {
    if (!open) {
      isClosingRef.current = false
      clearUploadSimulation()
      return
    }

    isClosingRef.current = false
    clearUploadSimulation()
    uploadTokenRef.current += 1
    setForm({
      ...EMPTY_FORM,
      desiredRole: roleTitle || '',
      roleType: roleLocation || '',
    })
    setCvFile(null)
    setCvPhase('idle')
    setUploadProgress(0)
    setGenderOpen(false)
    setIsDragging(false)
    setStatus('')
    setStatusError(false)
    setSubmitting(false)
  }, [open, roleTitle, roleLocation])

  useEffect(() => () => clearUploadSimulation(), [])

  useEffect(() => {
    if (!open) return

    const html = document.documentElement
    const y = typeof lenis?.scroll === 'number' ? lenis.scroll : window.scrollY
    scrollLockRef.current = { y }

    html.classList.add('is-careers-apply-open')

    const allowInModal = (target) =>
      target instanceof Node && !!backdropRef.current?.contains(target)

    const getScrollable = (el) => {
      if (!(el instanceof HTMLElement)) return null
      const { overflowY } = window.getComputedStyle(el)
      if (overflowY !== 'auto' && overflowY !== 'scroll') return null
      if (el.scrollHeight - el.clientHeight <= 1) return null
      return el
    }

    // Mobile: scroll the form body. Desktop: body is overflow:visible, so use the backdrop.
    const getModalScroller = () =>
      getScrollable(panelRef.current?.querySelector('.careers-apply__body')) ||
      getScrollable(backdropRef.current) ||
      null

    const scrollModalBy = (deltaY) => {
      const scroller = getModalScroller()
      if (!scroller) return false

      const maxScroll = scroller.scrollHeight - scroller.clientHeight
      if (maxScroll <= 0) return false

      const next = Math.min(maxScroll, Math.max(0, scroller.scrollTop + deltaY))
      if (next === scroller.scrollTop) return false
      scroller.scrollTop = next
      return true
    }

    const blockScrollKeys = (event) => {
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.closest('input, textarea, select, [contenteditable="true"]') ||
          target.isContentEditable)
      ) {
        return
      }

      const keys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']
      if (!keys.includes(event.key)) return

      if (allowInModal(target) || allowInModal(document.activeElement)) {
        const scroller = getModalScroller()
        if (!scroller) {
          event.preventDefault()
          return
        }

        const page = Math.max(120, scroller.clientHeight * 0.85)
        const delta =
          event.key === 'ArrowDown' || event.key === ' '
            ? page * 0.35
            : event.key === 'ArrowUp'
              ? -page * 0.35
              : event.key === 'PageDown'
                ? page
                : event.key === 'PageUp'
                  ? -page
                  : event.key === 'Home'
                    ? -scroller.scrollTop
                    : scroller.scrollHeight

        event.preventDefault()
        scrollModalBy(delta)
        return
      }

      event.preventDefault()
    }

    const canScrollEl = (el, deltaY) => {
      if (!(el instanceof HTMLElement)) return false
      // Textareas always scroll internally when content overflows, even if
      // computed overflow looks unusual across browsers.
      if (!(el instanceof HTMLTextAreaElement)) {
        const { overflowY } = window.getComputedStyle(el)
        if (overflowY !== 'auto' && overflowY !== 'scroll') return false
      }
      const maxScroll = el.scrollHeight - el.clientHeight
      if (maxScroll <= 0) return false
      if (deltaY < 0) return el.scrollTop > 0
      if (deltaY > 0) return el.scrollTop < maxScroll - 1
      return false
    }

    const scrollNestedBy = (deltaY, fromTarget) => {
      let node = fromTarget instanceof Element ? fromTarget : null
      while (node && node !== backdropRef.current) {
        if (node.classList?.contains('careers-apply__body')) break
        if (canScrollEl(node, deltaY)) {
          node.scrollTop += deltaY
          return true
        }
        node = node.parentElement
      }
      return false
    }

    const blockWheel = (event) => {
      if (!allowInModal(event.target)) {
        event.preventDefault()
        return
      }

      // Prefer nested scroll areas (select menus / textareas) when they can move.
      // Manual scroll is required: while Lenis is stopped it still preventDefault()s
      // wheel events unless opted out, which kills native textarea scrolling.
      if (scrollNestedBy(event.deltaY, event.target)) {
        event.preventDefault()
        return
      }

      // Drive body (mobile) or backdrop (desktop) scroll so Lenis page lock cannot swallow it.
      event.preventDefault()
      scrollModalBy(event.deltaY)
    }

    // Manual touch scrolling — native overflow scroll breaks when GSAP leaves
    // a transform on the panel (common in mobile / DevTools device mode).
    let touchStartY = 0
    let touchStartScroll = 0
    let touchActive = false

    const blockTouchStart = (event) => {
      if (!allowInModal(event.target) || event.touches.length !== 1) {
        touchActive = false
        return
      }

      let node = event.target instanceof Element ? event.target : null
      while (node && node !== backdropRef.current) {
        if (node.classList?.contains('careers-apply__body')) break
        if (canScrollEl(node, 1) || canScrollEl(node, -1)) {
          touchActive = false
          return
        }
        node = node.parentElement
      }

      touchActive = true
      touchStartY = event.touches[0].clientY
      touchStartScroll = getModalScroller()?.scrollTop ?? 0
    }

    const blockTouchMove = (event) => {
      if (!allowInModal(event.target)) {
        event.preventDefault()
        return
      }

      if (!touchActive || event.touches.length !== 1) return

      const scroller = getModalScroller()
      if (!scroller) return

      event.preventDefault()
      const delta = touchStartY - event.touches[0].clientY
      const maxScroll = scroller.scrollHeight - scroller.clientHeight
      scroller.scrollTop = Math.min(maxScroll, Math.max(0, touchStartScroll + delta))
    }

    const freezeScrollPosition = () => {
      const lockedY = scrollLockRef.current.y
      if (lenis) {
        if (Math.abs((lenis.scroll ?? 0) - lockedY) > 0.5) {
          lenis.scrollTo(lockedY, { immediate: true, force: true })
        }
        return
      }
      if (Math.abs(window.scrollY - lockedY) > 0.5) {
        window.scrollTo(0, lockedY)
      }
    }

    // Stop Lenis; page lock uses overflow:hidden + scrollbar-gutter:stable
    // so no page scrollbar paints over the white form column.
    lenis?.stop()

    window.addEventListener('keydown', blockScrollKeys, { passive: false })
    window.addEventListener('wheel', blockWheel, { passive: false, capture: true })
    window.addEventListener('touchstart', blockTouchStart, { passive: true, capture: true })
    window.addEventListener('touchmove', blockTouchMove, { passive: false, capture: true })
    window.addEventListener('scroll', freezeScrollPosition, { passive: true })
    lenis?.on?.('scroll', freezeScrollPosition)

    return () => {
      const lockedY = scrollLockRef.current.y
      html.classList.remove('is-careers-apply-open')
      window.removeEventListener('keydown', blockScrollKeys)
      window.removeEventListener('wheel', blockWheel, { capture: true })
      window.removeEventListener('touchstart', blockTouchStart, { capture: true })
      window.removeEventListener('touchmove', blockTouchMove, { capture: true })
      window.removeEventListener('scroll', freezeScrollPosition)
      lenis?.off?.('scroll', freezeScrollPosition)

      if (lenis) {
        lenis.scrollTo(lockedY, { immediate: true, force: true })
        requestAnimationFrame(() => {
          lenis.scrollTo(lockedY, { immediate: true, force: true })
          lenis.start()
        })
      } else {
        window.scrollTo(0, lockedY)
      }
    }
  }, [open, lenis])

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event) => {
      if (genderRef.current && !genderRef.current.contains(event.target)) {
        setGenderOpen(false)
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (!open) return

    const backdrop = backdropRef.current
    const panel = panelRef.current
    if (!backdrop || !panel) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    openTlRef.current?.kill()
    closeTlRef.current?.kill()
    gsap.killTweensOf([backdrop, panel])

    gsap.set(backdrop, { autoAlpha: 0 })
    gsap.set(panel, {
      autoAlpha: 0,
      y: reduceMotion ? 0 : 18,
      scale: reduceMotion ? 1 : 0.985,
    })

    // GSAP timeline runs on the same ticker that drives Lenis (SmoothScroll bridge).
    openTlRef.current = gsap
      .timeline({
        defaults: { ease: lenisEase },
        onComplete: () => {
          // Drop leftover transform so overflow / touch scrolling works on mobile.
          gsap.set(panel, { clearProps: 'transform' })
        },
      })
      .to(backdrop, {
        autoAlpha: 1,
        duration: reduceMotion ? 0.01 : 0.32,
      })
      .to(
        panel,
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: reduceMotion ? 0.01 : 0.48,
        },
        reduceMotion ? 0 : '-=0.16',
      )

    return () => {
      openTlRef.current?.kill()
      openTlRef.current = null
    }
  }, [open])

  const finishClose = () => {
    // Blur before unmount — browser focus restore often scrolls the page with a jerk.
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }

    // Pin scroll before React unmounts the portal.
    const lockedY = scrollLockRef.current.y
    if (lenis) {
      lenis.scrollTo(lockedY, { immediate: true, force: true })
    } else {
      window.scrollTo(0, lockedY)
    }

    isClosingRef.current = false
    closeTlRef.current = null
    openTlRef.current = null
    onClose()
  }

  const closeWithMotion = () => {
    if (isClosingRef.current || !open) return

    const backdrop = backdropRef.current
    const panel = panelRef.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!backdrop || !panel || reduceMotion) {
      finishClose()
      return
    }

    isClosingRef.current = true
    closeTlRef.current?.kill()
    gsap.set([backdrop, panel], { pointerEvents: 'none' })

    const openTl = openTlRef.current
    if (openTl) {
      // Exact reverse of the Apply Now open animation.
      // Re-apply identity transform first — open onComplete clears it for scrolling.
      gsap.set(backdrop, { autoAlpha: 1 })
      gsap.set(panel, { autoAlpha: 1, y: 0, scale: 1 })
      openTl.eventCallback('onReverseComplete', finishClose)
      openTl.eventCallback('onComplete', null)
      openTl.reverse()
      closeTlRef.current = openTl
      return
    }

    // Fallback if open timeline is gone: mirror open values in reverse.
    closeTlRef.current = gsap
      .timeline({
        defaults: { ease: lenisEase },
        onComplete: finishClose,
      })
      .to(panel, {
        autoAlpha: 0,
        y: 18,
        scale: 0.985,
        duration: 0.48,
      })
      .to(
        backdrop,
        {
          autoAlpha: 0,
          duration: 0.32,
        },
        '-=0.16',
      )
  }

  closeWithMotionRef.current = closeWithMotion

  useEffect(() => {
    if (!open) return

    const onKey = (event) => {
      if (event.key === 'Escape') closeWithMotionRef.current()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const startUploadSimulation = (file) => {
    clearUploadSimulation()
    const token = ++uploadTokenRef.current
    const durationMs = 1100 + Math.min(900, Math.round(file.size / 12000))
    const startedAt = performance.now()

    setCvPhase('uploading')
    setUploadProgress(0)
    setCvFile(null)

    const tick = (now) => {
      if (token !== uploadTokenRef.current) return

      const elapsed = now - startedAt
      const raw = Math.min(1, elapsed / durationMs)
      // Ease-out so the ring feels natural, then snap to ready.
      const eased = 1 - (1 - raw) ** 2.2
      const next = Math.min(99, Math.round(eased * 100))
      setUploadProgress(next)

      if (raw < 1) {
        uploadRafRef.current = requestAnimationFrame(tick)
        return
      }

      uploadRafRef.current = null
      setUploadProgress(100)
      setCvFile(file)
      setCvPhase('ready')
    }

    uploadRafRef.current = requestAnimationFrame(tick)
  }

  const acceptCvFile = (file, inputEl) => {
    if (!file) {
      clearUploadSimulation()
      uploadTokenRef.current += 1
      setCvFile(null)
      setCvPhase('idle')
      setUploadProgress(0)
      return
    }

    if (!isAllowedCvFile(file)) {
      setStatus('Please upload a PDF, DOC, DOCX, JPG, or PNG file.')
      if (inputEl) inputEl.value = ''
      clearUploadSimulation()
      uploadTokenRef.current += 1
      setCvFile(null)
      setCvPhase('idle')
      setUploadProgress(0)
      return
    }

    if (file.size > MAX_CV_BYTES) {
      setStatus('File must be 10 MB or smaller.')
      if (inputEl) inputEl.value = ''
      clearUploadSimulation()
      uploadTokenRef.current += 1
      setCvFile(null)
      setCvPhase('idle')
      setUploadProgress(0)
      return
    }

    setStatus('')
    startUploadSimulation(file)
  }

  const onFileChange = (event) => {
    acceptCvFile(event.target.files?.[0] || null, event.target)
    // Allow selecting the same file again after change/cancel.
    event.target.value = ''
  }

  const openFilePicker = () => {
    if (cvPhase === 'uploading') return
    fileInputRef.current?.click()
  }

  const onDropZoneKeyDown = (event) => {
    if (cvPhase === 'uploading') return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openFilePicker()
    }
  }

  const onDragOver = (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (cvPhase === 'uploading') return
    setIsDragging(true)
  }

  const onDragLeave = (event) => {
    event.preventDefault()
    event.stopPropagation()
    setIsDragging(false)
  }

  const onDrop = (event) => {
    event.preventDefault()
    event.stopPropagation()
    setIsDragging(false)
    if (cvPhase === 'uploading') return
    acceptCvFile(event.dataTransfer.files?.[0] || null, fileInputRef.current)
  }

  const onChangeFileClick = (event) => {
    event.preventDefault()
    event.stopPropagation()
    openFilePicker()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting || cvPhase === 'uploading') return

    const throttle = canSubmitForm('careers-apply', 8000)
    if (!throttle.ok) {
      toast.error(throttle.message, 'Please wait')
      return
    }

    const ok = toastIfInvalid(toast, [
      {
        ok: Boolean(form.fullName.trim()),
        message: 'Full name is required.',
      },
      {
        ok: Boolean(form.email.trim()),
        message: 'Email is required.',
      },
      {
        ok: !form.email.trim() || isValidEmail(form.email),
        message: 'Please enter a valid email address.',
      },
      {
        ok: Boolean(cvFile),
        message: 'Please attach your CV before submitting.',
      },
    ])
    if (!ok) {
      setStatusError(true)
      setStatus('Please complete the required fields.')
      return
    }

    setSubmitting(true)
    setStatusError(false)
    setStatus('Sending your application to HR…')

    try {
      const body = new FormData()
      body.append('fullName', form.fullName.trim())
      body.append('email', form.email.trim())
      body.append('phone', form.phone.trim())
      body.append('gender', form.gender.trim())
      body.append('currentTitle', form.currentTitle.trim())
      body.append('desiredRole', form.desiredRole.trim())
      body.append('roleType', form.roleType.trim())
      body.append('notes', form.notes.trim())
      body.append('cv', cvFile)

      const { data } = await publicAxios.post('/applications', body, {
        headers: { 'Content-Type': undefined },
        timeout: 60000,
      })

      setStatusError(false)
      const ok =
        data?.message ||
        'Thank you — your application has been sent to our hiring team.'
      setStatus(ok)
      toast.success(ok, 'Application sent')
      window.setTimeout(() => closeWithMotionRef.current(), 900)
    } catch (err) {
      const raw = String(err.message || '')
      const msg =
        !raw || /internal server error/i.test(raw)
          ? 'We could not send your application. Please try again or email hr@bladefintechnologies.com.'
          : raw
      setStatusError(true)
      setStatus(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return createPortal(
    <div
      ref={backdropRef}
      className="careers-apply"
      role="presentation"
      onClick={closeWithMotion}
    >
      <div
        ref={panelRef}
        className="careers-apply__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="careers-apply-title"
        onClick={(event) => event.stopPropagation()}
      >
        <DialogCloseButton
          className="careers-apply__close"
          label="Close application form"
          onClick={closeWithMotion}
        />

        <div className="careers-apply__body">
        <div className="careers-apply__shell">
          <aside className="careers-apply__intro">
            <div className="careers-apply__badge-wrap">
              <span className="careers-apply__badge">Careers</span>
            </div>
            <h3 id="careers-apply-title" className="careers-apply__intro-title">
              {roleTitle ? `Apply for ${roleTitle}` : 'Join the Bladefin team'}
            </h3>
            <p className="careers-apply__intro-text">
              {roleTitle
                ? `Share a few details for the ${roleTitle} track and attach your CV. Our hiring team reviews every application carefully.`
                : 'Share a few details and attach your CV. Our hiring team reviews every application carefully.'}
            </p>

            <div className="careers-apply__stage" aria-hidden="true">
              <span className="careers-apply__stage-glow" />

              {HR_SHOTS.map((shot) => (
                <figure
                  key={shot.variant}
                  className={`careers-apply__shot careers-apply__shot--${shot.variant}`}
                >
                  <span className="careers-apply__shot-border" />
                  <div className="careers-apply__shot-frame">
                    <img
                      className="careers-apply__shot-image"
                      src={shot.src}
                      alt=""
                      loading="lazy"
                    />
                  </div>
                </figure>
              ))}
            </div>
            <p className="careers-apply__photos-caption">
              Human-led hiring for Dynamics, Salesforce, Power Platform, and cloud roles.
            </p>
          </aside>

          <div className="careers-apply__form-col">
            <div className="careers-apply__form-head">
              <h4 className="careers-apply__form-title">Submit Application</h4>
              <p className="careers-apply__form-text">
                Fill in your details below. Fields marked * are required.
              </p>
            </div>

            <form className="careers-apply__form" onSubmit={handleSubmit} noValidate>
              <div className="careers-apply__grid">
                <div className={`careers-apply__field${form.fullName ? ' is-filled' : ''}`}>
                  <input
                    id="apply-full-name"
                    className="careers-apply__input"
                    type="text"
                    name="fullName"
                    autoComplete="name"
                    placeholder="e.g. Alex Johnson"
                    value={form.fullName}
                    onChange={updateField}
                    required
                  />
                  <label className="careers-apply__label" htmlFor="apply-full-name">
                    Full name *
                  </label>
                </div>

                <div className={`careers-apply__field${form.email ? ' is-filled' : ''}`}>
                  <input
                    id="apply-email"
                    className="careers-apply__input"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="alex@example.com"
                    value={form.email}
                    onChange={updateField}
                    required
                  />
                  <label className="careers-apply__label" htmlFor="apply-email">
                    Email address *
                  </label>
                </div>

                <div className={`careers-apply__field${form.phone ? ' is-filled' : ''}`}>
                  <input
                    id="apply-phone"
                    className="careers-apply__input"
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    placeholder="+92 300 0000000"
                    value={form.phone}
                    onChange={updateField}
                  />
                  <label className="careers-apply__label" htmlFor="apply-phone">
                    Phone number
                  </label>
                </div>

                <div
                  className={`careers-apply__field careers-apply__field--select${
                    form.gender ? ' is-filled' : ''
                  }${genderOpen ? ' is-open' : ''}`}
                  ref={genderRef}
                >
                  <input type="hidden" name="gender" value={form.gender} />
                  <button
                    id="apply-gender"
                    type="button"
                    className="careers-apply__input careers-apply__select-trigger"
                    aria-haspopup="listbox"
                    aria-expanded={genderOpen}
                    aria-controls={genderListId}
                    onClick={() => {
                      setGenderOpen((isOpen) => !isOpen)
                    }}
                  >
                    <span
                      className={`careers-apply__select-value${
                        form.gender ? '' : ' is-placeholder'
                      }`}
                    >
                      {form.gender || 'Select your gender'}
                    </span>
                    <AppIcon
                      icon="lucide:chevron-down"
                      className="careers-apply__select-chevron"
                      size={16}
                      strokeWidth={2.2}
                    />
                  </button>
                  <label className="careers-apply__label" htmlFor="apply-gender">
                    Gender
                  </label>
                  {genderOpen ? (
                    <ul
                      id={genderListId}
                      className="careers-apply__select-menu"
                      role="listbox"
                      aria-label="Gender"
                    >
                      {GENDER_OPTIONS.map((option) => {
                        const selected = form.gender === option
                        return (
                          <li key={option} role="presentation">
                            <button
                              type="button"
                              role="option"
                              aria-selected={selected}
                              className={`careers-apply__select-option${
                                selected ? ' is-selected' : ''
                              }`}
                              onClick={() => {
                                setForm((prev) => ({ ...prev, gender: option }))
                                setGenderOpen(false)
                              }}
                            >
                              {option}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  ) : null}
                </div>

                <div
                  className={`careers-apply__field${
                    form.currentTitle ? ' is-filled' : ''
                  }`}
                >
                  <input
                    id="apply-current-title"
                    className="careers-apply__input"
                    type="text"
                    name="currentTitle"
                    placeholder="e.g. Software Engineer"
                    value={form.currentTitle}
                    onChange={updateField}
                  />
                  <label className="careers-apply__label" htmlFor="apply-current-title">
                    Current job title
                  </label>
                </div>

                <div
                  className={`careers-apply__field${form.desiredRole ? ' is-filled' : ''}`}
                >
                  <input
                    id="apply-desired-role"
                    className="careers-apply__input"
                    type="text"
                    name="desiredRole"
                    placeholder="e.g. Senior Backend Engineer"
                    value={form.desiredRole}
                    onChange={updateField}
                  />
                  <label className="careers-apply__label" htmlFor="apply-desired-role">
                    Desired role
                  </label>
                </div>

                <div
                  className={`careers-apply__field careers-apply__field--full${
                    form.roleType ? ' is-filled' : ''
                  }`}
                >
                  <input
                    id="apply-role-type"
                    className="careers-apply__input"
                    type="text"
                    name="roleType"
                    placeholder="Onsite, Remote or Hybrid"
                    value={form.roleType}
                    onChange={updateField}
                  />
                  <label className="careers-apply__label" htmlFor="apply-role-type">
                    Role type
                  </label>
                </div>

                <div className="careers-apply__field careers-apply__field--full careers-apply__field--file">
                  <span className="careers-apply__file-label" id="apply-cv-label">
                    CV upload *
                  </span>
                  <div
                    role="button"
                    tabIndex={cvPhase === 'uploading' ? -1 : 0}
                    className={`careers-apply__dropzone${
                      isDragging ? ' is-dragging' : ''
                    }${cvPhase === 'uploading' ? ' is-uploading' : ''}${
                      cvPhase === 'ready' ? ' is-filled' : ''
                    }`}
                    aria-labelledby="apply-cv-label apply-cv-title"
                    aria-describedby="apply-cv-hint apply-cv-types"
                    aria-busy={cvPhase === 'uploading'}
                    onClick={openFilePicker}
                    onKeyDown={onDropZoneKeyDown}
                    onDragOver={onDragOver}
                    onDragEnter={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                  >
                    {cvPhase === 'uploading' ? (
                      <>
                        <UploadProgressArt progress={uploadProgress} />
                        <div className="careers-apply__drop-copy">
                          <p id="apply-cv-title" className="careers-apply__drop-title">
                            Uploading your file…
                          </p>
                          <p id="apply-cv-hint" className="careers-apply__drop-text">
                            Please wait while we prepare your CV.
                          </p>
                          <p id="apply-cv-types" className="careers-apply__drop-types">
                            PDF, DOC, DOCX, JPG, PNG (max 10MB per file)
                          </p>
                        </div>
                      </>
                    ) : cvPhase === 'ready' && cvFile ? (
                      <>
                        <button
                          type="button"
                          className="careers-apply__drop-change"
                          aria-label="Change file"
                          title="Change file"
                          onClick={onChangeFileClick}
                        >
                          <AppIcon icon="lucide:refresh-cw" size={15} strokeWidth={2.2} />
                        </button>
                        <UploadFolderArt />
                        <div className="careers-apply__drop-copy">
                          <p id="apply-cv-title" className="careers-apply__drop-title">
                            Drop or select file to Upload
                          </p>
                          <p id="apply-cv-hint" className="careers-apply__drop-text">
                            Drop files here or click to{' '}
                            <span className="careers-apply__drop-browse">browse</span>{' '}
                            through your machine.
                          </p>
                          <p id="apply-cv-types" className="careers-apply__drop-types">
                            PDF, DOC, DOCX, JPG, PNG (max 10MB per file)
                          </p>
                          <p
                            className="careers-apply__drop-selected"
                            title={cvFile.name}
                          >
                            {cvFile.name}
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <UploadFolderArt />
                        <div className="careers-apply__drop-copy">
                          <p id="apply-cv-title" className="careers-apply__drop-title">
                            Drop or select file to Upload
                          </p>
                          <p id="apply-cv-hint" className="careers-apply__drop-text">
                            Drop files here or click to{' '}
                            <span className="careers-apply__drop-browse">browse</span>{' '}
                            through your machine.
                          </p>
                          <p id="apply-cv-types" className="careers-apply__drop-types">
                            PDF, DOC, DOCX, JPG, PNG (max 10MB per file)
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    id="apply-cv"
                    className="careers-apply__file-input"
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png"
                    onChange={onFileChange}
                    disabled={cvPhase === 'uploading'}
                  />
                </div>

                <div
                  className={`careers-apply__field careers-apply__field--full careers-apply__field--textarea${
                    form.notes ? ' is-filled' : ''
                  }`}
                >
                  <textarea
                    id="apply-notes"
                    className="careers-apply__input careers-apply__textarea"
                    name="notes"
                    rows={3}
                    placeholder="Tell us more about your career goals, salary expectations, or availability..."
                    value={form.notes}
                    onChange={updateField}
                    data-lenis-prevent
                  />
                  <label className="careers-apply__label" htmlFor="apply-notes">
                    Additional information
                  </label>
                </div>
              </div>

              {status ? (
                <p
                  className={`careers-apply__status${
                    statusError ? ' is-error' : ''
                  }`}
                  role="status"
                  aria-live="polite"
                >
                  {status}
                </p>
              ) : null}

              <div className="careers-apply__actions">
                <button
                  className="careers-apply__submit"
                  type="submit"
                  disabled={submitting || cvPhase === 'uploading'}
                >
                  <span>
                    {submitting ? 'Sending…' : 'Submit Application'}
                  </span>
                  <span className="careers-apply__submit-icon" aria-hidden="true">
                    <span className="careers-apply__submit-arrow">→</span>
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
