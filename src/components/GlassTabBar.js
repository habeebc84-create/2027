import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Home as HomeIcon, Package, Wrench, Images, MessageCircle, PackageCheck } from 'lucide-react';
// BUILD 107: phone-only liquid-glass tab bar (Habeeb, 1 Dec 2026).
// Original build. The look was described from a template listing, but no
// template code, prompt or design file was used. The glass bar, the bead and
// the lights are one WebGL fragment shader (signed-distance shape plus a
// refracted procedural haze). Icons are inline SVG and labels are HTML text
// above the canvas, so every tab is a real, keyboard-focusable button.
// No autoplay: the bar only moves when the visitor changes page.
// Change tab colours or timing here:
export const GLASS_TABS = [
    { label: 'Home', page: 'home', color: '#8C66FF', Icon: HomeIcon },
    { label: 'Products', page: 'products', color: '#33BFFF', Icon: Package },
    { label: 'Services', page: 'services', color: '#FF9E33', Icon: Wrench },
    { label: 'Gallery', page: 'gallery', color: '#FF5299', Icon: Images },
    { label: 'Contact', page: 'contact', color: '#4CFFB2', Icon: MessageCircle },
    // Sixth colour: the HSN logo gold, so Track Order stays on-brand.
    { label: 'Track Order', short: 'Track', page: 'order-tracking', color: '#D4A458', Icon: PackageCheck },
];
const TIMING = { sink: 140, travelBase: 220, travelPerTab: 60, travelMax: 520, rise: 380, ripple: 650, sweep: 800 };
// Geometry in CSS px: the bead bulges PAD px above the bar's top edge.
const PAD = 22, BAR_H = 58, R = 22, ICON_LIFT = 25;
const H = PAD + BAR_H;
const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeInOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
// Small spring overshoot: ~10% over, settles at 1 by u = 1.
const springUp = (u) => (u >= 1 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(9 * u) * (1 - u));
const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uDpr,uTime,uX,uRise,uStretch,uGlow,uRipple,uSweep;uniform vec3 uCol;
const float PAD=${PAD}.0,BH=${BAR_H}.0,RB=${R}.0;
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float sdBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec2 beadC(){return vec2(uX,mix(PAD+BH*.5+6.,PAD+4.,clamp(uRise,0.,1.3)));}
float sdf(vec2 p){
 float bar=sdBox(p-vec2(uRes.x*.5,PAD+BH*.5),vec2(uRes.x*.5-1.5,BH*.5-.5),BH*.5-.5);
 vec2 q=p-beadC();float r=RB*mix(.72,1.,clamp(uRise,0.,1.2));
 vec2 ab=vec2(r*(1.+uStretch*1.6),r*(1.-uStretch*.45));
 float bead=(length(q/ab)-1.)*min(ab.x,ab.y);
 bead=mix(1e3,bead,step(.01,uGlow));
 return smin(bar,bead,9.);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 haze(vec2 p){vec2 bc=beadC();
 float n=noise(p*.018+vec2(uTime*.03,0.))*.6+noise(p*.05-vec2(0.,uTime*.02))*.4;
 vec3 c=vec3(.016,.016,.024)+vec3(.05,.05,.07)*n;
 c+=uCol*exp(-length(p-bc)/24.)*.95*uGlow;
 c+=uCol*exp(-abs(p.x-uX)/80.)*.16*uGlow;
 return c;}
vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
 float d=sdf(p);vec2 e=vec2(.75,0.);
 vec2 n=normalize(vec2(sdf(p+e.xy)-sdf(p-e.xy),sdf(p+e.yx)-sdf(p-e.yx))+1e-5);
 vec2 bc=beadC();vec4 o=vec4(0.);
 float inside=smoothstep(.8,-.8,d);
 if(inside>0.){
  float edge=smoothstep(0.,-14.,d);
  vec2 off=-n*pow(1.-edge,2.)*11.;
  vec3 c=haze(p+off);
  float rim=smoothstep(1.8,0.,abs(d+.6));
  float top=clamp(-n.y,0.,1.);
  c+=vec3(1.)*rim*(.12+.34*top);
  c+=hue(atan(n.y,n.x)/6.2832+p.x/uRes.x*.5)*rim*.10;
  c+=vec3(1.)*(1.-edge)*.035;
  float bead=smoothstep(RB+4.,RB-6.,length((p-bc)*vec2(1./(1.+uStretch*1.6),1.)));
  vec2 sp=p-(bc+vec2(-7.,-9.));
  c+=vec3(1.)*exp(-dot(sp,sp)/26.)*.32*bead*uGlow*clamp(uRise,0.,1.);
  if(uSweep>=0.){float x0=mix(-80.,uRes.x+80.,uSweep);
   c+=vec3(1.)*exp(-pow((p.x-x0+(p.y-PAD)*.6)/16.,2.))*.13*sin(3.1416*uSweep);}
  float a=mix(.97,.9,edge);
  o=vec4(c*a,a)*inside;}
 float out_=1.-inside;
 if(out_>0.){
  float fade=smoothstep(0.,12.,p.y)*smoothstep(0.,14.,p.x)*smoothstep(uRes.x,uRes.x-14.,p.x);
  float g=exp(-max(length(p-bc)-RB,0.)/14.)*.24*uGlow*clamp(uRise,0.,1.)*fade;
  vec3 c=uCol*g;float a=g*.8;
  if(uRipple>=0.){float rr=RB+uRipple*34.;
   float ring=smoothstep(1.6,0.,abs(length(p-bc)-rr))*(1.-uRipple)*.55*fade;
   c+=mix(vec3(1.),uCol,.5)*ring;a+=ring;}
  o+=vec4(c,clamp(a,0.,1.))*out_;}
 gl_FragColor=o;}`;
function createRenderer(canvas) {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true })
        || canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl)
        return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs)
        return null;
    const pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS))
        return null;
    gl.useProgram(pr);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['uRes', 'uDpr', 'uTime', 'uX', 'uRise', 'uStretch', 'uGlow', 'uRipple', 'uSweep', 'uCol'].forEach(k => { U[k] = gl.getUniformLocation(pr, k); });
    return {
        draw(s, w, dpr, t) {
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.uniform2f(U.uRes, w, H); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uTime, t);
            gl.uniform1f(U.uX, s.x); gl.uniform1f(U.uRise, s.rise); gl.uniform1f(U.uStretch, s.stretch);
            gl.uniform1f(U.uGlow, s.glow); gl.uniform1f(U.uRipple, s.ripple); gl.uniform1f(U.uSweep, s.sweep);
            gl.uniform3f(U.uCol, s.col[0], s.col[1], s.col[2]);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
    };
}
function supportsWebGL() {
    try {
        const c = document.createElement('canvas');
        return !!(c.getContext('webgl2') || c.getContext('webgl'));
    }
    catch {
        return false;
    }
}
export default function GlassTabBar({ currentPage, onNavigate, reduceMotion }) {
    const activeIndex = GLASS_TABS.findIndex(t => t.page === currentPage);
    const wrapRef = useRef(null);
    const canvasRef = useRef(null);
    const iconRefs = useRef([]);
    const [useGL, setUseGL] = useState(() => typeof document !== 'undefined' && supportsWebGL());
    const [landKey, setLandKey] = useState(0);
    const [labelDelay, setLabelDelay] = useState(0);
    const st = useRef(null);
    const engine = useRef({ renderer: null, raf: 0, width: 0, dpr: 1, anim: null });
    // Paint one frame (and icon positions) from the current state.
    const paint = (now) => {
        const s = st.current, en = engine.current;
        if (!s || !en.renderer)
            return;
        const w = en.width;
        if (en.renderer && w > 0)
            en.renderer.draw(s, w, en.dpr, now / 1000);
        const tabW = w / GLASS_TABS.length;
        iconRefs.current.forEach((el, i) => {
            if (!el)
                return;
            const cx = (i + 0.5) * tabW;
            let y = 0;
            if (i === s.rider)
                y = -ICON_LIFT * clamp(s.rise, 0, 1.15);
            else if (s.stretch > 0.02)
                y = -5 * Math.exp(-Math.pow((cx - s.x) / 22, 2)) * clamp(s.stretch * 2.5, 0, 1);
            el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
            el.style.color = i === s.rider && s.rise > 0.5 ? '#FFFFFF' : 'rgba(255,255,255,0.62)';
        });
    };
    const tick = (now) => {
        const en = engine.current, s = st.current, a = en.anim;
        en.raf = 0;
        if (a) {
            const t = now - a.t0;
            const { sinkD, travelD, riseD } = a;
            const landAt = sinkD + travelD + riseD;
            if (a.to < 0) {
                // Off-tab page: sink away, then hide the bead.
                const u = Math.min(1, t / sinkD);
                s.rise = a.rise0 * (1 - easeInOut(u));
                s.rider = -1; s.stretch = 0; s.ripple = -1; s.sweep = -1;
                if (u >= 1) {
                    s.glow = 0;
                    en.anim = null;
                }
            }
            else if (t < sinkD) {
                s.rise = a.rise0 * (1 - easeInOut(t / sinkD));
                s.stretch = 0; s.ripple = -1; s.sweep = -1;
            }
            else if (t < sinkD + travelD) {
                const u = (t - sinkD) / travelD;
                s.rise = 0;
                s.x = a.x0 + (a.x1 - a.x0) * easeInOut(u);
                s.stretch = Math.sin(Math.PI * u) * a.amp;
                for (let k = 0; k < 3; k++)
                    s.col[k] = a.c0[k] + (a.c1[k] - a.c0[k]) * easeInOut(u);
            }
            else if (t < landAt) {
                s.x = a.x1; s.stretch = 0; s.rider = a.to; s.col = a.c1.slice();
                s.rise = springUp((t - sinkD - travelD) / riseD);
            }
            else {
                s.x = a.x1; s.rise = 1; s.stretch = 0; s.rider = a.to; s.col = a.c1.slice();
            }
            if (a.to >= 0 && t >= sinkD + travelD) {
                const tl = t - sinkD - travelD - riseD * 0.55;
                s.ripple = tl >= 0 && tl < TIMING.ripple ? tl / TIMING.ripple : -1;
                s.sweep = tl >= 0 && tl < TIMING.sweep ? tl / TIMING.sweep : -1;
            }
            if (a.to >= 0 && t >= landAt && s.ripple < 0 && s.sweep < 0)
                en.anim = null;
        }
        paint(now);
        if (en.anim && !document.hidden)
            en.raf = requestAnimationFrame(tick);
    };
    const kick = () => {
        const en = engine.current;
        if (!en.raf)
            en.raf = requestAnimationFrame(tick);
    };
    // Size the canvas to the bar (DPR capped at 2).
    useLayoutEffect(() => {
        const wrap = wrapRef.current;
        if (!wrap)
            return;
        const resize = () => {
            const en = engine.current;
            en.width = wrap.clientWidth;
            en.dpr = Math.min(2, window.devicePixelRatio || 1);
            const c = canvasRef.current;
            if (c) {
                c.width = Math.round(en.width * en.dpr);
                c.height = Math.round(H * en.dpr);
            }
            if (st.current) {
                const tabW = en.width / GLASS_TABS.length;
                if (!en.anim && st.current.rider >= 0)
                    st.current.x = (st.current.rider + 0.5) * tabW;
            }
            paint(performance.now());
        };
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
        ro?.observe(wrap);
        window.addEventListener('resize', resize);
        resize();
        return () => { ro?.disconnect(); window.removeEventListener('resize', resize); };
    }, [useGL]);
    // WebGL setup + context-loss fallback.
    useEffect(() => {
        if (!useGL)
            return;
        const c = canvasRef.current;
        const r = c ? createRenderer(c) : null;
        if (!r) {
            setUseGL(false);
            return;
        }
        engine.current.renderer = r;
        const lost = (e) => { e.preventDefault(); engine.current.renderer = null; setUseGL(false); };
        c.addEventListener('webglcontextlost', lost);
        paint(performance.now());
        const vis = () => { if (!document.hidden && engine.current.anim)
            kick(); };
        document.addEventListener('visibilitychange', vis);
        return () => {
            c.removeEventListener('webglcontextlost', lost);
            document.removeEventListener('visibilitychange', vis);
            if (engine.current.raf)
                cancelAnimationFrame(engine.current.raf);
            engine.current.raf = 0;
            engine.current.renderer = null;
        };
    }, [useGL]);
    // Move the bead whenever the active page changes.
    useLayoutEffect(() => {
        const en = engine.current;
        const tabW = (en.width || (wrapRef.current?.clientWidth ?? 0)) / GLASS_TABS.length;
        const to = activeIndex;
        const c1 = to >= 0 ? hex(GLASS_TABS[to].color) : (st.current ? st.current.col.slice() : [1, 1, 1]);
        if (!st.current || reduceMotion) {
            st.current = { x: to >= 0 ? (to + 0.5) * tabW : (st.current?.x ?? tabW / 2), rise: to >= 0 ? 1 : 0, stretch: 0, glow: to >= 0 ? 1 : 0, ripple: -1, sweep: -1, rider: to, col: c1, last: to };
            en.anim = null;
            setLabelDelay(0);
            paint(performance.now());
            return;
        }
        const s = st.current;
        if (s.last === to)
            return;
        s.last = to;
        if (to < 0) {
            // Off-tab page (Terms, Privacy...): the bead sinks away.
            s.glow = 1;
            en.anim = { t0: performance.now(), sinkD: TIMING.sink, travelD: 1, riseD: 1, rise0: s.rise, x0: s.x, x1: s.x, amp: 0, c0: s.col.slice(), c1: s.col.slice(), to: -1 };
            kick();
            return;
        }
        const from = s.rider;
        const hops = from >= 0 ? Math.abs(to - from) : 2;
        const travelD = Math.min(TIMING.travelMax, TIMING.travelBase + TIMING.travelPerTab * hops);
        const x1 = (to + 0.5) * tabW;
        const x0 = s.glow > 0 ? s.x : x1;
        s.glow = 1;
        en.anim = { t0: performance.now(), sinkD: TIMING.sink, travelD, riseD: TIMING.rise, rise0: s.rise, x0, x1, amp: Math.min(1, 0.35 + 0.15 * hops), c0: s.col.slice(), c1, to };
        setLabelDelay(TIMING.sink + travelD + TIMING.rise * 0.35);
        setLandKey(k => k + 1);
        kick();
    }, [activeIndex, reduceMotion]);
    return (_jsxs("div", { ref: wrapRef, className: `gtb ${useGL ? 'gtb-gl' : 'gtb-css'} ${reduceMotion ? 'gtb-still' : ''}`, style: { height: H, '--gtb-i': Math.max(activeIndex, 0), '--gtb-col': activeIndex >= 0 ? GLASS_TABS[activeIndex].color : 'transparent' }, children: [
            _jsx("div", { className: "gtb-backdrop", "aria-hidden": "true" }),
            useGL ? _jsx("canvas", { ref: canvasRef, className: "gtb-canvas", "aria-hidden": "true" }) : (activeIndex >= 0 && _jsx("span", { className: "gtb-css-bead", "aria-hidden": "true" })),
            _jsx("div", { className: "gtb-tabs", children: GLASS_TABS.map((tab, i) => {
                    const isActive = i === activeIndex;
                    const Icon = tab.Icon;
                    return (_jsxs("button", { type: "button", className: `gtb-tab${isActive ? ' is-active' : ''}`, "aria-current": isActive ? 'page' : undefined, "aria-label": tab.label, onClick: () => onNavigate(tab.page), children: [
                            _jsx("span", { ref: el => { iconRefs.current[i] = el; }, className: "gtb-icon", style: useGL ? undefined : { transform: isActive ? `translate3d(0, ${-ICON_LIFT}px, 0)` : undefined, color: isActive ? '#FFFFFF' : undefined }, children: _jsx("span", { className: isActive && !reduceMotion ? 'gtb-draw' : undefined, style: isActive ? { '--gtb-delay': `${labelDelay}ms` } : undefined, children: _jsx(Icon, { size: 22, strokeWidth: 1.8, "aria-hidden": "true" }) }, isActive ? `on-${landKey}` : 'off') }),
                            isActive && _jsx("span", { className: "gtb-label", style: { '--gtb-delay': `${labelDelay}ms` }, children: tab.short ?? tab.label }, `l-${landKey}`)
                        ] }, tab.page));
                }) })
        ] }));
}
