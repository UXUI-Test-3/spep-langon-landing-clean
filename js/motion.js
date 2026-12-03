/* =========================================================
   SPEP LangON — 클린 랜딩 GSAP motion (Figma 353:13315)
   참고: toss.im 인터랙션 패턴
   - 줄 단위 마스크 리빌 (아래에서 올라오는 헤드라인)
   - 스크롤에 맞춰 화면을 채우는 사진 (clip 확장 + 줌아웃)
   - 스크롤로 커지는 다이아몬드 마스크
   - 왼쪽에서 채워지는 컬러 패널
   - 요소마다 다른 속도의 패럴랙스, 가로로 흐르는 큰 영문 글자
   ========================================================= */
(() => {
  'use strict';

  const DESIGN_W = 1920;
  const EASE = 'power4.out';
  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- 1. 1920 캔버스를 뷰포트 너비에 맞춤 ---------- */
  function fitCanvas() {
    const z = window.innerWidth / DESIGN_W;
    root.style.setProperty('--z', z);
    root.style.setProperty('--vhd', `${window.innerHeight / z}px`);
    root.style.setProperty('--fit', Math.min(1, (window.innerHeight / z) / 1080));
  }
  fitCanvas();

  if (typeof window.gsap === 'undefined') {
    console.error('[motion] GSAP 로드 실패 — 정적 레이아웃으로 표시합니다.');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { fitCanvas(); ScrollTrigger.refresh(); }, 120);
  });

  /* ---------- 2. 헤더 · 인디케이터 ---------- */
  function setupChrome() {
    const gnb = $('#gnb');
    const indicator = $('#indicator');
    const bars = $$('#indicator i');
    const sections = $$('[data-theme]');
    const HEADER_PROBE = 40;   // 헤더 아래 지점(실제 px)

    const themeAt = (y) => {
      const sec = sections.find((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
      return sec ? sec : null;
    };

    let lastY = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      const top = themeAt(HEADER_PROBE);
      const dark = top ? top.dataset.theme === 'dark' : false;
      gnb.classList.toggle('is-dark', dark);
      gnb.classList.toggle('is-solid', !dark && y > 10);
      gnb.classList.toggle('is-hidden', y > lastY && y > 600);
      lastY = y;

      const mid = themeAt(window.innerHeight / 2);
      if (mid) {
        const idx = Number(mid.dataset.ind || 7) - 1;
        bars.forEach((b, i) => b.classList.toggle('is-on', i === idx));
        indicator.classList.toggle('is-dark', mid.dataset.theme === 'dark');
        gsap.to(indicator, { autoAlpha: mid.classList.contains('footer') ? 0 : 1, duration: 0.3, overwrite: 'auto' });
      }
    };
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update, onRefresh: update });
    update();
  }

  /* ---------- 3. 공통 리빌: 섹션 헤드 ---------- */
  function headReveal(head, opts = {}) {
    const tl = gsap.timeline({ defaults: { ease: EASE }, ...opts });
    const eb = $('.eyebrow', head);
    const dia = eb && $('i', eb);
    if (eb) {
      tl.from(dia, { scale: 0, rotation: -90, duration: 0.8, ease: 'back.out(2.4)' }, 0)
        .from(eb, { autoAlpha: 0, x: -16, duration: 0.8 }, 0.05);
    }
    tl.from($$('.ln > span', head), { yPercent: 112, duration: 1.15, stagger: 0.1 }, 0.12);
    const p = $('.p18', head);
    if (p) tl.from(p, { autoAlpha: 0, y: 28, duration: 1, ease: 'power3.out' }, 0.42);
    return tl;
  }

  function setupReveals() {
    $$('[data-head]').forEach((head) => {
      headReveal(head, { scrollTrigger: { trigger: head, start: 'top 80%' } });
    });
    $$('[data-fade]').forEach((el) => {
      gsap.from(el, { autoAlpha: 0, y: 32, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
  }

  /* ---------- 4. 섹션별 모션 ---------- */

  // 01 Hero: 사진이 천천히 줌아웃되며 열리고, 카피가 줄 단위로 올라옴
  function hero() {
    const tl = gsap.timeline({ defaults: { ease: EASE } });
    tl.from('#heroMedia img', { scale: 1.18, duration: 2.6, ease: 'expo.out' }, 0)
      .from('.hero__overlay', { autoAlpha: 0, duration: 1.6, ease: 'power2.out' }, 0)
      .from('.hero__title .ln > span', { yPercent: 112, duration: 1.25, stagger: 0.12 }, 0.3)
      .from('.hero__sub .ln > span', { yPercent: 112, duration: 1, stagger: 0.07 }, 0.6)
      .from('.hero__cta', { autoAlpha: 0, y: 24, duration: 0.9 }, 0.9)
      .from('#heroBar > *', { autoAlpha: 0, y: 14, duration: 0.9, stagger: 0.1 }, 1.05)
      .from('#gnb .gnb__inner', { autoAlpha: 0, y: -20, duration: 1 }, 0.4);

    const st = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('#heroMedia img', { yPercent: 14, scale: 1.06, ease: 'none', scrollTrigger: st });
    gsap.to('#heroCopy', { y: -160, autoAlpha: 0, ease: 'none', scrollTrigger: { ...st, end: '70% top' } });
    gsap.to('#heroBar', { autoAlpha: 0, ease: 'none', scrollTrigger: { ...st, end: '25% top' } });
  }

  // 02 Why: 패널이 아래에서 마스크로 열리고, 말풍선이 톡톡 튀어나옴
  function why() {
    const panels = $$('.why .panel');
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.why__grid', start: 'top 82%' } });
    tl.fromTo(panels,
      { clipPath: 'inset(100% 0% 0% 0% round 12px)', y: 60 },
      { clipPath: 'inset(0% 0% 0% 0% round 12px)', y: 0, duration: 1.3, stagger: 0.14, ease: 'expo.out' })
      .from($$('.why .bubble'), { scale: 0.6, autoAlpha: 0, duration: 0.8, stagger: 0.07, ease: 'back.out(2)' }, 0.5)
      .from('.why__captions p', { autoAlpha: 0, y: 24, duration: 0.9, stagger: 0.12, ease: 'power3.out' }, 0.6);

    // 말풍선이 떠 있는 듯 천천히 흔들림
    $$('.why .bubble').forEach((b, i) => {
      gsap.to(b, { y: i % 2 ? 8 : -8, duration: 2.4 + (i % 3) * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.2 });
    });
    // 시계: 스크롤에 맞춰 바늘이 돌아감
    gsap.to('#clockMin', { rotation: '+=360', ease: 'none', scrollTrigger: { trigger: '.why', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.to('#clockHour', { rotation: '+=40', ease: 'none', scrollTrigger: { trigger: '.why', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  // 03 → 04 한 화면 전환: 화면을 덮던 사진이 줄어들며 마름모로 마스킹됨 (sticky + scrub)
  //  마스크(45° 정사각형)를 크게 키워 화면 전체를 덮은 상태에서 시작해 1배로 줄이고,
  //  안쪽 이미지는 반대로 키워 사진이 '화면 크기 → 마름모 크기'로 자연스럽게 작아지게 한다.
  const MASK_FROM = 4.1;                    // (1920 + 1080) / 760 보다 조금 크게 → 화면 전체를 덮음
  const IMG_FROM = (1920 / 1144) / MASK_FROM; // 시작 시 화면에서 사진 폭이 1920 이 되도록
  function morph() {
    const sec = $('#morph');
    gsap.set('#morphMask', { rotation: 45, scale: MASK_FROM });
    gsap.set('#morphImg', { rotation: -45, scale: IMG_FROM });
    gsap.set('#headB .ln > span', { yPercent: 112 });
    gsap.set(['#headB .eyebrow', '#bodyB'], { autoAlpha: 0 });

    // 진입: 사진 위 카피가 줄 단위로 올라옴
    headReveal($('#headA'), { scrollTrigger: { trigger: sec, start: 'top 70%' } });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.8,
        onUpdate: (self) => { sec.dataset.theme = self.progress > 0.42 ? 'light' : 'dark'; },
      },
    });
    tl.to('#headA .ln > span', { yPercent: -130, duration: 160, stagger: 30, ease: 'power2.in' }, 80)
      .to(['#headA .eyebrow', '#headA .p18'], { autoAlpha: 0, y: -24, duration: 160, ease: 'power2.in' }, 80)
      .to('#morphOverlay', { opacity: 0, duration: 350, ease: 'power1.inOut' }, 150)
      .to('#morphMask', { scale: 1, duration: 580, ease: 'power2.inOut' }, 120)
      .to('#morphImg', { scale: 1, duration: 580, ease: 'power2.inOut' }, 120)
      .to('#morphB', { opacity: 1, duration: 150, ease: 'power1.inOut' }, 470)
      .fromTo('#headB .eyebrow', { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 100, ease: 'power3.out', immediateRender: false }, 620)
      .fromTo('#headB .ln > span', { yPercent: 112 }, { yPercent: 0, duration: 170, stagger: 40, ease: 'power3.out', immediateRender: false }, 650)
      .fromTo('#bodyB', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 120, ease: 'power2.out', immediateRender: false }, 760)
      .to({}, { duration: 120 }, 880);
  }

  // 05 Works: 컬러 블록이 왼쪽에서 채워지고, 글자와 UI 타일이 차례로 들어옴
  function works() {
    $$('.wpanel').forEach((p) => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, scrollTrigger: { trigger: p, start: 'top 82%' } });
      tl.from($('.wpanel__block', p), { scaleX: 0, duration: 1.2 }, 0)
        .from($('.wpanel__no', p), { autoAlpha: 0, y: 12, duration: 0.8 }, 0.35)
        .from($('.wpanel__en', p), { autoAlpha: 0, y: 40, duration: 1 }, 0.4)
        .from([$('.wpanel__ko', p), $('.wpanel__desc', p)], { autoAlpha: 0, x: 40, duration: 1, stagger: 0.08 }, 0.3)
        .from($('.wpanel__tile', p), { autoAlpha: 0, y: 50, scale: 0.96, duration: 1.1 }, 0.45);
    });
  }

  // 06 → 07 한 화면 전환 (sticky + scrub)
  //  배경 네이비 → 블루, "How" 글자가 흐르다 사라지고, 제목이 위로 빠진 뒤 새 제목이 올라옴.
  //  물음표는 돌며 작아지고, S 말풍선이 돌며 커짐. 유리 필은 블루로 바뀔 때 나타나 흐름.
  function howWhat() {
    const sec = $('#hw');
    const pills = $$('#hw .pill');
    gsap.set('#headWhat .ln > span', { yPercent: 112 });
    gsap.set(['#headWhat .eyebrow', '#headWhat .p18', '#whatBubble'], { autoAlpha: 0 });
    gsap.set(pills, { autoAlpha: 0 });
    gsap.set('#ghostWhat', { autoAlpha: 0 });

    // 진입: How 제목과 물음표가 들어옴
    headReveal($('#headHow'), { scrollTrigger: { trigger: sec, start: 'top 70%' } });
    gsap.from('#howQ img', { autoAlpha: 0, y: 160, scale: 0.7, rotation: -20, duration: 1.6, ease: 'expo.out',
      scrollTrigger: { trigger: sec, start: 'top 60%' },
      onComplete: () => gsap.to('#howQ img', { y: -14, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }) });
    gsap.to('#whatBubble img', { y: -12, rotation: 2, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.8 },
    });
    tl.fromTo('#ghostHow', { xPercent: 12 }, { xPercent: -18, duration: 520 }, 0)
      .to('#ghostHow', { autoAlpha: 0, duration: 200, ease: 'power1.in' }, 320)
      // 배경 글자 교체: How 가 흐르며 사라지고, What 이 같은 자리에서 흐르며 나타남
      .fromTo('#ghostWhat', { autoAlpha: 0, xPercent: 14 }, { autoAlpha: 1, duration: 220, ease: 'power1.out', immediateRender: false }, 470)
      .fromTo('#ghostWhat', { xPercent: 14 }, { xPercent: 0, duration: 410, immediateRender: false }, 470)
      .to('#hwBg', { opacity: 1, duration: 300, ease: 'power1.inOut' }, 300)
      // 제목 교체
      .to('#headHow .ln > span', { yPercent: -130, duration: 150, ease: 'power2.in' }, 280)
      .to('#headHow .eyebrow', { autoAlpha: 0, y: -16, duration: 150, ease: 'power2.in' }, 280)
      .fromTo('#headWhat .eyebrow', { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 120, ease: 'power3.out', immediateRender: false }, 470)
      .fromTo('#headWhat .ln > span', { yPercent: 112 }, { yPercent: 0, duration: 170, ease: 'power3.out', immediateRender: false }, 490)
      .fromTo('#headWhat .p18', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 150, ease: 'power2.out', immediateRender: false }, 560)
      // 아이콘 교체
      .to('#howQ', { scale: 0.45, rotation: 70, autoAlpha: 0, duration: 280, ease: 'power2.in' }, 300)
      .fromTo('#whatBubble', { scale: 0.55, rotation: -30, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 300, ease: 'power3.out', immediateRender: false }, 480)
      .to({}, { duration: 120 }, 880);
    // 유리 필: 블루로 바뀔 때 나타나 각자 다른 방향으로 흐름
    pills.forEach((p) => {
      const px = Number(p.dataset.px) || 0;
      tl.fromTo(p, { autoAlpha: 0 }, { autoAlpha: 0.3, duration: 200, ease: 'power1.out', immediateRender: false }, 420)
        .fromTo(p, { x: -px * 2, y: Math.abs(px) }, { x: 0, y: 0, duration: 580, ease: 'power2.out', immediateRender: false }, 300);  // 전환 끝에 Figma 위치로
    });
  }

  // 08 Courses: 큰 "Courses" 가 흐르고, 카드가 차례로 올라온 뒤 태그가 톡톡
  function courses() {
    gsap.fromTo('#ghostCourses', { xPercent: 10 }, { xPercent: -14, ease: 'none',
      scrollTrigger: { trigger: '#xp', start: 'top bottom', end: () => `top+=${(659 - window.innerHeight / (window.innerWidth / DESIGN_W) / 2) * (window.innerWidth / DESIGN_W)} top`, scrub: true, invalidateOnRefresh: true } });
    const cards = $$('.ccard');
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.courses__cards', start: 'top 82%' } });
    tl.from(cards, { y: 140, autoAlpha: 0, duration: 1.3, stagger: 0.12, ease: 'expo.out' })
      .from($$('.ccard__img img'), { scale: 1.2, duration: 1.6, stagger: 0.12, ease: 'expo.out' }, 0)
      .from($$('.ccard__tags span'), { autoAlpha: 0, y: 10, duration: 0.5, stagger: 0.015, ease: 'power2.out' }, 0.6);
  }

  // 08 → 09 → 10 한 화면 전환 (sticky + scrub) — 단위: 스크롤 px (디자인 기준, 2600)
  //  ① 비즈니스 카드 사진 자리에서 같은 사진이 화면 전체로 커짐 (clip 확장 + 이미지 배율)
  //  ② 사진 화면에서 Contact 가 아래에서 올라옴 (사진과 함께 위로 760px 이동 = 스크롤과 같은 느낌)
  const CARD = { left: 723, width: 475, height: 314 };    // 353:13612 의 보이는 영역 (가운데 x 960.5)
  function xpSection() {
    const sec = $('#xp');
    const vhd = () => window.innerHeight / (window.innerWidth / DESIGN_W);
    const insetV = () => vhd() / 2 - CARD.height / 2;      // 화면 위·아래에서 카드까지
    // 카드 안 사진(cover 475×314)과 화면 사진(cover 1920×vhd)의 배율 비
    const imgFrom = () => Math.max(475 / 1538, 314 / 1023) / Math.max(1920 / 1538, vhd() / 1023);
    const cardImg = $$('.ccard__img')[1];
    const others = ['#courses .head', '#ghostCourses', '.ccard:nth-child(1)', '.ccard:nth-child(3)', '.ccard:nth-child(2) .ccard__body'];

    gsap.set('#contactHead .ln > span', { yPercent: 112 });
    gsap.set(['#contactHead .eyebrow', '#contactHead .p18', '#contact .contact__cta', '#contact .qcard'], { autoAlpha: 0 });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: sec, start: () => `top+=${(659 - vhd() / 2) * (window.innerWidth / DESIGN_W)} top`,
        end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          sec.dataset.theme = p < 0.2 ? 'light' : p < 0.8 ? 'dark' : 'light';
          sec.dataset.ind = p < 0.2 ? 6 : 7;
          sec.classList.toggle('is-contact', p > 0.8);
        },
      },
    });
    // ① 카드 사진 → 풀블리드
    tl.set('#xpPhoto', { visibility: 'visible' }, 100)
      .set(cardImg, { visibility: 'hidden' }, 100)
      .fromTo('#xpPhoto',
        { clipPath: () => `inset(${insetV()}px ${1920 - CARD.left - CARD.width}px ${insetV()}px ${CARD.left}px round 10px)` },
        { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 1000, ease: 'power2.inOut', immediateRender: false }, 100)
      .fromTo('#xpImg', { scale: imgFrom }, { scale: 1, duration: 1000, ease: 'power2.inOut', immediateRender: false }, 100)
      .to(others, { autoAlpha: 0, y: -40, duration: 500, ease: 'power1.in' }, 150)
      .to('#xpOverlay', { opacity: 1, duration: 500, ease: 'power1.inOut' }, 600)
      // ② 사진 화면에서 Contact 로 스크롤
      .to('#xpScroller', { y: -760, duration: 900, ease: 'power1.inOut' }, 1500)
      .to('#xpImg', { yPercent: 12, duration: 900, ease: 'power1.inOut' }, 1500)
      .fromTo('#contactHead .eyebrow', { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 200, ease: 'power3.out', immediateRender: false }, 1950)
      .fromTo('#contactHead .ln > span', { yPercent: 112 }, { yPercent: 0, duration: 300, stagger: 60, ease: 'power3.out', immediateRender: false }, 1980)
      .fromTo(['#contactHead .p18', '#contact .contact__cta'], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 260, stagger: 60, ease: 'power2.out', immediateRender: false }, 2100)
      .fromTo('#contact .qcard', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 320, stagger: 50, ease: 'power3.out', immediateRender: false }, 1900)
      .to({}, { duration: 200 }, 2400);
  }

  function footer() {
    gsap.from('.footer [data-stagger] > *', { y: 40, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: '.footer', start: 'top 85%' } });
  }

  /* ---------- 5. 실행 ---------- */
  setupChrome();
  if (reduce) return;
  hero();
  setupReveals();
  why();
  morph();
  works();
  howWhat();
  courses();
  xpSection();
  footer();

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
