import { HEIGHT_REPORT_SCRIPT, WRAP_STYLE } from '../html/buildSrcdoc'

/**
 * 安全地把 JS 值序列化到内联 <script> 中：
 * 转义 `<` / `>` 与 U+2028 / U+2029，避免提前闭合脚本或换行截断。
 */
function safeJson(value: any): string {
  return JSON.stringify(value ?? null)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

/**
 * 注入到用户代码最前方的预置脚本：
 * - window.__CUSTOM_PROPS__ / window.__CUSTOM_CONTEXT__：组件读取宿主传入的参数与上下文
 * - window.LMS.report(rate)：组件向宿主上报完成率（0-1），复用 correct_rate 约定
 */
function buildPrelude(props: any, context: any): string {
  return `<script>(function(){
  window.__CUSTOM_PROPS__ = ${safeJson(props)};
  window.__CUSTOM_CONTEXT__ = ${safeJson(context)};
  window.LMS = window.LMS || {};
  window.LMS.report = function (rate) {
    var r = Number(rate);
    if (!isNaN(r) && r >= 0 && r <= 1) parent.postMessage({ type: 'correct_rate', rate: r }, '*');
  };
})();<\/script>`
}

/**
 * 构造自定义组件的 srcdoc
 *
 * 预置脚本必须早于用户代码执行（否则组件拿不到 props），因此：
 * - 完整文档：把 prelude 注入到 <head> 开标签之后
 * - 片段：包裹为标准文档，prelude 置于 body 内容之前
 * 尾部统一追加高度上报脚本，让 iframe 高度自适应内容。
 */
export function buildCustomSrcdoc(code: string, props: any, context: any): string {
  const html = code || ''
  const prelude = buildPrelude(props, context)
  const bridge = `<script>${HEIGHT_REPORT_SCRIPT}<\/script>`

  const isFullDoc = /<html[\s>]/i.test(html) || /<!DOCTYPE/i.test(html)
  if (isFullDoc) {
    let out = html
    if (/<head[^>]*>/i.test(out)) {
      out = out.replace(/<head[^>]*>/i, (m) => `${m}${prelude}`)
    } else if (/<html[^>]*>/i.test(out)) {
      out = out.replace(/<html[^>]*>/i, (m) => `${m}${prelude}`)
    } else {
      out = `${prelude}${out}`
    }
    if (/<\/body>/i.test(out)) out = out.replace(/<\/body>/i, `${bridge}</body>`)
    else out = `${out}${bridge}`
    return out
  }

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>${WRAP_STYLE}</style>
${prelude}
</head><body>${html}
${bridge}
</body></html>`
}
