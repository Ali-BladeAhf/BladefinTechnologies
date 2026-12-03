'use client'

import AppIcon from '../../components/AppIcon'
import FormSelect from './FormSelect'
import { scrollCmsToTop } from '../utils/cmsScroll'
import '../styles/CmsPagination.css'

function buildPageList(page, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  const pages = new Set([1, totalPages, page - 1, page, page + 1])
  return Array.from(pages)
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b)
}

/** Standard CMS per-page sizes — keep the same across the dashboard. */
export const CMS_PAGE_SIZE_OPTIONS = [10, 20, 50, 100]

/**
 * Shared table-style pagination used across CMS lists.
 */
export default function CmsPagination({
  page = 1,
  totalPages = 1,
  total = 0,
  limit = 10,
  rangeStart = 0,
  rangeEnd = 0,
  pageSizeOptions = CMS_PAGE_SIZE_OPTIONS,
  itemLabel = 'items',
  disabled = false,
  onPageChange,
  onLimitChange,
  scrollOnChange = true,
}) {
  if (!total) return null

  const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages))
  const pages = buildPageList(safePage, totalPages)
  const sizeOptions = pageSizeOptions.map((size) => ({
    value: String(size),
    label: String(size),
  }))

  function changePage(next) {
    if (next === safePage) return
    onPageChange?.(next)
    if (scrollOnChange) scrollCmsToTop()
  }

  function changeLimit(next) {
    onLimitChange?.(Number(next) || limit)
    if (scrollOnChange) scrollCmsToTop()
  }

  return (
    <div className="cms-pagination" aria-label="Pagination">
      <p className="cms-pagination__meta">
        Showing {rangeStart}–{rangeEnd} of {total} {itemLabel}
      </p>

      <div className="cms-pagination__size">
        <FormSelect
          label="Per page"
          value={String(limit)}
          options={sizeOptions}
          getOptionLabel={(option) => option.label}
          getOptionValue={(option) => option.value}
          onChange={(next) => {
            if (disabled) return
            changeLimit(next)
          }}
          preferDropUp
          fieldClassName="cms-pagination__size-field"
        />
        <span className="cms-pagination__size-label">per page</span>
      </div>

      <div className="cms-pagination__nav" role="navigation">
        <button
          type="button"
          className="cms-pagination__btn"
          aria-label="First page"
          disabled={disabled || safePage <= 1}
          onClick={() => changePage(1)}
        >
          <AppIcon icon="lucide:chevrons-left" size={15} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className="cms-pagination__btn"
          aria-label="Previous page"
          disabled={disabled || safePage <= 1}
          onClick={() => changePage(safePage - 1)}
        >
          <AppIcon icon="lucide:chevron-left" size={15} strokeWidth={1.75} />
        </button>

        {pages.map((n, index) => {
          const prev = pages[index - 1]
          const showGap = prev != null && n - prev > 1
          return (
            <span key={n} className="cms-pagination__page-wrap">
              {showGap ? (
                <span className="cms-pagination__ellipsis">…</span>
              ) : null}
              <button
                type="button"
                className={`cms-pagination__btn cms-pagination__page${
                  n === safePage ? ' is-active' : ''
                }`}
                aria-label={`Page ${n}`}
                aria-current={n === safePage ? 'page' : undefined}
                disabled={disabled}
                onClick={() => changePage(n)}
              >
                {n}
              </button>
            </span>
          )
        })}

        <button
          type="button"
          className="cms-pagination__btn"
          aria-label="Next page"
          disabled={disabled || safePage >= totalPages}
          onClick={() => changePage(safePage + 1)}
        >
          <AppIcon icon="lucide:chevron-right" size={15} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className="cms-pagination__btn"
          aria-label="Last page"
          disabled={disabled || safePage >= totalPages}
          onClick={() => changePage(totalPages)}
        >
          <AppIcon icon="lucide:chevrons-right" size={15} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  )
}
