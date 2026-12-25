// English (en-GB): the source, and the shape every other language follows.
// A key is `<namespace>.<key>` everywhere else. Placeholders are `{name}`.

const app = {
  heading: 'Send text and files straight between your devices',
  intro: 'Pair two browsers with a short code, then type, paste or drop a file: notes, links, photos, anything. It goes device to device, encrypted end to end, and no server of ours ever holds a byte of it.',
  footer: '100% free: every feature, no paywalls. We pass a connection code, never your text or files. Hosted by {host}',
  github_label: 'Universal Beam on GitHub',
  github_title: 'View source on GitHub',
  personal_title: '{name}’s Beam', // the bar's name for the app once signed in
  personal_title_mine: 'My Beam',
  update: 'A newer version of Beam is ready. This tab is still running the old one. Reload to pick it up, or the other device may not be able to send you files.',
  reload: 'Reload',
}

const menu = {
  session: 'Session',
  new_code: 'Start a new code',
  clear: 'Clear this session',
  clear_count: 'Clear this session ({count})',
  about_except: 'beaming them to a device you paired with',
  about_headline: 'Other transfer services keep a copy of your file on their servers.',
}

const status = {
  starting: 'Starting…',
  waiting: 'Waiting for the other device',
  pairing: 'Connecting the two devices…',
  connected: 'Connected',
  silent: "The other device isn't answering",
  failed: 'Not connected',
  ended: 'Session ended',
}

const pair = {
  key: 'Pairing code',
  yours: 'Your code',
  joining: 'Joining with this code',
  open_other: 'Open Beam on the other device and enter it, or scan the square.',
  enlarge: 'Enlarge the QR code',
  tap_enlarge: 'Tap to enlarge',
  copy_link: 'Copy the link',
  link_copied: 'Link copied',
  qr_label: 'the pairing link',
  qr_title: "Point the other device's camera at this code",
  qr_hint: 'It opens Beam already joined to this session. Struggling? Turn your screen brightness up, and pull the camera back a little so the whole code is in frame.',
  nudge: "Still nobody. The code stays valid for as long as this tab is open, so there is no rush. If the other device has already entered it, check the characters match and that it has an internet connection.",
  join_heading: 'Got a code from the other device?',
  join_intro: "Type it here instead. Whichever device enters the other's code, the result is the same: once you are connected, either end can send.",
  internet_title: 'Both devices need the internet to find each other.',
  internet_body: 'Even sitting on the same Wi-Fi. A web page cannot look around your local network (no browser can), so the two tabs are introduced through a tiny rendezvous service that passes the connection code and nothing else. After that they talk directly and it drops out.',
  input_label: 'Code from the other device',
  connect: 'Connect',
}

const room = {
  connected_detail: 'Connected peer-to-peer.',
  ended_detail: 'The other device disconnected. Anything below stays on screen until you close the tab.',
  sas: 'Safety check: both devices should show {code}. If they differ, something is sitting between you. Worth a glance before sending anything sensitive.',
  legacy: 'The other device is running an older version of Beam. Text still crosses, but it cannot receive files: an older build drops the offer without saying anything, which is why sending one would look like nothing happening. Ask them to reload the page, then try again.',
  accepting_folder: 'Saving every file from the other device into “{folder}”.',
  accepting_downloads: 'Accepting every file from the other device into your downloads.',
  stop: 'Stop',
  history: 'This session',
  history_note: 'Kept in this tab only: never uploaded, never saved',
  empty: 'Nothing sent yet. Type or paste above, or send a file, and it appears on the other device straight away.',
  disconnect: 'Disconnect',
  start_over: 'Start over',
  placeholder: 'Type or paste anything: a note, a link, a code…',
  text_label: 'Text to send',
  send: 'Send',
  send_file: 'Send a file',
  send_file_old: 'The other device is on an older version of Beam and cannot receive files',
  paste: 'Paste from clipboard',
  keys: 'Enter sends · Shift+Enter for a new line',
  keys_drop: 'Enter sends · Shift+Enter for a new line · drop a file anywhere here',
  paste_hint: 'Your browser would not hand over the clipboard. Press Ctrl/Cmd-V in the box above instead. (Beam never reads your clipboard on its own; no web page can.)',
  received: 'Received',
  sent: 'Sent',
  copy: 'Copy',
  copied: 'Copied',
  open_link: 'Open link',
}

const transfer = {
  incoming: 'Incoming file',
  outgoing: 'Sending file',
  queued: 'Waiting for the current transfer to finish',
  waiting_accept: 'Waiting for the other device to accept',
  offered: 'The other device wants to send you this file',
  progress: '{done} of {total}',
  done_sent: 'Sent',
  done_folder: 'Saved in “{folder}”',
  done_disk: 'Saved where you chose',
  done_downloads: 'Done: check your downloads',
  declined_by_them: 'The other device declined',
  declined: 'Declined',
  cancelled: 'Cancelled',
  failed: 'Failed',
  memory: 'This browser cannot stream a file to disk, so the whole {size} sits in memory until it lands in your downloads. A file this size may fail partway. Chrome or Edge would save it straight to disk instead.',
  save: 'Save…',
  accept: 'Accept',
  save_all: 'Save all to a folder…',
  accept_all: 'Accept all',
  decline: 'Decline',
  cancel: 'Cancel',
  err_closed: 'The connection closed before this finished.',
  err_read: 'The file could not be read from disk.',
  err_save: 'Saving failed on this device.',
  err_short: 'The transfer ended before the whole file arrived.',
  arrived: '{name} has arrived',
  been_sent: '{name} has been sent',
  not_across: '{name} did not get across',
}

const fail = {
  worth_trying: 'Worth trying',
  retry: 'Try the same code again',
  show_technical: 'Technical details',
  hide_technical: 'Hide technical details',
  copy_report: 'Copy for a bug report',
  nobody_headline: 'The other device never joined',
  nobody_explain: 'We waited in the pairing room but nothing else arrived. Either the code was never entered on the second device, or it was entered somewhere that could not reach the internet.',
  nobody_fix_code: 'Check the code on the second device matches exactly.',
  nobody_fix_internet: 'Make sure the second device has an internet connection. Pairing needs one, even when both devices are on the same Wi-Fi.',
  agree_headline: 'The two devices could not agree on a connection',
  agree_explain: 'The other device joined, but the two browsers never finished swapping connection details. This usually means one of them closed the tab, or a browser extension is blocking WebRTC.',
  agree_fix_again: 'Try again. Most of the time this is a tab that got closed mid-pair.',
  agree_fix_extension: 'If you use a privacy extension that blocks WebRTC, allow it for this site.',
  blocked_headline: 'Your network blocks the connection we need',
  blocked_explain: 'This network would not let us work out how the other device should reach you: the standard discovery request (UDP) got no reply, which is what a locked-down office or guest network usually does. On a network like this, a direct connection is only possible if both devices are on it.',
  blocked_fix_wifi: 'Put both devices on the same Wi-Fi and try again.',
  blocked_fix_hotspot: 'If you are on a work or guest network, try a personal hotspot instead.',
  silent_headline: 'The other device never offered a way in',
  silent_explain: 'We told the other device how to reach us, but it sent nothing back. Its network is almost certainly the one blocking peer-to-peer connections.',
  silent_fix_wifi: 'Try again with both devices on the same Wi-Fi.',
  silent_fix_hotspot: 'If the other device is on mobile data or a work network, that is the likely cause. A personal hotspot usually works.',
  direct_headline: 'These two devices cannot reach each other directly',
  direct_explain_nat: 'Both devices found their public addresses and tried every route between them, and none got through. This is almost always a "symmetric NAT": a router or mobile carrier that hands out a different address for every connection, so the address one device advertises is not the one the other can actually use. Universal Beam only sends peer-to-peer: it will not bounce your text through our servers to get around this, so there is nothing left to try on this pair of networks.',
  direct_explain: 'The two devices exchanged routes but none of them connected. Something between them (a firewall, a carrier, or a corporate network) is blocking peer-to-peer traffic.',
  direct_fix_wifi: 'Put both devices on the same Wi-Fi. On one network this works essentially every time.',
  direct_fix_hotspot: 'A phone hotspot is the quickest workaround if a work or public network is in the way.',
  direct_fix_vpn: 'A VPN on either device can also cause this. Turn it off and try again.',
}

const route = {
  relay_label: 'Relayed',
  relay_detail: 'The connection is going through a relay server. It is still end-to-end encrypted (the relay only sees scrambled bytes) but it is not the direct path this app aims for.',
  local_label: 'Direct, over your local network',
  local_detail: 'Your text goes straight across the network you are both on. It never leaves the building.',
  internet_label: 'Direct, across the internet',
  internet_detail: 'A direct link between the two devices. Your text does not pass through any server of ours.',
  unknown_label: 'Direct',
  unknown_detail: 'Connected peer-to-peer. (Your browser did not report which route it chose.)',
}

const honesty = {
  heading: 'What Beam does, and what it cannot do',
  summary: 'Both devices need the internet, even on the same Wi-Fi: a web page cannot browse your local network.',
  direct_title: 'Your text and files go device to device',
  direct_body: 'Once the two tabs are connected they talk directly. Everything you send is encrypted end to end by the browser itself, and no server of ours ever holds any of it. There is nothing to leak, subpoena or delete later.',
  pairing_title: 'A server does help you pair, and only pair',
  pairing_body: 'Two browsers cannot find each other unaided, so both dial out to a small rendezvous service that matches them by code and passes the connection details. It never sees what you send, and Beam hangs up on it seconds after the direct link opens.',
  internet_title: 'Both devices need the internet, even on the same Wi-Fi',
  internet_body: 'This is the honest limitation. A web page cannot browse your local network (no browser can, by design), so pairing always goes out to the internet and back. If you need transfers with no internet at all, use LocalSend: it is free, open source, and better at that than we can be in a tab.',
  networks_title: 'Some networks will not allow a direct connection',
  networks_body: 'Beam is direct-or-fail. Where a router, carrier or corporate firewall blocks peer-to-peer traffic, Beam tells you so in plain words instead of spinning. It will not quietly bounce your data through a relay to hide the problem. Putting both devices on the same Wi-Fi fixes it nearly every time.',
  size_title: 'How big a file can be depends on the receiving browser',
  size_body: 'On Chrome and Edge the receiver picks where to save and the file streams straight to disk, so size barely matters. Safari and Firefox give a web page no way to do that: the whole file sits in memory until it lands in the downloads folder, so very large transfers can fail there. Beam warns on the offer itself when that risk is real.',
  memory_title: 'Nothing is remembered',
  memory_body: 'No account, no history, no sync, no "send to a device that is switched off". Nothing you send is stored anywhere. What is on screen lives in these two tabs; closing one is the delete button. Reopening Beam starts an empty session with a new code.',
  servers_title: 'What our servers do see',
  servers_body: "While two devices pair, the rendezvous service sees each one's internet address, as any website does, and so does the other device once they connect directly. That is the whole of it: Beam keeps no count of its users, and never sends your code, your text, your files or their names.",
  clipboard_title: 'It cannot mirror your clipboard',
  clipboard_body: 'A web page has no way to watch your clipboard in the background, so Beam will never claim to sync it. Sending is always something you press. That is a browser limit, not a feature we skipped.',
  localsend: 'Need transfers with no internet at all? {link} is the right tool, and it is free.',
}

export const en = { app, menu, status, pair, room, transfer, fail, route, honesty }

export type Messages = typeof en
/** A translation: any subset of the English keys, each a string. */
export type Draft = { [N in keyof Messages]?: { [K in keyof Messages[N]]?: string } }
