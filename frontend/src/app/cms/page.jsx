'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ResponsiveLine } from '@nivo/line'
import { ResponsivePie } from '@nivo/pie'
import AppIcon from '../../components/AppIcon'
import { cmsCanAccessModule, getCmsUser } from '../../cms/lib/cmsAuth'
import cmsAxios from '../../store/api/cmsAxios'

const REFRESH_MS = 60_000

function startOfDay(value) {
  const d = new Date(value)
  d.setHours(0, 0, 0, 0)
  return d
}

function dayLabel(value) {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(value)
}

function dayKey(value) {
  return new Date(value).toISOString().slice(0, 10)
}

function formatDelta(current, previous) {
  const delta = current - previous
  if (delta === 0) return 'No change'
  const sign = delta > 0 ? '+' : ''
  return `${sign}${delta} vs previous day`
}

const MAILBOX_FOLDER_ICONS = {
  inbox: 'lucide:inbox',
  sent: 'lucide:send',
  drafts: 'lucide:file-text',
  archive: 'lucide:archive',
  spam: 'lucide:shield-alert',
  trash: 'lucide:trash-2',
}

function polarPoint(cx, cy, radius, angleDeg) {
  const angle = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  }
}

function donutSegmentPath(cx, cy, outerRadius, innerRadius, startDeg, endDeg) {
  const clampedEnd = endDeg - startDeg >= 360 ? startDeg + 359.99 : endDeg
  const outerStart = polarPoint(cx, cy, outerRadius, startDeg)
  const outerEnd = polarPoint(cx, cy, outerRadius, clampedEnd)
  const innerStart = polarPoint(cx, cy, innerRadius, startDeg)
  const innerEnd = polarPoint(cx, cy, innerRadius, clampedEnd)
  const largeArc = clampedEnd - startDeg > 180 ? 1 : 0
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ')
}

export default function CmsDashboardPage() {
  const router = useRouter()
  const [tick, setTick] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState({
    inboxTotal: 0,
    inboxUnread: 0,
    leadsTotal: 0,
    leadsNew: 0,
    leadsContacted: 0,
    staffCount: 0,
  })
  const [trend, setTrend] = useState([])
  const [leadStatusSeries, setLeadStatusSeries] = useState([])
  const [mailboxSeries, setMailboxSeries] = useState([])
  const [leadHoverTone, setLeadHoverTone] = useState('')

  useEffect(() => {
    function refresh() {
      setTick((value) => value + 1)
    }
    window.addEventListener('cms:auth-expired', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('cms:auth-expired', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const user = useMemo(() => {
    void tick
    return getCmsUser()
  }, [tick])

  const canMailbox = cmsCanAccessModule('mailbox', user)
  const canLeads = cmsCanAccessModule('leads', user)
  const canUsers = cmsCanAccessModule('users', user)

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const [mailResult, leadsResult, usersResult, statusResult] =
        await Promise.allSettled([
          canMailbox
            ? cmsAxios.get('/mailbox/messages', {
              params: { folder: 'inbox', page: 1, limit: 100 },
            })
            : Promise.resolve(null),
          canLeads ? cmsAxios.get('/leads') : Promise.resolve(null),
          canUsers ? cmsAxios.get('/users') : Promise.resolve(null),
          canMailbox
            ? cmsAxios.get('/mailbox/status')
            : Promise.resolve(null),
        ])

      const results = [mailResult, leadsResult, usersResult, statusResult]
      const nonPermissionErrors = results.filter(
        (r) =>
          r.status === 'rejected' &&
          r.reason?.response?.status !== 403 &&
          r.reason?.status !== 403 &&
          !/insufficient permissions/i.test(r.reason?.message || ''),
      )
      if (nonPermissionErrors.length === results.length) {
        throw nonPermissionErrors[0].reason
      }

      const mailRes = mailResult.status === 'fulfilled' ? mailResult.value : null
      const leadsRes =
        leadsResult.status === 'fulfilled' ? leadsResult.value : null
      const usersRes =
        usersResult.status === 'fulfilled' ? usersResult.value : null
      const statusRes =
        statusResult.status === 'fulfilled' ? statusResult.value : null

      const inboxRows = mailRes?.data?.data || []
      const folderCounts = statusRes?.data?.data?.folderCounts || {}
      const inboxTotal = Number(
        folderCounts?.inbox ?? mailRes?.data?.total ?? inboxRows.length ?? 0,
      )
      const inboxUnread = inboxRows.filter((m) => !m.seen).length

      const leads = leadsRes?.data?.data || []
      const leadsTotal = leads.length
      const leadsNew = leads.filter((l) => (l.status || 'new') === 'new').length
      const leadsContacted = leads.filter((l) => l.status === 'contacted').length
      const leadReviewed = leads.filter((l) => l.status === 'reviewed').length
      const leadClosed = leads.filter((l) => l.status === 'closed').length

      const staff = usersRes?.data?.data || []

      setStats({
        inboxTotal,
        inboxUnread,
        leadsTotal,
        leadsNew,
        leadsContacted,
        staffCount: staff.length,
      })
      setLeadStatusSeries([
        { label: 'New', value: leadsNew, tone: 'is-new' },
        { label: 'Reviewed', value: leadReviewed, tone: 'is-reviewed' },
        { label: 'Contacted', value: leadsContacted, tone: 'is-contacted' },
        { label: 'Closed', value: leadClosed, tone: 'is-closed' },
      ])
      setMailboxSeries([
        { label: 'Inbox', value: Number(folderCounts?.inbox || 0) },
        { label: 'Sent', value: Number(folderCounts?.sent || 0) },
        { label: 'Drafts', value: Number(folderCounts?.drafts || 0) },
        { label: 'Archive', value: Number(folderCounts?.archive || 0) },
        { label: 'Spam', value: Number(folderCounts?.spam || 0) },
        { label: 'Trash', value: Number(folderCounts?.trash || 0) },
      ])

      const now = startOfDay(new Date())
      const days = Array.from({ length: 7 }).map((_, index) => {
        const d = new Date(now)
        d.setDate(now.getDate() - (6 - index))
        return d
      })

      const leadByDay = new Map(days.map((d) => [d.getTime(), 0]))
      const mailByDay = new Map(days.map((d) => [d.getTime(), 0]))
      for (const row of leads) {
        const date = row?.createdAt ? startOfDay(row.createdAt).getTime() : null
        if (date != null && leadByDay.has(date)) {
          leadByDay.set(date, (leadByDay.get(date) || 0) + 1)
        }
      }
      for (const row of inboxRows) {
        const date = row?.date ? startOfDay(row.date).getTime() : null
        if (date != null && mailByDay.has(date)) {
          mailByDay.set(date, (mailByDay.get(date) || 0) + 1)
        }
      }

      setTrend(
        days.map((d) => ({
          label: dayLabel(d),
          key: dayKey(d),
          leads: leadByDay.get(d.getTime()) || 0,
          emails: mailByDay.get(d.getTime()) || 0,
        })),
      )
    } catch (err) {
      setError(
        err?.message ||
        'Dashboard data could not be loaded right now. Please try again.',
      )
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    const timer = setInterval(() => load({ silent: true }), REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  const maxTrend = useMemo(() => {
    const values = trend.flatMap((d) => [d.leads, d.emails])
    return Math.max(1, ...values)
  }, [trend])
  const mailboxTotal = useMemo(
    () => mailboxSeries.reduce((sum, row) => sum + row.value, 0),
    [mailboxSeries],
  )
  const trendTotals = useMemo(
    () => ({
      emails: trend.reduce((sum, row) => sum + row.emails, 0),
      leads: trend.reduce((sum, row) => sum + row.leads, 0),
    }),
    [trend],
  )
  const orderedLeadSeries = useMemo(
    () =>
      [
        leadStatusSeries.find((row) => row.label === 'New'),
        leadStatusSeries.find((row) => row.label === 'Reviewed'),
        leadStatusSeries.find((row) => row.label === 'Contacted'),
        leadStatusSeries.find((row) => row.label === 'Closed'),
      ].filter(Boolean),
    [leadStatusSeries],
  )
  const donutSegments = useMemo(() => {
    const total = Math.max(1, stats.leadsTotal)
    let angleCursor = -90
    return orderedLeadSeries.map((row) => {
      const pct = Math.round((row.value / total) * 100)
      const sweep = Math.max(0, (row.value / total) * 360)
      const start = angleCursor
      const end = angleCursor + sweep
      angleCursor = end
      return { ...row, pct, start, end }
    })
  }, [orderedLeadSeries, stats.leadsTotal])
  const activityChart = useMemo(() => {
    const width = 760
    const height = 290
    const margin = { top: 18, right: 20, bottom: 42, left: 46 }
    const innerW = width - margin.left - margin.right
    const innerH = height - margin.top - margin.bottom
    const maxValue = Math.max(1, maxTrend)
    const steps = 5
    const yStep = Math.max(1, Math.ceil(maxValue / steps))
    const yMax = yStep * steps
    const stepX = trend.length > 1 ? innerW / (trend.length - 1) : innerW

    const x = (index) => margin.left + index * stepX
    const y = (value) =>
      margin.top + innerH - (Math.max(0, value) / yMax) * innerH
    const linePath = (seriesKey) =>
      trend
        .map((row, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${y(row[seriesKey])}`)
        .join(' ')

    const emailLine = linePath('emails')
    const leadLine = linePath('leads')
    const emailArea = `${emailLine} L ${x(trend.length - 1)} ${margin.top + innerH
      } L ${x(0)} ${margin.top + innerH} Z`
    const ticks = Array.from({ length: steps + 1 }).map((_, idx) => {
      const value = yStep * idx
      return {
        value,
        y: y(value),
      }
    })
    return {
      width,
      height,
      margin,
      innerH,
      yMax,
      x,
      y,
      ticks,
      emailLine,
      leadLine,
      emailArea,
    }
  }, [maxTrend, trend])

  return (
    <div className="cms-dashboard">
      <section className="cms-panel cms-panel--plain" aria-labelledby="cms-dash-heading">
        <div className="cms-dashboard__head">
          <h2 id="cms-dash-heading" className="cms-panel__title">
            Welcome to Bladefin CMS
          </h2>
        </div>
        <p className="cms-panel__text">
          {user?.roleName
            ? `Signed in as ${user.roleName}. `
            : null}
          Use the sidebar to open only the areas your role can access. Page
          content, catalog, legal, inbox, and media are gated by RBAC
          permissions.
        </p>
        {error ? <p className="cms-home__status is-error">{error}</p> : null}

        <div className="cms-dashboard__cards" aria-label="Live summary">
          {canMailbox ? (
            <div
              className="cms-dashboard__card cms-dashboard__card--inbox"
              aria-busy={loading || undefined}
            >
              <span className="cms-dashboard__card-icon" aria-hidden="true">
                <AppIcon icon="lucide:mail" size={26} />
              </span>
              <p className="cms-dashboard__label">Inbox unread</p>
              {loading ? (
                <div className="cms-dashboard__skel" aria-hidden="true">
                  <span className="cms-dashboard__skel-value" />
                  <span className="cms-dashboard__skel-meta" />
                </div>
              ) : (
                <>
                  <p className="cms-dashboard__value">{stats.inboxUnread}</p>
                  <p className="cms-dashboard__meta">
                    {stats.inboxTotal} total in inbox
                  </p>
                </>
              )}
            </div>
          ) : null}
          {canLeads ? (
            <>
              <div
                className="cms-dashboard__card cms-dashboard__card--new"
                aria-busy={loading || undefined}
              >
                <span className="cms-dashboard__card-icon" aria-hidden="true">
                  <AppIcon icon="lucide:user-plus" size={26} />
                </span>
                <p className="cms-dashboard__label">New leads</p>
                {loading ? (
                  <div className="cms-dashboard__skel" aria-hidden="true">
                    <span className="cms-dashboard__skel-value" />
                    <span className="cms-dashboard__skel-meta" />
                  </div>
                ) : (
                  <>
                    <p className="cms-dashboard__value">{stats.leadsNew}</p>
                    <p className="cms-dashboard__meta">
                      {stats.leadsTotal} total leads
                    </p>
                  </>
                )}
              </div>
              <div
                className="cms-dashboard__card cms-dashboard__card--contacted"
                aria-busy={loading || undefined}
              >
                <span className="cms-dashboard__card-icon" aria-hidden="true">
                  <AppIcon icon="lucide:phone-call" size={26} />
                </span>
                <p className="cms-dashboard__label">Contacted leads</p>
                {loading ? (
                  <div className="cms-dashboard__skel" aria-hidden="true">
                    <span className="cms-dashboard__skel-value" />
                    <span className="cms-dashboard__skel-meta cms-dashboard__skel-meta--short" />
                  </div>
                ) : (
                  <>
                    <p className="cms-dashboard__value">{stats.leadsContacted}</p>
                    <p className="cms-dashboard__meta">Follow-up progress</p>
                  </>
                )}
              </div>
            </>
          ) : null}
          {canUsers ? (
            <div
              className="cms-dashboard__card cms-dashboard__card--staff"
              aria-busy={loading || undefined}
            >
              <span className="cms-dashboard__card-icon" aria-hidden="true">
                <AppIcon icon="lucide:user-cog" size={26} />
              </span>
              <p className="cms-dashboard__label">Staff accounts</p>
              {loading ? (
                <div className="cms-dashboard__skel" aria-hidden="true">
                  <span className="cms-dashboard__skel-value" />
                  <span className="cms-dashboard__skel-meta cms-dashboard__skel-meta--short" />
                </div>
              ) : (
                <>
                  <p className="cms-dashboard__value">{stats.staffCount}</p>
                  <p className="cms-dashboard__meta">
                    Role: {user?.roleName || user?.role || '—'}
                  </p>
                </>
              )}
            </div>
          ) : null}
        </div>
      </section>

      {canMailbox || canLeads ? (
        <section
          className="cms-panel"
          style={{ marginTop: '1rem' }}
          aria-labelledby="cms-trend-heading"
        >
          <h2 id="cms-trend-heading" className="cms-panel__title">
            Live activity (last 7 days)
          </h2>
          <p className="cms-panel__text" style={{ marginBottom: '0.85rem' }}>
            Auto-refreshes every minute from mailbox and leads APIs.
          </p>
          <div className="cms-dashboard__linechart">
            <div className="cms-dashboard__linechart-legend">
              <span>
                <AppIcon icon="lucide:mail" size={14} /> Mailbox
              </span>
              <span>
                <AppIcon icon="lucide:users" size={14} /> Leads
              </span>
            </div>
            <div className="cms-dashboard__nivo-line" style={{ width: '100%', height: 290 }}>
              <ResponsiveLine
                data={[
                  ...(canMailbox
                    ? [
                      {
                        id: 'Mailbox',
                        color: '#3b82f6',
                        data: trend.map((d) => ({ x: d.label, y: d.emails })),
                      },
                    ]
                    : []),
                  ...(canLeads
                    ? [
                      {
                        id: 'Leads',
                        color: '#ff6d4a',
                        data: trend.map((d) => ({ x: d.label, y: d.leads })),
                      },
                    ]
                    : []),
                ]}
                colors={(d) => d.color}
                margin={{ top: 20, right: 24, bottom: 36, left: 40 }}
                xScale={{ type: 'point' }}
                yScale={{ type: 'linear', min: 0, max: 'auto', stacked: false }}
                curve="monotoneX"
                axisTop={null}
                axisRight={null}
                axisBottom={{
                  tickSize: 0,
                  tickPadding: 12,
                }}
                axisLeft={{
                  tickSize: 0,
                  tickPadding: 10,
                  tickValues: 5,
                }}
                enableGridX={true}
                enableGridY={true}
                lineWidth={3}
                pointSize={8}
                pointColor={{ from: 'series.color' }}
                pointBorderWidth={2}
                pointBorderColor="#ffffff"
                useMesh={true}
                tooltip={({ point }) => {
                  const isMailbox = point.seriesId === 'Mailbox'
                  const idx = trend.findIndex((d) => d.label === point.data.x)
                  const prev = idx > 0 ? trend[idx - 1] : { emails: 0, leads: 0 }
                  const val = Number(point.data.y || 0)
                  const total = isMailbox ? trendTotals.emails : trendTotals.leads
                  const pct = total > 0 ? Math.round((val / total) * 100) : 0
                  const delta = formatDelta(
                    val,
                    isMailbox ? prev.emails : prev.leads,
                  )
                  return (
                    <div
                      style={{
                        background: '#ffffff',
                        border: '1px solid rgba(0, 58, 62, 0.14)',
                        borderRadius: '0.6rem',
                        padding: '0.5rem 0.7rem',
                        boxShadow: '0 10px 24px rgba(15, 23, 42, 0.12)',
                        minWidth: '150px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          color: '#0f172a',
                          marginBottom: '0.15rem',
                        }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: point.seriesColor,
                            display: 'inline-block',
                          }}
                        />
                        <span>{`${point.data.xFormatted} • ${point.seriesId}`}</span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                        {`${val} · ${pct}% · ${delta}`}
                      </div>
                    </div>
                  )
                }}
                theme={{
                  axis: {
                    ticks: {
                      text: {
                        fill: '#64748b',
                        fontSize: 12,
                      },
                    },
                  },
                  grid: {
                    line: {
                      stroke: 'rgba(15, 23, 42, 0.08)',
                      strokeDasharray: '3 3',
                    },
                  },
                  tooltip: {
                    container: {
                      borderRadius: '0.65rem',
                      boxShadow: '0 10px 24px rgba(15, 23, 42, 0.1)',
                      fontSize: '0.85rem',
                    },
                  },
                }}
              />
            </div>
          </div>
        </section>
      ) : null}

      {canLeads ? (
        <section
          className="cms-panel"
          style={{ marginTop: '1rem' }}
          aria-labelledby="cms-lead-pipeline-heading"
        >
          <h2 id="cms-lead-pipeline-heading" className="cms-panel__title">
            Lead pipeline
          </h2>
          <p className="cms-panel__text" style={{ marginBottom: '0.85rem' }}>
            Track where leads are sitting right now across statuses.
          </p>
          <div className="cms-dashboard__pipeline">
            <div
              className="cms-dashboard__donut"
              role="img"
              aria-label={`Lead pipeline donut chart with ${stats.leadsTotal} total leads`}
            >
              <div style={{ width: '100%', height: '100%' }}>
                <ResponsivePie
                  data={
                    stats.leadsTotal > 0
                      ? donutSegments
                        .filter((s) => s.value > 0)
                        .map((s) => ({
                          id: s.label,
                          label: s.label,
                          value: s.value,
                          pct: s.pct,
                          tone: s.tone,
                          color:
                            s.tone === 'is-new'
                              ? '#f59e0b'
                              : s.tone === 'is-reviewed'
                                ? '#ff6d4a'
                                : s.tone === 'is-contacted'
                                  ? '#3b82f6'
                                  : '#4d7c0f',
                        }))
                      : [
                        {
                          id: 'No leads',
                          label: 'No leads',
                          value: 1,
                          pct: 0,
                          tone: '',
                          color: 'rgba(15, 23, 42, 0.08)',
                        },
                      ]
                  }
                  colors={(d) => d.data.color}
                  margin={{ top: 8, right: 8, bottom: 8, left: 8 }}
                  innerRadius={0.58}
                  padAngle={stats.leadsTotal > 0 ? 2 : 0}
                  cornerRadius={stats.leadsTotal > 0 ? 4 : 0}
                  activeOuterRadiusOffset={stats.leadsTotal > 0 ? 6 : 0}
                  enableArcLinkLabels={false}
                  enableArcLabels={false}
                  isInteractive={stats.leadsTotal > 0}
                  onMouseEnter={(datum) => {
                    if (datum?.data?.tone) setLeadHoverTone(datum.data.tone)
                  }}
                  onMouseLeave={() => setLeadHoverTone('')}
                  onClick={(datum) => {
                    if (stats.leadsTotal > 0) {
                      router.push(
                        `/cms/leads?status=${encodeURIComponent(
                          String(datum.id).toLowerCase(),
                        )}`,
                      )
                    }
                  }}
                  tooltip={({ datum }) => (
                    <div
                      style={{
                        background: '#ffffff',
                        border: '1px solid rgba(0, 58, 62, 0.14)',
                        borderRadius: '0.6rem',
                        padding: '0.5rem 0.7rem',
                        boxShadow: '0 10px 24px rgba(15, 23, 42, 0.12)',
                        minWidth: '130px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          color: '#0f172a',
                          marginBottom: '0.15rem',
                        }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: datum.color,
                            display: 'inline-block',
                          }}
                        />
                        <span>{datum.label}</span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                        {`${datum.value} leads · ${datum.data.pct}%`}
                      </div>
                    </div>
                  )}
                />
              </div>
              <div className="cms-dashboard__donut-center">
                <span>Total Leads</span>
                <strong>{stats.leadsTotal}</strong>
              </div>
            </div>
            <div className="cms-dashboard__donut-legend">
              {donutSegments.map((row, index) => {
                return (
                  <button
                    key={row.label}
                    type="button"
                    className={`cms-dashboard__donut-legend-item ${row.tone}${leadHoverTone === row.tone ? ' is-active' : ''
                      }`}
                    onClick={() =>
                      router.push(
                        `/cms/leads?status=${encodeURIComponent(
                          row.label.toLowerCase(),
                        )}`,
                      )
                    }
                    onMouseEnter={() => {
                      setLeadHoverTone(row.tone)
                    }}
                    onMouseLeave={() => {
                      setLeadHoverTone('')
                    }}
                    style={{
                      '--bar-delay': `${40 + index * 60}ms`,
                    }}
                    aria-label={`${row.label}: ${row.value} leads`}
                  >
                    <span className="cms-dashboard__donut-legend-line">
                      <span className={`cms-dashboard__donut-dot ${row.tone}`} />
                      <span className="cms-dashboard__donut-legend-label">
                        {row.label}
                      </span>
                      <span className="cms-dashboard__donut-legend-value">
                        {row.pct}%
                      </span>
                    </span>
                    <span className="cms-dashboard__donut-legend-nav" aria-hidden="true">
                      <AppIcon icon="lucide:arrow-up-right" size={14} />
                    </span>
                    <span className="cms-dashboard__tip">
                      <strong>
                        {row.label}: {row.value}
                      </strong>
                      <span>{row.pct}% of all leads</span>
                      <em>Open Leads ({row.label})</em>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>
      ) : null}

      {canMailbox ? (
        <section
          className="cms-panel"
          style={{ marginTop: '1rem' }}
          aria-labelledby="cms-mailbox-distribution-heading"
        >
          <h2 id="cms-mailbox-distribution-heading" className="cms-panel__title">
            Mailbox distribution
          </h2>
          <p className="cms-panel__text" style={{ marginBottom: '0.85rem' }}>
            Message counts by folder, updated from live mailbox status.
          </p>
          <div className="cms-dashboard__folder-grid">
            {mailboxSeries.map((row) => {
              const folderKey = String(row.label || '').toLowerCase()
              const pct =
                mailboxTotal > 0
                  ? Math.round((row.value / mailboxTotal) * 100)
                  : 0
              return (
                <button
                  key={row.label}
                  type="button"
                  className={`cms-dashboard__folder-card cms-dashboard__folder-card--${folderKey}`}
                  onClick={() =>
                    router.push(
                      `/cms/inbox?folder=${encodeURIComponent(
                        folderKey,
                      )}`,
                    )
                  }
                  style={{ '--bar-delay': `${20 + Math.max(0, pct)}ms` }}
                >
                  <span className="cms-dashboard__folder-icon" aria-hidden="true">
                    <AppIcon
                      icon={MAILBOX_FOLDER_ICONS[folderKey] || 'lucide:mail'}
                      size={15}
                    />
                  </span>
                  <p className="cms-dashboard__folder-label">{row.label}</p>
                  <p className="cms-dashboard__folder-value">
                    {row.value}
                  </p>
                  <p className="cms-dashboard__folder-meta">{pct}% of mailbox</p>
                </button>
              )
            })}
          </div>
        </section>
      ) : null}
    </div>
  )
}
