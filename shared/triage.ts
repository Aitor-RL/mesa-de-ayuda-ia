import { clarify, prepareTicket } from './decisions'

export function normalize(input: string) {
  return input.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim()
}

export function categoryOf(text: string) {
  if (/\bvpn\b/.test(text)) return 'vpn'
  if (/impresora|portatil|monitor|teclado|webcam|camara|raton|pantalla|ordenador|periferico/.test(text)) return 'equipos'
  if (/contrasena|cuenta|autentic|\bmfa\b/.test(text)) return 'accesos'
  return 'otros'
}

// El manual actual no documenta códigos, conflictos entre dispositivos ni bloqueos de cuentas.
export function triage(question: string) {
  const text = normalize(question)
  const category = categoryOf(text)
  const errorCode = /\b(?:codigo|error)\s*(?:de error\s*)?[:#-]?\s*[a-z-]*\d/.test(text)
  const explicitTicket = /\b(?:abrir|crear|abre|crea|genera|generar) (?:un )?ticket\b/.test(text)
  const hardwareConflict = category === 'vpn' && /(?:al |cuando )(?:des)?conect\w* (?:el |la |un |una )?(?:monitor|teclado|raton|usb|pantalla|impresora|dock|periferico)/.test(text)
  const lockedAccount = category === 'accesos' && /bloquead|desactivad|suspendid|inhabilitad/.test(text)
  if (errorCode || explicitTicket || hardwareConflict || lockedAccount) return prepareTicket(question, category)

  // No inferir el sistema afectado de la coincidencia más cercana del índice.
  const words = text.match(/[a-z0-9]+/g) ?? []
  const generic = /^(?:hola|ayuda|por|favor|necesito|tengo|un|una|el|la|con|al|en|de|esto|eso|algo|nada|me|no|se|ha|puedo|puede|va|mal|bien|funciona|sirve|entrar|acceder|iniciar|sesion|aparece|da|sale|problema|error|fallo|falla|fallado|aclaracion)$/
  if (words.every(word => generic.test(word))) return clarify()
}
