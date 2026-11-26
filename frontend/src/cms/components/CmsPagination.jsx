'use client'

import AppIcon from '../../components/AppIcon'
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

/**
 * Shared table-style pagination used across CMS lists.
 */
export default function CmsPagination({
  page = 1,
  totalPages = 1,
  total = 0,
  limit = 12,
  rangeStart = 0,
  rangeEnd = 0,
  pageSizeOptions = [12, 24, 48],
  itemLabel = 'items',
  disabled = false,
  onPageChange,
  onLimitChange,
}) {
  if (!total) return null

  const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages))
  const pages = buildPageList(safePage, totalPages)

  return (
    <div className="cms-pagination" aria-label="Pagination">
      <p className="cms-pagination__meta">
        Showing {rangeStart}–{rangeEnd} of {total} {itemLabel}
      </p>

      <label className="cms-pagination__size">
        <select
          className="cms-pagination__size-select"
          value={limit}
          disabled={disabled}
          onChange={(e) => onLimitChange?.(Number(e.target.value) || limit)}
          aria-label="Items per page"
        >
          {pageSizeOptions.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <span>per page</span>
      </label>

      <div className="cms-pagination__nav" role="navigation">
        <button
          type="button"
          className="cms-pagination__btn"
          aria-label="First page"
          disabled={disabled || safePage <= 1}
          onClick={() => onPageChange?.(1)}
        >
          <AppIcon icon="lucide:chevrons-left" size={15} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className="cms-pagination__btn"
          aria-label="Previous page"
          disabled={disabled || safePage <= 1}
          onClick={() => onPageChange?.(safePage - 1)}
        >
          <AppIcon icon="lucide:chevron-left" size={15} strokeWidth={1.75} />
        </button>

        {pages.map((n, index) => {
          const prev = pages[index - 1]
          const showGap = prev != null && n - prev > 1
          return (
            <span key={n} className="cms-pagination__page-wrap">
              {showGap ? <span className="cms-pagination__ellipsis">…</span> : null}
              <button
                type="button"
                className={`cms-pagination__btn cms-pagination__page${
                  n === safePage ? ' is-active' : ''
                }`}
                aria-label={`Page ${n}`}
                aria-current={n === safePage ? 'page' : undefined}
                disabled={disabled}
                onClick={() => onPageChange?.(n)}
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
          onClick={() => onPageChange?.(safePage + 1)}
        >
          <AppIcon icon="lucide:chevron-right" size={15} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className="cms-pagination__btn"
          aria-label="Last page"
          disabled={disabled || safePage >= totalPages}
          onClick={() => onPageChange?.(totalPages)}
        >
          <AppIcon icon="lucide:chevrons-right" size={15} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  )
}
