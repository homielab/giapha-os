// The text of a VietQR code (the bank-transfer QR of Vietnamese banks, NAPAS 247), built
// here from the account details: nothing is sent anywhere to make it. The format is EMVCo's
// merchant-presented QR: fields of `id` (2 digits) + length (2 digits) + value, closed by a
// CRC of everything before it.

/** A bank a transfer can be sent to: `bin` is its NAPAS code, the 6 digits VietQR names it by. */
export interface Bank {
  bin: string
  name: string
}

/**
 * Banks the account form offers by name. Not every bank: any other is entered by its code.
 */
export const BANKS: readonly Bank[] = [
  { bin: '970436', name: 'Vietcombank' },
  { bin: '970415', name: 'VietinBank' },
  { bin: '970418', name: 'BIDV' },
  { bin: '970405', name: 'Agribank' },
  { bin: '970407', name: 'Techcombank' },
  { bin: '970422', name: 'MB Bank' },
  { bin: '970416', name: 'ACB' },
  { bin: '970432', name: 'VPBank' },
  { bin: '970423', name: 'TPBank' },
  { bin: '970403', name: 'Sacombank' },
  { bin: '970437', name: 'HDBank' },
  { bin: '970441', name: 'VIB' },
  { bin: '970443', name: 'SHB' },
  { bin: '970431', name: 'Eximbank' },
  { bin: '970426', name: 'MSB' },
  { bin: '970448', name: 'OCB' },
  { bin: '970440', name: 'SeABank' },
  { bin: '970449', name: 'LPBank' },
  { bin: '970428', name: 'Nam A Bank' },
  { bin: '970425', name: 'ABBank' },
  { bin: '970409', name: 'Bac A Bank' },
  { bin: '970412', name: 'PVcomBank' },
  { bin: '970429', name: 'SCB' },
  { bin: '970452', name: 'KienlongBank' }
]

/** The bank's name, or its code when the list does not know it. */
export function bankName(bin: string): string {
  return BANKS.find((bank) => bank.bin === bin)?.name ?? bin
}

export const isBankBin = (value: string) => /^\d{6}$/.test(value)
/** Account numbers and the aliases banks sell: letters and digits. */
export const isAccountNumber = (value: string) =>
  /^[A-Za-z0-9]{1,19}$/.test(value)

export const TRANSFER_NOTE_MAX = 50

/**
 * A transfer note as banks take it: no accents, only letters, digits, spaces and a few
 * signs, at most `TRANSFER_NOTE_MAX` characters.
 */
export function transferNote(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9 .,\-_/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, TRANSFER_NOTE_MAX)
    .trim()
}

/** CRC-16/CCITT-FALSE (polynomial 0x1021, start 0xFFFF) of an ASCII text, as 4 hex digits. */
export function crc16(text: string): string {
  let crc = 0xffff
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++)
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

const field = (id: string, value: string) =>
  `${id}${String(value.length).padStart(2, '0')}${value}`

/**
 * The text of the QR code for a transfer to an account: any amount, with `note` as the
 * transfer note when given. `null` when the bank code or the account number is not one.
 */
export function vietQrPayload(account: {
  bin: string
  account: string
  note?: string
}): string | null {
  if (!isBankBin(account.bin) || !isAccountNumber(account.account)) return null
  const note = transferNote(account.note ?? '')
  const body =
    field('00', '01') +
    // 11: the same code serves every transfer.
    field('01', '11') +
    field(
      '38',
      field('00', 'A000000727') +
        field('01', field('00', account.bin) + field('01', account.account)) +
        // Transfer to an account (QRIBFTTC would be to a card).
        field('02', 'QRIBFTTA')
    ) +
    // Vietnamese đồng, Vietnam.
    field('53', '704') +
    field('58', 'VN') +
    (note ? field('62', field('08', note)) : '') +
    '6304'
  return body + crc16(body)
}
