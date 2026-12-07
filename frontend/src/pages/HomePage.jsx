import React, { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Camera, CameraOff, Play, Square } from 'lucide-react'
import { useApp } from '../context/AppContext'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
const WS = API.replace(/^http/, 'ws')
export default function HomePage() {
  const { addAlert, settings, metrics, onMetric, active, setActive, finishSession } = useApp()
  const [cameraError, setCameraError] = useState('')
  const [connecting, setConnecting] = useState(false)
  const videoRef = useRef(null), canvasRef = useRef(null), streamRef = useRef(null), socketRef = useRef(null), timerRef = useRef(null), sessionRef = useRef(null)
  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); socketRef.current?.close(); streamRef.current?.getTracks().forEach(track => track.stop()) }, [])
  const begin = async () => {
    if (active || connecting) return
    setConnecting(true); setCameraError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false })
      streamRef.current = stream
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play() }
      const socket = new WebSocket(`${WS}/ws`); socket.binaryType = 'arraybuffer'; socketRef.current = socket
      socket.onopen = () => {
        const start = Date.now(); sessionRef.current = { id: crypto.randomUUID?.() || start, startedAt: new Date(start).toISOString(), blinks: 0, alerts: 0, ear: 0, samples: 0 }
        socket.send(JSON.stringify(settings)); setActive(true); setConnecting(false)
        timerRef.current = setInterval(() => {
          const video = videoRef.current, canvas = canvasRef.current
          if (!video || !canvas || video.readyState < 2 || socket.readyState !== WebSocket.OPEN) return
          canvas.width = video.videoWidth; canvas.height = video.videoHeight
          canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
          canvas.toBlob(blob => blob?.arrayBuffer().then(buffer => socket.readyState === WebSocket.OPEN && socket.send(buffer)), 'image/jpeg', .72)
        }, 100)
      }
      socket.onmessage = event => {
        const data = JSON.parse(event.data)
        if (data.type === 'error') { setCameraError(data.message); return }
        if (data.type !== 'metrics') return
        onMetric(data)
        if (sessionRef.current) { sessionRef.current.blinks = data.total_blinks || 0; if (data.face_detected && Number.isFinite(data.ear)) { sessionRef.current.ear += data.ear; sessionRef.current.samples++ } }
        if (data.drowsy_event) {
          if (sessionRef.current) sessionRef.current.alerts++
          addAlert({ type: 'Drowsiness', message: `Eyes continuously closed for ${data.closure_duration.toFixed(1)} seconds`, duration: data.closure_duration, severity: 'high' })
          if (settings.alertSound) {
            try { const ctx = new (window.AudioContext || window.webkitAudioContext)(), osc = ctx.createOscillator(), gain = ctx.createGain(); osc.frequency.value = 880; gain.gain.value = settings.alertVolume; osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.8) } catch { /* Browser audio may require prior user interaction. */ }
          }
        }
      }
      socket.onerror = () => setCameraError('Could not connect to the detection service. Check that the backend is running.')
      socket.onclose = () => { setActive(false); setConnecting(false); if (timerRef.current) clearInterval(timerRef.current); streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null }
    } catch (error) {
      streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null
      setCameraError(error.name === 'NotAllowedError' ? 'Camera permission was denied. Allow camera access and try again.' : error.message || 'Camera could not be started.')
      setConnecting(false)
    }
  }
  const stop = () => {
    if (timerRef.current) clearInterval(timerRef.current); timerRef.current = null
    if (socketRef.current?.readyState === WebSocket.OPEN) socketRef.current.send('stop')
    if (socketRef.current && socketRef.current.readyState < WebSocket.CLOSING) socketRef.current.close()
    socketRef.current = null; streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null
    if (sessionRef.current) { const s = sessionRef.current; finishSession({ id: s.id, startedAt: s.startedAt, endedAt: new Date().toISOString(), durationSeconds: (Date.now() - Date.parse(s.startedAt)) / 1000, blinks: s.blinks, alerts: s.alerts, avgEar: s.samples ? s.ear / s.samples : 0 }); sessionRef.current = null }
    setActive(false); setConnecting(false)
  }
  const status = !active ? 'Stopped' : !metrics?.face_detected ? 'Face unavailable' : metrics.is_drowsy ? 'Drowsy' : metrics.eyes_closed ? 'Eyes closed' : 'Awake'
  return <main className="mx-auto max-w-6xl p-5 md:p-8"><div className="mb-6"><p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Live monitor</p><h1 className="mt-1 text-3xl font-bold">Stay alert on every drive</h1><p className="mt-2 text-slate-600">Camera frames are processed locally by the connected BlinkSense backend.</p></div>
    <section className="grid gap-5 lg:grid-cols-[1.5fr_1fr]"><div className="overflow-hidden rounded-2xl bg-slate-950 shadow"><div className="relative aspect-video"><video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" style={{ transform: 'scaleX(-1)' }}/><canvas ref={canvasRef} className="hidden"/>{settings.visualAlerts && metrics?.face_detected && <svg viewBox="0 0 1 1" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" style={{ transform: 'scaleX(-1)' }}>{[33,160,158,133,153,144,362,385,387,263,373,380].map(i => { const p = metrics.landmarks?.[i]; return p ? <circle key={i} cx={p.x} cy={p.y} r="0.006" fill="#34d399" stroke="white" strokeWidth="0.002"/> : null })}</svg>}{settings.visualAlerts && active && metrics?.is_drowsy && <div className="absolute inset-0 flex items-center justify-center bg-red-950/65"><div className="rounded-xl bg-red-600 px-8 py-5 text-2xl font-black text-white"><AlertTriangle className="mr-2 inline"/>DROWSINESS ALERT</div></div>}{!active && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-400"><CameraOff size={40}/><span>Camera is off</span></div>}<div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/60 px-3 py-2 text-sm text-white"><Camera size={15}/>{active ? 'Camera live' : 'Camera stopped'}</div></div>
      <div className="flex gap-3 p-4"><button onClick={begin} disabled={active || connecting} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white disabled:opacity-50"><Play size={17}/>{connecting ? 'Connecting…' : 'Start detection'}</button><button onClick={stop} disabled={!active && !connecting} className="flex items-center gap-2 rounded-lg border px-5 py-3 font-semibold text-white disabled:opacity-40"><Square size={16}/>Stop detection</button></div>{cameraError && <p role="alert" className="px-4 pb-4 text-sm text-red-300">{cameraError}</p>}</div>
      <div className="grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-1"><Metric label="Driver status" value={status} tone={metrics?.is_drowsy ? 'text-red-600' : 'text-emerald-700'}/><Metric label="Average EAR" value={metrics?.face_detected && Number.isFinite(metrics.ear) ? metrics.ear.toFixed(3) : '—'}/><Metric label="Left / right EAR" value={metrics?.face_detected ? `${metrics.left_ear.toFixed(3)} / ${metrics.right_ear.toFixed(3)}` : '—'}/><Metric label="Eye closure" value={metrics?.face_detected ? `${(metrics.closure_duration || 0).toFixed(1)} s` : '—'}/><Metric label="Blink count" value={metrics?.total_blinks ?? 0}/><Metric label="Threshold" value={`${settings.closureDuration}s · EAR ${settings.earThreshold}`}/></div></section>
    <p className="mt-5 text-sm text-slate-500">A closure alert triggers after more than {settings.closureDuration} seconds. Keep your eyes open and pull over safely if you feel tired.</p>
  </main>
}
function Metric({ label, value, tone = 'text-slate-900' }) { return <div className="rounded-xl border bg-white p-5 shadow-sm"><div className="text-sm text-slate-500">{label}</div><div className={`mt-2 text-2xl font-bold ${tone}`}>{value}</div></div> }
