// Which of the three ways to see the Archive: 'full' 3D, 'simple' 3D for phones and slower computers, or 'list' without 3D.
// A choice made in the settings wins; otherwise the device decides. The choice is kept for this tab only.
let kept = null; try { kept = sessionStorage.getItem('view'); } catch { /* no storage here */ }
const q = new URLSearchParams(location.search), asked = q.has('no3d') ? 'list' : q.get('view') || kept;
const weak = () => Math.min(screen.width, screen.height) < 700 || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4 || software();
function software() { try { const g = document.createElement('canvas').getContext('webgl'), d = g?.getExtension('WEBGL_debug_renderer_info'), n = d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''; g?.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n); } catch { return false; } }
export const mode = ['full', 'simple', 'list'].includes(asked) ? asked : weak() ? 'simple' : 'full', chosen = !!asked;
export function setMode(m) { let ok = false; try { sessionStorage.setItem('view', m); ok = true; } catch { /* no storage here */ } const u = new URL(location.href), had = u.searchParams.has('view') || u.searchParams.has('no3d'); u.searchParams.delete('no3d'); u.searchParams.delete('view'); if (!ok) u.searchParams.set('view', m); if (had || !ok) location.href = u.href; else location.reload(); }
