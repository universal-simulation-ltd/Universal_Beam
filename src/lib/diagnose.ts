// Why the connection failed, in words a person can act on.
//
// This module exists because of one product decision: Universal Beam is
// DIRECT-OR-FAIL. There is no paid TURN relay standing behind a failed ICE
// negotiation, so on some networks — symmetric NAT, locked-down corporate
// Wi-Fi, some mobile carriers — two devices simply cannot reach each other and
// nothing we do in JavaScript will change that.
//
// Given that, the single worst thing this app could do is spin forever. A
// spinner tells the user nothing, so they wait, then reload, then try again,
// then conclude the product is broken. A sentence naming the cause and one
// thing to try costs us a failed transfer and keeps the user's trust. That
// trade is the whole reason this file is as long as it is.
//
// Everything here is derived from evidence we actually collected during the
// negotiation (see IceEvidence), not from guessing. Where we don't know, the
// copy says we don't know.

export interface IceEvidence {
  /** Did the room ever tell us a second peer arrived? */
  pairedWithPeer: boolean
  /** Did we exchange session descriptions (offer/answer) with them? */
  sdpExchanged: boolean
  /** Candidate types WE gathered: 'host' (LAN), 'srflx' (via STUN), 'relay' (TURN). */
  localTypes: Set<string>
  /** Candidate types the PEER sent us. */
  remoteTypes: Set<string>
  /** How many candidates the peer sent in total. */
  remoteCount: number
  /** Did ICE gathering finish, or did we give up mid-flight? */
  gatheringComplete: boolean
  /** Terminal RTCPeerConnection state when we gave up. */
  connectionState: RTCPeerConnectionState | 'timeout'
  /** Were any TURN servers even offered to us by /rtc/turn? */
  turnOffered: boolean
}

import type { MessageKey } from '../i18n/runtime'

/** Keys into the dictionaries, not words: the card is read in whatever language
 *  the app is in when it is shown. */
export interface BeamFailure {
  /** One short line, the headline of the error card. */
  headline: MessageKey
  /** Two or three sentences: what happened and why. No jargon. */
  explain: MessageKey
  /** Concrete things to try, best first. May be empty. */
  fixes: MessageKey[]
  /** The evidence, for a bug report. Shown behind a "details" toggle. */
  technical: string
}

function technicalSummary(e: IceEvidence): string {
  const fmt = (s: Set<string>) => (s.size ? [...s].sort().join(', ') : 'none')
  return [
    `state=${e.connectionState}`,
    `paired=${e.pairedWithPeer}`,
    `sdp=${e.sdpExchanged}`,
    `local candidates=[${fmt(e.localTypes)}]`,
    `remote candidates=[${fmt(e.remoteTypes)}] (${e.remoteCount})`,
    `gathering=${e.gatheringComplete ? 'complete' : 'incomplete'}`,
    `turn offered=${e.turnOffered}`,
  ].join(' · ')
}

export function diagnose(e: IceEvidence): BeamFailure {
  const technical = technicalSummary(e)

  // ── The peer never showed up ───────────────────────────────────────────────
  // Not a NAT problem at all. Distinguishing this from a traversal failure
  // matters: telling someone to "switch Wi-Fi" when their friend simply hasn't
  // scanned the code yet is actively unhelpful.
  if (!e.pairedWithPeer) {
    return {
      headline: 'fail.nobody_headline',
      explain: 'fail.nobody_explain',
      fixes: ['fail.nobody_fix_code', 'fail.nobody_fix_internet'],
      technical,
    }
  }

  // ── Paired, but the negotiation never started ─────────────────────────────
  if (!e.sdpExchanged) {
    return {
      headline: 'fail.agree_headline',
      explain: 'fail.agree_explain',
      fixes: ['fail.agree_fix_again', 'fail.agree_fix_extension'],
      technical,
    }
  }

  // ── We could not discover our own public address ──────────────────────────
  // No server-reflexive candidate means the STUN probe (UDP to
  // stun.cloudflare.com:3478) got no answer — the classic signature of a
  // firewall that drops outbound UDP. Nothing beyond the LAN will work.
  if (!e.localTypes.has('srflx') && !e.localTypes.has('relay')) {
    return {
      headline: 'fail.blocked_headline',
      explain: 'fail.blocked_explain',
      fixes: ['fail.blocked_fix_wifi', 'fail.blocked_fix_hotspot'],
      technical,
    }
  }

  // ── The peer never sent us a route ────────────────────────────────────────
  if (e.remoteCount === 0) {
    return {
      headline: 'fail.silent_headline',
      explain: 'fail.silent_explain',
      fixes: ['fail.silent_fix_wifi', 'fail.silent_fix_hotspot'],
      technical,
    }
  }

  // ── Both sides tried, both had routes, and it still failed ────────────────
  // This is the honest symmetric-NAT case, and it is the one this app cannot
  // fix without a paid TURN relay. Say that, rather than implying a retry will
  // help — retrying identical conditions produces an identical failure.
  const bothPublic = e.localTypes.has('srflx') && e.remoteTypes.has('srflx')
  return {
    headline: 'fail.direct_headline',
    explain: bothPublic ? 'fail.direct_explain_nat' : 'fail.direct_explain',
    fixes: ['fail.direct_fix_wifi', 'fail.direct_fix_hotspot', 'fail.direct_fix_vpn'],
    technical,
  }
}

// ── Success side: what route did we actually get? ───────────────────────────
// Reported to the user because "peer-to-peer" means two quite different things
// on a LAN and across the internet, and because a `relay` result would quietly
// contradict this app's core claim — better to see it than to assume it can't
// happen.

export type RouteKind = 'local' | 'internet' | 'relay' | 'unknown'

export interface BeamRoute {
  kind: RouteKind
  label: MessageKey
  detail: MessageKey
  localType?: string
  remoteType?: string
}

export function describeRoute(localType?: string, remoteType?: string): BeamRoute {
  if (localType === 'relay' || remoteType === 'relay') {
    return {
      kind: 'relay',
      label: 'route.relay_label',
      detail: 'route.relay_detail',
      localType,
      remoteType,
    }
  }
  if (localType === 'host' && remoteType === 'host') {
    return {
      kind: 'local',
      label: 'route.local_label',
      detail: 'route.local_detail',
      localType,
      remoteType,
    }
  }
  if (localType && remoteType) {
    return {
      kind: 'internet',
      label: 'route.internet_label',
      detail: 'route.internet_detail',
      localType,
      remoteType,
    }
  }
  return {
    kind: 'unknown',
    label: 'route.unknown_label',
      detail: 'route.unknown_detail',
    localType,
    remoteType,
  }
}
