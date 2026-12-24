import { useEffect } from 'react'
import { Icon, Quiet, Sheet } from '../parts'
import { deviceIcon } from '../players/PlayerScreen'
import type { Player } from '../usePlayer'
import { SPOTIFY } from './Moments'

const KINDS: Record<string, string> = { smartphone: 'Phone', computer: 'Computer', tablet: 'Tablet', speaker: 'Speaker', tv: 'TV' }

export function DeviceSheet({ player, onDisconnect }: { player: Player; onDisconnect: () => void }) {
  const { devices, loadDevices } = player
  // Opening the Spotify app and coming back should be enough to see the phone.
  useEffect(() => {
    const look = () => {
      if (!document.hidden) void loadDevices()
    }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [loadDevices])

  return (
    <Sheet title="Where should it play?" onClose={player.closePicker}>
      <p className="q">Devices with Spotify open show up here.</p>
      {player.error && <p role="alert">{player.error}</p>}
      {devices === null && <p role="status">Looking for devices…</p>}
      {devices?.length === 0 && <p>No devices found. Open Spotify on your phone, then look again.</p>}
      {devices?.map((device, i) => (
        <button type="button" className="dv" key={device.id ?? i} onClick={() => void player.chooseDevice(device)} disabled={!device.id || device.is_restricted} aria-pressed={device.is_active}>
          <Icon name={deviceIcon(device.type)} size={28} />
          <span className="m">{device.name}<span>{device.is_restricted ? 'Can’t be controlled' : (KINDS[device.type.toLowerCase()] ?? device.type)}</span></span>
          {device.is_active && <Icon name="check" />}
        </button>
      ))}
      <div className="half">
        <a className="txt" href={SPOTIFY} target="_blank" rel="noreferrer">Open Spotify</a>
        <Quiet onClick={() => void loadDevices()}>Look again</Quiet>
      </div>
      <Quiet onClick={onDisconnect}>Disconnect Spotify</Quiet>
    </Sheet>
  )
}
