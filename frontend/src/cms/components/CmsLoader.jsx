'use client'

import '../styles/CmsLoader.css'

/**
 * From Uiverse.io by satyamchaudharydev - https://uiverse.io/satyamchaudharydev/red-cow-21
 * MIT License, Copyright (c) satyamchaudharydev (satyam)
 */
function CmsScreenBar({ className = '' }) {
  return (
    <span
      className={`cms-screen-bar${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    />
