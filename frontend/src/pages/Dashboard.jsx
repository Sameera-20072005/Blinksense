import React from 'react'
import { useApp } from '../context/AppContext'
export default function Dashboard() {
  const { alerts, sessions, history, metrics, active } = useApp()
  const avg = history.length ? history.reduce((sum, x) => sum + x.ear, 0) / history.length : 0
  const closed = history.filter(x => x.eyes_closed).length
  const perclos = history.length ? closed / history.length * 100 : 0
  const blinks = metrics?.total_blinks || 0
  return <main className="mx-auto max-w-7xl p-6"><h1 className="mb-6 text-3xl font-bold">Dashboard</h1><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[["Detection sessions", sessions.length], ["Blinks this session", blinks], ["Average EAR", avg.toFixed(3)], ["PERCLOS", `${perclos.toFixed(1)}%`], ["Drowsiness alerts", alerts.length], ["Driver status", active ? metrics?.is_drowsy ? 'Drowsy' : 'Monitoring' : 'Stopped'], ["Recent closure", `${(metrics?.closure_duration || 0).toFixed(1)}s`], ["Recent session", sessions[0] ? `${Math.round(sessions[0].durationSeconds)}s` : '—']].map(([label, value]) => <div key={label} className="rounded-xl border bg-white p-5 shadow-sm"><div className="text-sm text-slate-500">{label}</div><div className="mt-2 text-2xl font-bold">{value}</div></div>)}</div><section className="mt-6 rounded-xl border bg-white p-5"><h2 className="mb-4 text-lg font-semibold">Recent activity</h2>{alerts.slice(0, 6).map(a => <div key={a.id} className="flex justify-between border-t py-3"><span>{a.message}</span><time className="text-sm text-slate-500">{new Date(a.timestamp).toLocaleString()}</time></div>)}{!alerts.length && <p className="text-slate-500">No alerts recorded.</p>}</section></main>
}
