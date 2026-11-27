// DrRecord website. Four small behaviours, each with a plain fallback:
// the camera strip in the headline, the project-name line, the feature switches, the size slider.

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- reveal once on entry (never leaves content hidden) ----------
(() => {
	const targets = document.querySelectorAll("[data-reveal]");
	if (!("IntersectionObserver" in window)) {
		targets.forEach((el) => el.classList.add("is-in"));
		return;
	}
	const io = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				entry.target.classList.add("is-in");
				io.unobserve(entry.target);
			}
		},
		{ rootMargin: "0px 0px -10% 0px", threshold: 0.08 },
	);
	targets.forEach((el) => io.observe(el));
	window.addEventListener("load", () =>
		setTimeout(() => {
			targets.forEach((el) => {
				const r = el.getBoundingClientRect();
				if (r.top < innerHeight && r.bottom > 0) el.classList.add("is-in");
			});
		}, 2500),
	);
})();

// ---------- the camera strip ----------
// The same rule DrRecord's auto-follow uses: the camera holds still while the pointer stays in the
// centre half of the view, then eases toward it. On a touch screen, or when the pointer rests, a
// recorded path plays instead.
(() => {
	const hero = document.querySelector(".hero");
	const stage = document.querySelector(".strip-stage");
	const screen = document.querySelector(".screen");
	const pointer = document.querySelector(".pointer");
	const ripple = document.querySelector(".ripple");
	if (!hero || !stage || !screen) return;

	const W = 1280,
		H = 800,
		ZOOM = 2.2,
		DEAD = 0.5,
		TAU = 0.16;
	const cam = { x: 0.3, y: 0.5 };
	const p = { x: 0.3, y: 0.5 };
	let lastMove = -1e9;
	let last = performance.now();

	// A take through the form: email, card, expiry, pay, then the total.
	const path = [
		[0.27, 0.34, 0],
		[0.24, 0.46, 1],
		[0.18, 0.58, 1],
		[0.33, 0.58, 1],
		[0.27, 0.71, 1],
		[0.7, 0.62, 0],
		[0.62, 0.3, 0],
		[0.27, 0.34, 1],
	];
	const LEG = 1.6;
	const smooth = (u) => u * u * u * (u * (u * 6 - 15) + 10);
	let lastLeg = -1;
	function scripted(t) {
		const total = path.length * LEG;
		const tt = (t % total) / LEG;
		const i = Math.floor(tt);
		const a = path[i],
			b = path[(i + 1) % path.length];
		const u = smooth(Math.min(1, (tt - i) / 0.7));
		if (i !== lastLeg) {
			lastLeg = i;
		}
		if (u >= 1 && b[2] && clicked !== i) {
			clicked = i;
			click();
		}
		return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
	}
	let clicked = -1;

	function click() {
		if (!ripple) return;
		ripple.classList.remove("is-on");
		void ripple.offsetWidth;
		ripple.classList.add("is-on");
	}

	hero.addEventListener("pointermove", (e) => {
		if (e.pointerType !== "mouse") return;
		const r = hero.getBoundingClientRect();
		p.x = Math.min(0.98, Math.max(0.02, (e.clientX - r.left) / r.width));
		p.y = Math.min(0.98, Math.max(0.06, (e.clientY - r.top) / r.height));
		lastMove = performance.now();
	});
	hero.addEventListener("pointerdown", (e) => {
		if (e.pointerType === "mouse") click();
	});

	// The strip opens on load (it is above the fold), not on an observer.
	const strip = document.querySelector(".strip");
	setTimeout(() => strip?.classList.add("is-in"), 180);

	function frame(now, once) {
		const dt = Math.min(0.05, (now - last) / 1000);
		last = now;
		const sw = stage.clientWidth,
			sh = stage.clientHeight;
		if (sw > 0 && sh > 0) {
			if (now - lastMove > 2500 && !reduceMotion) {
				const [x, y] = scripted(now / 1000);
				p.x = x;
				p.y = y;
			}
			const s = (sw * ZOOM) / W;
			const halfX = 0.5 / ZOOM;
			const halfY = Math.min(0.5, sh / s / H / 2);
			const pull = (c, v, half) => c - Math.max(-half * DEAD, Math.min(half * DEAD, c - v));
			const tx = pull(p.x, cam.x, halfX),
				ty = pull(p.y, cam.y, halfY);
			const k = reduceMotion ? 1 : 1 - Math.exp(-dt / TAU);
			cam.x += (tx - cam.x) * k;
			cam.y += (ty - cam.y) * k;
			cam.x = Math.min(1 - halfX, Math.max(halfX, cam.x));
			cam.y = Math.min(1 - halfY, Math.max(halfY, cam.y));
			const ox = sw / 2 - cam.x * W * s;
			const oy = sh / 2 - cam.y * H * s;
			screen.style.transform = `translate(${ox}px, ${oy}px) scale(${s})`;
			const px = p.x * W,
				py = p.y * H;
			if (pointer) pointer.style.transform = `translate(${px - 3}px, ${py - 2}px)`;
			if (ripple) {
				ripple.style.left = `${px}px`;
				ripple.style.top = `${py}px`;
			}
		}
		if (!once) requestAnimationFrame(frame);
	}
	frame(performance.now(), true);
	window.addEventListener("resize", () => frame(performance.now(), true));
	requestAnimationFrame(frame);
})();

// ---------- the project-name line ----------
(() => {
	const input = document.getElementById("take-name");
	const caret = document.querySelector(".type-caret");
	const out = document.querySelector('[data-out="export"]');
	if (!input) return;
	// A hidden twin of the line, so the caret sits after the last letter in the real face.
	const twin = document.createElement("span");
	twin.className = "type-line";
	twin.setAttribute("aria-hidden", "true");
	Object.assign(twin.style, {
		position: "fixed",
		visibility: "hidden",
		whiteSpace: "pre",
		width: "auto",
		left: "-200vw",
		top: "0",
		pointerEvents: "none",
	});
	input.parentElement.appendChild(twin);

	// The editor names an export after the project: anything but letters, digits, - and _ becomes _.
	const safe = (v) =>
		(v || "DrRecord")
			.replace(/[^a-z0-9-_]+/gi, "_")
			.replace(/^_+|_+$/g, "")
			.slice(0, 60) || "export";

	function update() {
		if (out) out.textContent = `${safe(input.value)}.mp4`;
		if (!caret) return;
		twin.textContent = input.value;
		const w = twin.getBoundingClientRect().width - input.scrollLeft;
		caret.style.left = `${Math.min(input.clientWidth - 6, w + 4)}px`;
	}
	input.addEventListener("input", update);
	input.addEventListener("scroll", update);
	window.addEventListener("resize", update);
	document.fonts?.ready.then(update);
	document.querySelectorAll("[data-example]").forEach((b) =>
		b.addEventListener("click", () => {
			input.value = b.dataset.example;
			update();
			input.focus();
		}),
	);
	update();
})();

// ---------- feature switches ----------
document.querySelectorAll(".band .switch").forEach((sw) => {
	sw.addEventListener("click", () => {
		const on = sw.getAttribute("aria-checked") !== "true";
		sw.setAttribute("aria-checked", String(on));
		sw.closest(".band")?.classList.toggle("is-on", on);
	});
});

// ---------- the size slider ----------
(() => {
	const range = document.getElementById("minutes");
	const label = document.getElementById("minutes-out");
	const fig = document.getElementById("figure");
	const unit = document.getElementById("unit");
	if (!range || !fig) return;
	const BYTES_PER_SECOND = 48000 * 2 * 2;
	function update() {
		const minutes = Number(range.value);
		const mb = (minutes * 60 * BYTES_PER_SECOND) / 1e6;
		if (label)
			label.textContent =
				minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
		if (mb >= 1000) {
			fig.textContent = (mb / 1000).toFixed(1);
			unit.textContent = "GB";
		} else {
			fig.textContent = Math.round(mb).toString();
			unit.textContent = "MB";
		}
	}
	range.addEventListener("input", update);
	update();
})();
