import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'

const Context = createContext(null)
const read = (key, fallback) => { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback } catch { return fallback } }
const defaults = { earThreshold: 0.25, closureDuration: 3, alertSound: true, visualAlerts: true, alertVolume: 0.7 }

export function AppProvider({ children }) {
  const [alerts, setAlerts] = useState(() => read('blinksense-alerts', []))
  const [sessions, setSessions] = useState(() => read('blinksense-sessions', []))
  const [settings, setSettings] = useState(() => ({ ...defaults, ...read('blinksense-settings', {}) }))
  const [metrics, setMetrics] = useState(null)
  const [history, setHistory] = useState([])
  const [active, setActive] = useState(false)
  const addAlert = useCallback(alert => setAlerts(old => { const next = [{ id: crypto.randomUUID?.() || Date.now(), timestamp: new Date().toISOString(), acknowledged: false, ...alert }, ...old]; localStorage.setItem('blinksense-alerts', JSON.stringify(next)); return next }), [])
  const clearAlerts = useCallback(() => { localStorage.removeItem('blinksense-alerts'); setAlerts([]) }, [])
  const acknowledgeAlert = useCallback(id => setAlerts(old => { const next = old.map(a => a.id === id ? { ...a, acknowledged: true } : a); localStorage.setItem('blinksense-alerts', JSON.stringify(next)); return next }), [])
  const updateSettings = useCallback(value => setSettings(old => { const next = { ...old, ...value }; localStorage.setItem('blinksense-settings', JSON.stringify(next)); return next }), [])
  const onMetric = useCallback(data => { setMetrics(data); if (data.face_detected && Number.isFinite(data.ear)) setHistory(old => [...old.slice(-119), { timestamp: data.timestamp, ear: data.ear, eyes_closed: data.eyes_closed, closure_duration: data.closure_duration, total_blinks: data.total_blinks }]) }, [])
  const finishSession = useCallback(summary => setSessions(old => { const next = [summary, ...old]; localStorage.setItem('blinksense-sessions', JSON.stringify(next)); return next }), [])
  const clearSessions = useCallback(() => { localStorage.removeItem('blinksense-sessions'); setSessions([]) }, [])
  const value = useMemo(() => ({ alerts, sessions, settings, metrics, history, active, setActive, addAlert, clearAlerts, acknowledgeAlert, updateSettings, onMetric, finishSession, clearSessions }), [alerts, sessions, settings, metrics, history, active, addAlert, clearAlerts, acknowledgeAlert, updateSettings, onMetric, finishSession, clearSessions])
  return <Context.Provider value={value}>{children}</Context.Provider>
}
export const useApp = () => useContext(Context)
