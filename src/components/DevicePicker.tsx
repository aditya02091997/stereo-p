import { useEffect, useRef } from 'react'
import type { Player } from '../usePlayer'
import { deviceIcon, Icon } from './Icon'

export function DevicePicker({ player, onSignOut }: { player: Player; onSignOut: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { pickerOpen, devices, loadDevices } = player

  useEffect(() => {
    if (pickerOpen) dialog.current?.showModal()
    else dialog.current?.close()
  }, [pickerOpen])

  // Opening the Spotify app and coming back should be enough to see the phone.
  useEffect(() => {
    if (!pickerOpen) return
    const look = () => {
      if (!document.hidden) void loadDevices()
    }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [pickerOpen, loadDevices])

  return (
    <dialog ref={dialog} onClose={player.closePicker} aria-labelledby="picker-title">
      <header>
        <h2 id="picker-title">Where should it play?</h2>
        <button className="plain" onClick={player.closePicker} aria-label="Close"><Icon name="close" /></button>
      </header>

      {devices === null && <p>Looking for devices…</p>}
      {devices && devices.length > 0 && (
        <ul>
          {devices.map((device, index) => (
            <li key={device.id ?? index}>
              <button onClick={() => void player.chooseDevice(device)} disabled={!device.id || device.is_restricted}>
                <Icon name={deviceIcon(device.type)} />
                <span>{device.name}</span>
                {device.is_active && <small>In use</small>}
                {device.is_restricted && <small>Can’t be controlled</small>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p>
        {devices?.length === 0 ? 'No devices found. ' : 'Don’t see your phone? '}
        Open Spotify on your phone, play any song for a second, then come back here.
      </p>
      <div className="actions">
        <a className="primary" href="https://open.spotify.com" target="_blank" rel="noreferrer">Open Spotify</a>
        <button className="secondary" onClick={() => void loadDevices()}>Look again</button>
      </div>
      <button className="link" onClick={onSignOut}>Disconnect Spotify</button>
    </dialog>
  )
}
