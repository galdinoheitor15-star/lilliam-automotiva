// Lilliam Automotiva: luz que acende o carro, pintura em WebGL e vitrine de serviços
import Lenis from '../vendor/lenis.mjs';
import { logo, traco } from './marca.js';
import { criarPintura } from './pintura.js';

const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const toque = matchMedia('(pointer: coarse)').matches, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { clamp } = gsap.utils, trecho = (a, b, v) => clamp(0, 1, (v - a) / (b - a));
$$('[data-logo]').forEach(e => { e.innerHTML = logo; });
$('[data-traco]').innerHTML = traco;

/* ---------- Rolagem ---------- */
let lenis = null;
if (!calmo) {
  lenis = new Lenis({ lerp: .1, autoRaf: false });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), alvo = a && $(a.getAttribute('href'));
  if (!alvo || a.classList.contains('pular')) return;
  e.preventDefault();
  if (a.dataset.servico) dispatchEvent(new CustomEvent('escolher-servico', { detail: a.dataset.servico.split(',') }));
  if (lenis) lenis.scrollTo(a.hash === '#inicio' ? 0 : alvo, { duration: 1.5 }); else alvo.scrollIntoView();
  alvo.setAttribute('tabindex', '-1'); alvo.focus({ preventScroll: true });
  history.replaceState(null, '', a.hash);
});
addEventListener('agenda-mudou', () => ScrollTrigger.refresh());
const topo = $('#topo'), fixo = $('[data-fixo]');
let antes = 0, naAgenda = false;
const mostraFixo = () => fixo.classList.toggle('ve', scrollY > innerHeight * .9 && !naAgenda);
new IntersectionObserver(([e]) => { naAgenda = e.isIntersecting; mostraFixo(); }, { rootMargin: '-25% 0px -15% 0px' }).observe($('#agenda'));
addEventListener('scroll', () => {
  const y = scrollY;
  topo.classList.toggle('rolou', y > innerHeight * .7);
  if (y < 120 || y < antes - 2) topo.classList.remove('some'); else if (y > antes + 2) topo.classList.add('some');
  mostraFixo(); antes = y;
}, { passive: true });

/* ---------- Capa: a barra de luz percorre o carro ---------- */
const capa = $('#inicio'), luzCapa = { m: calmo ? 130 : -20 };
const pintaCapa = () => capa.style.setProperty('--m', `${luzCapa.m.toFixed(2)}%`);
pintaCapa();
function entrada() {
  gsap.timeline()
    .set('[data-risco]', { opacity: 1 })
    .to(luzCapa, { m: 130, duration: 2.1, ease: 'power2.inOut', onUpdate: pintaCapa }, .1)
    .from('.topo .m-teto', { clipPath: 'inset(0% 100% 0% 0%)', duration: 1, ease: 'power3.inOut' }, .2)
    .from('.topo .m-verm, .topo .m-nome', { opacity: 0, x: -50, duration: .7, stagger: .12, ease: 'power3.out' }, .8)
    .from('.inicio h1 .l > span', { yPercent: 120, duration: 1.1, stagger: .1, ease: 'expo.out' }, .7)
    .from('.inicio [data-entra]', { y: 26, opacity: 0, duration: .9, stagger: .12, ease: 'power3.out' }, 1.2)
    .to('[data-risco]', { opacity: 0, duration: .4 }, 2);
}
if (!calmo) gsap.to('[data-capa]', { yPercent: 14, scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.inicio', start: 'top top', end: 'bottom top', scrub: true } });

/* ---------- Pintura ---------- */
const palco = $('.pintura__palco'), fases = $$('[data-fase]'), dica = $('[data-dica]'), est = { p: 0 };
const desenhar = calmo ? null : criarPintura($('[data-pintura]'), toque);
const luz = { x: .5, y: .15 }, dedo = { x: 0, y: 0, peso: 0 };
function textos() {
  const { p } = est, faixas = [[-.1, 0, .24, .3], [.34, .42, .58, .64], [.7, .78, 2, 3]];
  fases.forEach((f, i) => {
    const [a, b, c, d] = faixas[i], o = Math.min(trecho(a, b, p), 1 - trecho(c, d, p));
    f.style.opacity = o; f.style.visibility = o > .02 ? 'visible' : 'hidden'; f.style.transform = `translateY(${((p < b ? 1 - trecho(a, b, p) : -trecho(c, d, p)) * 46).toFixed(1)}px)`;
  });
  dica.style.opacity = 1 - trecho(.2, .3, p);
}
if (!calmo) {
  textos();
  gsap.to(est, { p: 1, ease: 'none', onUpdate: textos, scrollTrigger: { trigger: '.pintura', start: 'top top', end: 'bottom bottom', scrub: .5 } });
  if (desenhar) {
    let vendo = false;
    new IntersectionObserver(([e]) => { vendo = e.isIntersecting; }, { rootMargin: '15% 0px' }).observe(palco);
    palco.addEventListener('pointermove', e => {
      const r = palco.getBoundingClientRect(), m = Math.min(r.width, r.height);
      dedo.x = ((e.clientX - r.left) * 2 - r.width) / m; dedo.y = -((e.clientY - r.top) * 2 - r.height) / m; dedo.peso = 1;
    });
    gsap.ticker.add(t => {
      if (!vendo) return;
      const asp = palco.clientWidth / Math.min(palco.clientWidth, palco.clientHeight), alto = palco.clientHeight / Math.min(palco.clientWidth, palco.clientHeight);
      // sem dedo nem mouse, a luz passeia sozinha
      dedo.peso *= .992;
      const px = asp * .34 + Math.sin(t * .5) * asp * .34, py = alto * .22 + Math.cos(t * .37) * .34;
      luz.x += (px + (dedo.x - px) * dedo.peso - luz.x) * .07; luz.y += (py + (dedo.y - py) * dedo.peso - luz.y) * .07;
      desenhar({ t, luz: [luz.x, luz.y], polido: trecho(.27, .62, est.p), agua: trecho(.66, .94, est.p) });
    });
  } else dica.hidden = true;
}

/* ---------- Serviços: a foto nova entra como rodo ---------- */
const fotos = $$('[data-vitrine] img'), itens = $$('[data-item]');
fotos.forEach((f, i) => { f.style.zIndex = i; });
if (calmo) {
  const troca = i => fotos.forEach((f, j) => { f.style.visibility = j === i ? 'visible' : 'hidden'; });
  troca(0); itens.forEach((it, i) => new IntersectionObserver(([e]) => { if (e.isIntersecting) troca(i); }, { rootMargin: '-60% 0px -30% 0px' }).observe(it));
} else {
  itens.forEach((it, i) => { if (i) gsap.fromTo(fotos[i], { clipPath: 'polygon(100% 0%,130% 0%,130% 100%,118% 100%)' }, { clipPath: 'polygon(-18% 0%,130% 0%,130% 100%,0% 100%)', ease: 'none', scrollTrigger: { trigger: it, start: () => `top ${innerWidth < 900 && innerHeight > innerWidth ? '100%' : '92%'}`, end: () => `top ${innerWidth < 900 && innerHeight > innerWidth ? '56%' : '32%'}`, scrub: .4, invalidateOnRefresh: true } }); });
  $$('[data-sobe]').forEach(t => gsap.fromTo(t, { clipPath: 'inset(0% 0% 100% 0%)', y: '.6em' }, { clipPath: 'inset(-5% -5% -15% 0%)', y: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: t, start: 'top 88%' } }));
  gsap.fromTo('[data-rolo] img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '[data-rolo]', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.loja__linha .m-teto', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.loja', start: 'top 85%', end: 'top 25%', scrub: .5 } });
}

const abre = () => { if (window.__pronto) return; window.__pronto = true; document.documentElement.classList.add('js'); ScrollTrigger.refresh(); if (calmo) return; if (scrollY < 50) entrada(); else { luzCapa.m = 130; pintaCapa(); } };
Promise.race([Promise.all([document.fonts.ready, $('[data-luz]').decode().catch(() => {})]), new Promise(r => setTimeout(r, 4000))]).then(abre);
addEventListener('load', () => ScrollTrigger.refresh());
