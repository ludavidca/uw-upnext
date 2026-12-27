"use client";
// Load intro (from the prototype): the U draws, then the W; "Upnext" slides out from behind the mark while the
// lockup re-centres; then the lockup glides and shrinks onto the real top-bar logo, which takes over on the
// last frame. About 1 s, once per session, any tap or key skips it, never under reduced motion.
//
// No flash and no LCP cost: IntroScript decides before first paint and sets html.intro-on, which shows this
// cover (server-rendered, hidden otherwise). The page renders underneath at full opacity the whole time; the
// cover only sits over it, then fades.
import { useEffect, useRef } from "react";

const KEY = "upnext-intro";

/** Inline in <head>: play once per session (?intro forces it, ?intro=0 skips it), never under reduced motion;
 *  a safety net lifts the cover at 3 s if the script never runs. */
export function IntroScript() {
  const js = `(function(){try{var d=document.documentElement;
var q=location.search;if(/[?&]intro=0/.test(q))return;
if(!/[?&]intro\\b/.test(q)&&sessionStorage.getItem('${KEY}')==='1')return;
sessionStorage.setItem('${KEY}','1');
if(matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate)return;
d.classList.add('intro-on');setTimeout(function(){d.classList.remove('intro-on')},6000)}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}

// [delay, duration] in ms. Owner-tuned pacing: the U·W draws quickly, "Upnext" takes its time to arrive,
// then the lockup rises and glides into the bar at an unhurried pace while the cover lifts.
const T = {
  u: [0, 500], w: [280, 500],
  word: [700, 1300],
  glide: [1900, 1400], rise: [1900, 1100],
  bg: [2400, 900], main: [2700, 900],
} as const;
const END = 3300; // the glide's end: the lockup lands in the top bar
const EXPO = "cubic-bezier(.16,1,.3,1)", DRAW = "cubic-bezier(.55,.05,.3,1)";
// the rise leads the glide, so the lockup is up in the bar before it slides left over the tabs
const GLIDE = "cubic-bezier(.65,0,.2,1)", RISE = "cubic-bezier(.2,.7,.1,1)";

function play(ov: HTMLElement): () => void {
  const root = document.documentElement;
  const lock = ov.querySelector<HTMLElement>(".intro-lock")!;
  const ly = ov.querySelector<HTMLElement>(".intro-y")!;
  const bg = ov.querySelector<HTMLElement>(".intro-bg")!;
  const logo = document.querySelector<HTMLElement>(".topbar .logo");
  const main = document.querySelector<HTMLElement>(".app-main");
  const anims: Animation[] = [];
  let done = false;

  const finish = () => {
    if (done) return;
    done = true;
    root.classList.remove("intro-on");
    removeEventListener("pointerdown", skip, true);
    removeEventListener("keydown", skip, true);
  };
  function skip(e: Event) {
    if (done) return;
    if (e.type === "pointerdown") {
      // the tap only skips; it doesn't also click whatever is underneath
      const eat = (ev: Event) => {
        ev.preventDefault();
        ev.stopPropagation();
      };
      addEventListener("click", eat, { capture: true, once: true });
      setTimeout(() => removeEventListener("click", eat, true), 500);
    }
    anims.forEach((a) => a.finish());
    finish();
  }

  const R = logo?.getBoundingClientRect();
  if (!logo || !R?.width) {
    finish(); // no top-bar logo at this size (phone /search): nothing to dock into
    return () => {};
  }
  addEventListener("pointerdown", skip, true);
  addEventListener("keydown", skip, true);

  const K = Math.max(1.8, Math.min(4.4, (innerWidth * 0.5) / R.width));
  lock.style.left = `${R.left}px`;
  lock.style.top = `${R.top}px`;
  lock.style.fontSize = `${18 * K}px`;
  const mark = lock.querySelector<SVGElement>(".mark")!;
  const cx = innerWidth / 2, cy = innerHeight / 2, lh = R.height * K;
  // x and scale live on the lockup, y on its wrapper: the glide rises into the bar first, then slides left,
  // so it never crosses the page's headline. Both end at identity x scale(1/K): exactly the real logo.
  const tf = (x: number, k = 1) => `translate(${x.toFixed(1)}px,0) scale(${k})`;
  const ty = (y: number) => `translateY(${y.toFixed(1)}px)`;
  const Y1 = cy - (R.top + lh / 2);
  const P1 = tf(cx - (R.left + mark.getBoundingClientRect().width / 2));
  lock.style.transform = P1;
  ly.style.transform = ty(Y1);
  lock.classList.add("on");

  const T0 = document.timeline.currentTime;
  const run = (el: Element, kf: Keyframe[], [delay, duration]: readonly [number, number], easing: string, fill: FillMode = "both") => {
    const a = el.animate(kf, { delay, duration, easing, fill });
    if (T0 != null) a.startTime = T0; // all on one clock, even the ones started after the font wait
    anims.push(a);
    return a;
  };
  run(lock.querySelector(".m-u")!, [{ strokeDashoffset: 1.12 }, { strokeDashoffset: 0 }], T.u, DRAW);
  run(lock.querySelector(".m-w")!, [{ strokeDashoffset: 1.12 }, { strokeDashoffset: 0 }], T.w, DRAW);
  const safety = setTimeout(finish, END + 1600);

  // The rest needs the wordmark's real width, so wait (briefly) for the display font first.
  const wcs = getComputedStyle(logo.querySelector(".wordmark")!);
  const fontReady = Promise.race([
    document.fonts.load(`${wcs.fontWeight} ${18 * K}px ${wcs.fontFamily}`).catch(() => {}),
    new Promise((r) => setTimeout(r, 420)),
  ]);
  fontReady.then(() => {
    if (done) return;
    const lw = lock.offsetWidth; // untransformed width
    const P2 = tf(cx - (R.left + lw / 2));
    const R2 = logo.getBoundingClientRect(); // re-measure: the font may have changed the bar
    const P3 = tf(R2.left - R.left, 1 / K), Y3 = R2.top - R.top;
    run(lock.querySelector(".wordmark")!, [{ opacity: 0, transform: "translateX(-.5em) scale(.94)" }, { opacity: 1, transform: "none" }], T.word, EXPO);
    run(lock, [
      { transform: P1, offset: 0 },
      { transform: P1, offset: T.word[0] / END, easing: EXPO },
      { transform: P2, offset: T.glide[0] / END, easing: GLIDE },
      { transform: P3, offset: 1 },
    ], [0, END], "linear");
    run(ly, [{ transform: ty(Y1) }, { transform: ty(Y3) }], T.rise, RISE);
    run(bg, [{ opacity: 1 }, { opacity: 0 }], T.bg, "cubic-bezier(.4,0,1,1)");
    // the page settles up into place as the cover lifts (transform only: it's painted, and counted, all along)
    if (main) run(main, [{ transform: "translateY(14px)" }, { transform: "none" }], T.main, EXPO, "backwards");
    Promise.all(anims.map((a) => a.finished)).then(finish, finish);
  });

  return () => {
    done = true; // unmounted mid-play (React dev remounts effects once): stop without touching the class
    clearTimeout(safety);
    removeEventListener("pointerdown", skip, true);
    removeEventListener("keydown", skip, true);
    anims.forEach((a) => a.cancel());
  };
}

/** The cover and lockup. Hidden unless html.intro-on; plays once on mount. */
export default function Intro() {
  const ov = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ov.current || !document.documentElement.classList.contains("intro-on")) return;
    return play(ov.current);
  }, []);
  return (
    <div className="intro" ref={ov} aria-hidden="true">
      <div className="intro-bg" />
      <div className="intro-y">
        <div className="intro-lock logo">
          <svg className="mark" viewBox="4 5 47.4 17">
            <path className="m-u" pathLength={1} d="M4 5v8.6a8.4 8.4 0 0 0 16.8 0V5" />
            <path className="m-w" pathLength={1} d="M29.6 5l5.3 17 5.6-11.5 5.6 11.5 5.3-17" />
          </svg>
          <span className="wordmark">Upnext</span>
        </div>
      </div>
    </div>
  );
}
