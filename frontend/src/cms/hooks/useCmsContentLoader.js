'use client'

import { useEffect, useRef, useState } from 'react'

/** Content-area loader: wait for API, and always show for at least this long. */
export const CMS_CONTENT_LOADER_MS = 5000

/**
 * Shared CMS content loader for dashboard pages.
 * Keeps header/tabs visible; loader only fills the panel below.
 * Page load / sidebar navigation: holds until server responds AND at least 5s
 * (Hero is the default tab, so this is the hero-panel loader on entry).
 * Tab switch: shows the same 5s content-area loader.
 */
