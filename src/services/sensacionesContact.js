// Contact links are generated only from validated public configuration.
export function studioWhatsApp(number, service, offline = false) {
  if (offline) return null
  const phone = typeof number === 'string' || typeof number === 'number' ? String(number).trim() : ''
  if (!/^[1-9]\d{6,14}$/.test(phone)) return null
  return 'https://wa.me/' + phone + '?text=' + encodeURIComponent('Hola, me interesa ' + String(service || 'servicios audiovisuales') + '.')
}

export function studioEmail(raw, offline = false) {
  if (offline || typeof raw !== 'string') return null
  const email = raw.trim()
  if (!/^[A-Za-z0-9.!$'*+_=^-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(email)) return null
  return 'mailto:' + email
}

export function studioSocial(raw, domain, offline = false) {
  if (offline || typeof raw !== 'string' || !raw.trim()) return null
  try {
    const u = new URL(raw)
    return u.protocol === 'https:' && (u.hostname === domain || u.hostname === 'www.' + domain) && !u.username && !u.password && !u.port ? u.href : null
  } catch {
    return null
  }
}
