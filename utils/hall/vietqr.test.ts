import { describe, expect, test } from 'bun:test'

import { crc16, transferNote, vietQrPayload } from './vietqr'

describe('VietQR payload', () => {
  test('the checksum is CRC-16/CCITT-FALSE', () => {
    // The check value every description of the algorithm gives.
    expect(crc16('123456789')).toBe('29B1')
  })

  test('a known bank, account and note give this exact text', () => {
    expect(
      vietQrPayload({
        bin: '970436',
        account: '0011001234567',
        note: 'Công đức nhà thờ họ Trần'
      })
    ).toBe(
      '00020101021138570010A00000072701270006970436011300110012345670208QRIBFTTA' +
        '53037045802VN62280824Cong duc nha tho ho Tran6304DF5D'
    )
  })

  test('without a note the code has no note field', () => {
    expect(vietQrPayload({ bin: '970422', account: '123456789' })).toBe(
      '00020101021138530010A000000727012300069704220109123456789' +
        '0208QRIBFTTA53037045802VN6304AED5'
    )
  })

  test('the checksum covers everything before it', () => {
    const payload = vietQrPayload({ bin: '970422', account: '123456789' })!
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)))
  })

  test('no code for a bank code or an account number that is not one', () => {
    expect(vietQrPayload({ bin: '97042', account: '123' })).toBeNull()
    expect(vietQrPayload({ bin: '970422', account: '' })).toBeNull()
    expect(vietQrPayload({ bin: '970422', account: '12 34' })).toBeNull()
  })

  test('a note loses its accents and what banks refuse', () => {
    expect(transferNote('  Đóng góp   tu sửa: từ đường (2026)! ')).toBe(
      'Dong gop tu sua tu duong 2026'
    )
    expect(transferNote('a'.repeat(80))).toHaveLength(50)
  })
})
