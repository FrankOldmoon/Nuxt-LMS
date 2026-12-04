import { describe, it, expect } from 'vitest'
import { buildCustomSrcdoc } from '../../../../../components/ueditor/extensions/nodes/vue/custom/buildSrcdoc'

describe('custom/buildSrcdoc', () => {
  it('注入 props/context 且早于用户代码执行（片段模式）', () => {
    const out = buildCustomSrcdoc('<div id="x"></div>', { title: 'Hi' }, { username: 'u1' })
    const preludeIdx = out.indexOf('window.__CUSTOM_PROPS__')
    const codeIdx = out.indexOf('<div id="x">')
    expect(preludeIdx).toBeGreaterThan(-1)
    expect(codeIdx).toBeGreaterThan(preludeIdx)
    expect(out).toContain('"title":"Hi"')
    expect(out).toContain('"username":"u1"')
    // 高度上报桥
    expect(out).toContain('html-node-height')
    // API 上报入口
    expect(out).toContain('window.LMS.report')
  })

  it('转义 props 中的 </script> 防止提前闭合', () => {
    const out = buildCustomSrcdoc('<b>x</b>', { evil: '</script><script>alert(1)' }, {})
    expect(out).not.toContain('</script><script>alert(1)')
    expect(out).toContain('\\u003c/script\\u003e')
  })

  it('完整 HTML 文档：prelude 注入 <head> 之后、bridge 注入 </body> 之前', () => {
    const doc = '<!DOCTYPE html><html><head><title>t</title></head><body><p>hi</p></body></html>'
    const out = buildCustomSrcdoc(doc, { a: 1 }, {})
    const headIdx = out.indexOf('<head>')
    const preludeIdx = out.indexOf('window.__CUSTOM_PROPS__')
    const pIdx = out.indexOf('<p>hi</p>')
    expect(preludeIdx).toBeGreaterThan(headIdx)
    expect(pIdx).toBeGreaterThan(preludeIdx)
    expect(out.indexOf('html-node-height')).toBeGreaterThan(pIdx)
    expect(out.indexOf('</body>')).toBeGreaterThan(out.indexOf('html-node-height'))
  })
})
