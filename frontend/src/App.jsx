import React from 'react'
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { Activity, BarChart3, Bell, Database, Home, Settings } from 'lucide-react'
import HomePage from './pages/HomePage'
import Dashboard from './pages/Dashboard'
import Analytics from './pages/Analytics'
import Storage from './pages/LocalSessions'
import Alerts from './pages/AlertCenter'
import SettingsPage from './pages/DetectionSettings'
import { AppProvider } from './context/AppContext'

const links = [['/', 'Monitor', Home], ['/dashboard', 'Dashboard', BarChart3], ['/analytics', 'Analytics', Activity], ['/storage', 'Sessions', Database], ['/alerts', 'Alerts', Bell], ['/settings', 'Settings', Settings]]
export default function App() {
  return <AppProvider><BrowserRouter><div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="border-b bg-white"><div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:justify-between"><div><div className="text-xl font-bold text-indigo-700">BlinkSense</div><div className="text-xs text-slate-500">Driver attention monitor</div></div><nav className="flex flex-wrap gap-1">{links.map(([to, label, Icon]) => <NavLink end={to === '/'} key={to} to={to} className={({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-indigo-50 font-semibold text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`}><Icon size={16}/>{label}</NavLink>)}</nav></div></header>
    <Routes><Route path="/" element={<HomePage/>}/><Route path="/dashboard" element={<Dashboard/>}/><Route path="/analytics" element={<Analytics/>}/><Route path="/storage" element={<Storage/>}/><Route path="/alerts" element={<Alerts/>}/><Route path="/settings" element={<SettingsPage/>}/></Routes>
  </div></BrowserRouter></AppProvider>
}
