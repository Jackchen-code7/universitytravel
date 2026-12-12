import React, { useEffect, useRef, useState } from 'react'
import { CircleHelp, Globe2, History, Map, Star, X } from 'lucide-react'

export function Art({ icon, hue, className = '' }) {
  return <span
    aria-hidden="true"
    className={'art ' + icon + ' ' + className}
    style={hue ? { filter: 'hue-rotate(' + hue + 'deg)' } : undefined}
  />
}

export function Menu({ label, trigger, className = '', children, disabled = false }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const button = useRef(null)
  useEffect(() => {
    if (!open) return
    function outside(event) {
      if (!root.current.contains(event.target)) setOpen(false)
    }
    function escape(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        button.current.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return <div className={'menu ' + className} ref={root}>
    <button aria-label={label} ref={button} aria-expanded={open} disabled={disabled}
      className="menu-trigger" onClick={() => setOpen(!open)}>
      {trigger}
    </button>
    {open && <div className="menu-options glass">{children(() => setOpen(false))}</div>}
  </div>
}

export function Modal({ title, onClose, children, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className={'modal ' + className} aria-label={title}
    onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="modal-inside">
      <div className="section-head">
        <h2>{title}</h2>
        <button className="icon-btn" aria-label="关闭" onClick={onClose}><X size={21}/></button>
      </div>
      {children}
    </div>
  </dialog>
}

function Clock() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  return <div className="clock">
    <Globe2 size={16}/> 地球时间
    <time>{time.toLocaleTimeString('zh-CN', { hour12: false })}</time>
  </div>
}

export function Header({ openModal, resetMap, active }) {
  return <header className="app-header">
    <button className="brand" aria-label="星途首页" onClick={resetMap}>
      <img src={import.meta.env.BASE_URL + 'staride.svg'} alt=""/>
      <b>星途</b><i>StarRide</i>
    </button>
    <nav>
      <button onClick={resetMap} aria-current="page"><Map/>星际地图</button>
      <button onClick={() => openModal('history')}><History/>我的行程{active && <i className="live-dot"/>}</button>
      <button onClick={() => openModal('favorites')}><Star/>我的收藏</button>
    </nav>
    <div className="header-actions">
      <Clock/>
      <button className="icon-btn" aria-label="使用帮助" title="使用帮助" onClick={() => openModal('help')}>
        <CircleHelp size={21}/>
      </button>
      <button className="avatar" aria-label="个人中心" onClick={() => openModal('profile')}>
        <Art icon="traveler"/>
      </button>
    </div>
  </header>
}
