import { frameVerdict } from '../scripts/embed-verdict';

describe('frameVerdict', () => {
  it('ok with no framing headers', () => {
    expect(frameVerdict({})).toBe('ok');
  });
  it('blocked by X-Frame-Options DENY or SAMEORIGIN', () => {
    expect(frameVerdict({ 'x-frame-options': 'DENY' })).toBe('blocked');
    expect(frameVerdict({ 'x-frame-options': 'sameorigin' })).toBe('blocked');
  });
  it("blocked by frame-ancestors 'none' or 'self'", () => {
    expect(frameVerdict({ 'content-security-policy': "default-src *; frame-ancestors 'none'" })).toBe('blocked');
    expect(frameVerdict({ 'content-security-policy': "frame-ancestors 'self' https://x.com" })).toBe('blocked');
  });
  it('ok when frame-ancestors allows everyone', () => {
    expect(frameVerdict({ 'content-security-policy': 'frame-ancestors *' })).toBe('ok');
  });
  it('ok when CSP has no frame-ancestors', () => {
    expect(frameVerdict({ 'content-security-policy': "script-src 'self'" })).toBe('ok');
  });
});
