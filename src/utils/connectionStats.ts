export interface ConnectionStats {
  readonly level: 'good' | 'fair' | 'poor';
  readonly relay: boolean | null;
  readonly kbps: number;
  readonly fps: number;
  readonly rttMs: number | null;
  readonly lossPct: number;
}

// Turns successive getStats() reports of one peer connection into readable numbers.
export class ConnectionStatsSampler {
  private previous: { bytes: number; lost: number; packets: number; at: number } | null = null;

  constructor(public readonly peer: RTCPeerConnection) {}

  async sample(): Promise<ConnectionStats | null> {
    const report = await this.peer.getStats();
    const candidates: Record<string, any> = {};
    const pairs: Record<string, any> = {};
    let video: any = null;
    let remote: any = null;
    let selectedId = '';
    report.forEach((stat: any) => {
      if ((stat.type === 'inbound-rtp' || stat.type === 'outbound-rtp') && stat.kind === 'video') {
        video = stat;
      } else if (stat.type === 'remote-inbound-rtp' && stat.kind === 'video') {
        remote = stat;
      } else if (stat.type === 'local-candidate' || stat.type === 'remote-candidate') {
        candidates[stat.id] = stat;
      } else if (stat.type === 'candidate-pair') {
        pairs[stat.id] = stat;
      } else if (stat.type === 'transport' && stat.selectedCandidatePairId) {
        selectedId = stat.selectedCandidatePairId;
      }
    });
    const pair = pairs[selectedId] ?? Object.values(pairs).find((item: any) => item.nominated && item.state === 'succeeded');
    const relay = pair
      ? [pair.localCandidateId, pair.remoteCandidateId].some((id) => candidates[id]?.candidateType === 'relay')
      : null;
    const rtt = pair?.currentRoundTripTime ?? remote?.roundTripTime;
    const rttMs = typeof rtt === 'number' ? Math.round(rtt * 1000) : null;

    const received = video?.type === 'inbound-rtp';
    const now = {
      bytes: (received ? video.bytesReceived : video?.bytesSent) ?? 0,
      lost: (received ? video.packetsLost : remote?.packetsLost) ?? 0,
      packets: (received ? video.packetsReceived : video?.packetsSent) ?? 0,
      at: video?.timestamp ?? 0,
    };
    const before = this.previous;
    this.previous = now;
    let kbps = 0;
    let lossPct = 0;
    if (before && now.at > before.at) {
      kbps = Math.max(0, Math.round(((now.bytes - before.bytes) * 8) / (now.at - before.at)));
      const lost = Math.max(0, now.lost - before.lost);
      const packets = Math.max(0, now.packets - before.packets);
      // Of the last few seconds: one bad moment should not count against the whole session.
      lossPct = lost + packets > 0 ? (lost / (received ? lost + packets : Math.max(packets, lost))) * 100 : 0;
    }

    // The bitrate says nothing about quality here: a still screen needs almost none.
    let level: ConnectionStats['level'] = 'good';
    if (lossPct > 5 || (rttMs ?? 0) > 400) {
      level = 'poor';
    } else if (lossPct > 2 || (rttMs ?? 0) > 200) {
      level = 'fair';
    }
    return { level, relay, kbps, fps: Math.round(video?.framesPerSecond ?? 0), rttMs, lossPct };
  }
}
