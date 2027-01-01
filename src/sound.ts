/**
 * WEND Atlas soundscape. The score and regional ambiences were made specifically
 * for WEND using ElevenLabs on a paid plan. This is a playback-only integration;
 * no service credentials, SDKs, remote generation or standalone audio library.
 */
export type AtlasRegion = 'sea' | 'forest' | 'plains' | 'mountain' | 'city'
type AudioTrack = 'music' | AtlasRegion
type TrackRecord = { offset: number; length: number; seconds: number }
type Pack = { bytes: ArrayBuffer; push: number; tracks: Record<AudioTrack, TrackRecord> }
const regions: AtlasRegion[] = ['sea', 'forest', 'plains', 'mountain', 'city']
const trackList: AudioTrack[] = ['music', ...regions]
const clamp = (n: number): number => Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0
const BYTES_URL = import.meta.env.BASE_URL + 'audio/soundscape.bin'

// A denied autoplay request or a stalled network must never leave the mixer
// permanently disabled. Retry is possible on the next explicit gesture.
function within<T>(promise: Promise<T>, millis: number, message: string): Promise<T> {
  let timer = 0
  return Promise.race([promise, new Promise<never>((_, reject) => { timer = window.setTimeout(() => reject(new Error(message)), millis) })])
    .finally(() => window.clearTimeout(timer))
}
async function resumeContext(ac: AudioContext) {
  if (ac.state !== 'running') await within(ac.resume(), 7000, 'Audio playback needs a fresh user gesture')
  if (ac.state !== 'running') throw new Error('Audio context did not enter the running state')
}

export function createAtlasAudio(onError?: (error: unknown) => void, onRecovered?: () => void) {
  let ctx: AudioContext | undefined
  let master: GainNode | undefined
  let limiter: DynamicsCompressorNode | undefined
  let packet: Promise<Pack> | undefined
  const buffers = new Map<AudioTrack, Promise<AudioBuffer>>()
  const pending = new Map<AudioTrack, Promise<void>>()
  const active = new Map<AudioTrack, { source: AudioBufferSourceNode, gain: GainNode }>()
  let enabled = false, alive = true, volume = .65, music = true, nature = true, musicVolume = 1, natureVolume = 1
  let selected: AtlasRegion = 'plains', audibleRegion: AtlasRegion | undefined, intensity = .28
  let suspending: number | undefined

  const loadPack = () => packet ??= (async () => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 30000)
    let bytes: ArrayBuffer
    try {
      const res = await fetch(BYTES_URL, { cache: 'force-cache', signal: controller.signal })
      if (!res.ok) throw new Error('Atlas audio asset is not available: ' + res.status)
      bytes = await res.arrayBuffer()
    } finally { window.clearTimeout(timer) }
    const dv = new DataView(bytes)
    if (bytes.byteLength < 16 || new TextDecoder().decode(bytes.slice(0, 4)) !== 'WAT1')
      throw new Error('Invalid atlas audio asset')
    const headerLength = dv.getUint32(4, true), push = 8 + headerLength
    if (push >= bytes.byteLength) throw new Error('Truncated atlas audio asset')
    const meta = JSON.parse(new TextDecoder().decode(bytes.slice(8, push))) as { tracks: Record<AudioTrack, TrackRecord> }
    for (const id of trackList) {
      const part = meta.tracks[id]
      if (!part || !Number.isInteger(part.offset) || !Number.isInteger(part.length) || part.offset < 0 || part.length <= 0 || push + part.offset + part.length > bytes.byteLength)
        throw new Error('Invalid atlas soundscape entry')
    }
    return { bytes, push, tracks: meta.tracks }
  })()
  const fade = (node: GainNode | undefined, value: number, timeConstant = .45) => {
    if (!node || !ctx || ctx.state === 'closed') return
    const now = ctx.currentTime
    node.gain.cancelScheduledValues(now)
    node.gain.setTargetAtTime(value, now, timeConstant)
  }
  const allRequiredReady = () => (!music || active.has('music')) && (!nature || active.has(selected))
  const reportHealthy = () => {
    if (enabled && ctx?.state === 'running' && allRequiredReady()) onRecovered?.()
  }
  const reportTrackError = (id: AudioTrack, error: unknown) => {
    if (enabled && (id === 'music' ? music : nature && id === selected)) onError?.(error)
  }
  const apply = () => {
    // Retain the current ambience while the next biome decodes. Starting
    // its live buffer triggers the ordinary crossfade; a slow or failed
    // decode must not turn a nature-only mix into silence.
    if (active.has(selected)) audibleRegion = selected
    fade(master, enabled ? volume : 0, .28)
    for (const [id, channel] of active) {
      const level = id === 'music' ? (music ? .72 * musicVolume : 0)
        : nature && id === audibleRegion ? (.14 + .74 * intensity) * natureVolume : 0
      fade(channel.gain, level, id === 'music' ? .8 : .55)
    }
  }
  const ensureTrack = async (id: AudioTrack): Promise<void> => {
    if (!ctx || !master || !alive || active.has(id)) return
    const existing = pending.get(id)
    if (existing) return existing
    const ac = ctx, destination = master
    const task = (async () => {
      let decoding = buffers.get(id)
      if (!decoding) {
        decoding = loadPack().then(pack => {
          const row = pack.tracks[id]
          return within(ac.decodeAudioData(pack.bytes.slice(pack.push + row.offset, pack.push + row.offset + row.length)), 15000, 'Audio decoding timed out')
        })
        buffers.set(id, decoding)
      }
      const buffer = await decoding
      if (!alive || ac.state === 'closed' || active.has(id)) return
      const source = ac.createBufferSource(), gain = ac.createGain()
      source.buffer = buffer
      source.loop = true
      source.loopStart = 0
      source.loopEnd = buffer.duration
      gain.gain.value = 0
      source.connect(gain); gain.connect(destination)
      source.start(0, 0)
      active.set(id, { source, gain })
      apply(); reportHealthy()
    })()
    pending.set(id, task)
    try { await task }
    catch (error) {
      buffers.delete(id)
      packet = undefined
      throw error
    } finally { pending.delete(id) }
  }
  async function setEnabled(value: boolean) {
    if (!alive) return
    enabled = value
    if (suspending) { window.clearTimeout(suspending); suspending = undefined }
    if (!enabled) {
      apply()
      if (ctx) suspending = window.setTimeout(() => {
        if (!enabled && ctx?.state === 'running') void ctx.suspend().catch(() => {})
      }, 1800)
      return
    }
    if (!ctx) {
      const ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!ctor) { enabled = false; throw new Error('Audio unavailable in this browser') }
      ctx = new ctor()
      master = ctx.createGain()
      master.gain.value = 0
      limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-2;limiter.knee.value=5;limiter.ratio.value=6;limiter.attack.value=.004;limiter.release.value=.20;master.connect(limiter);limiter.connect(ctx.destination)
    }
    try {
      await resumeContext(ctx)
      if (!alive || !enabled) { apply(); return }
      await Promise.all([
        music ? ensureTrack('music') : Promise.resolve(),
        nature ? ensureTrack(selected) : Promise.resolve()
      ])
      apply(); reportHealthy()
    } catch (error) {
      enabled = false
      apply()
      throw error
    }
  }
  const setRegion = (region: AtlasRegion, closeness: number) => {
    if (!regions.includes(region)) return
    const next = clamp(closeness)
    const changed = selected !== region
    const significant = Math.abs(next - intensity) > .025
    if (!changed && !significant) return
    selected = region; intensity = next
    if (enabled && nature) void ensureTrack(region).then(()=>{apply();reportHealthy()}).catch(error=>reportTrackError(region,error))
    apply()
  }
  return {
    setEnabled, setRegion,
    // Mobile browsers may suspend running sound while the page is hidden.
    // A later trusted interaction may resume it without changing user settings.
    async resumeIfNeeded() {
      if (!alive || !enabled || !ctx) return
      if (ctx.state === 'running' && allRequiredReady()) { reportHealthy(); return }
      await resumeContext(ctx)
      if (!alive || !enabled) return
      // A trusted interaction can recover a failed regional decode without
      // requiring the visitor to mute the whole atlas and turn it back on.
      const region=selected
      await Promise.all([
        music ? ensureTrack('music').catch(error=>reportTrackError('music',error)) : Promise.resolve(),
        nature ? ensureTrack(region).catch(error=>reportTrackError(region,error)) : Promise.resolve()
      ])
      apply(); reportHealthy()
    },
    setVolume(value: number) { volume = clamp(value); apply() },
    setMusicVolume(value: number) { musicVolume = clamp(value); apply() },
    setNatureVolume(value: number) { natureVolume = clamp(value); apply() },
    setMusicEnabled(value: boolean) { music = value; if (enabled && value) void ensureTrack('music').catch(error=>reportTrackError('music',error)); apply(); reportHealthy() },
    setNatureEnabled(value: boolean) { nature = value; const region=selected; if (enabled && value) void ensureTrack(region).catch(error=>reportTrackError(region,error)); apply(); reportHealthy() },
    dispose() {
      if (!alive) return
      alive = false; enabled = false
      if (suspending) window.clearTimeout(suspending)
      for (const { source, gain } of active.values()) {
        try { source.stop(); source.disconnect(); gain.disconnect() } catch {}
      }
      active.clear(); pending.clear(); buffers.clear();master?.disconnect();limiter?.disconnect()
      if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {})
    }
  }
}
