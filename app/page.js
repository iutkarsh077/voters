"use client";

import { useEffect, useRef, useState } from "react";
import { PEOPLE, SHARE_URL, SHARE_TEXT } from "@/config";
import { getFingerprint } from "@/lib/fingerprint";

const SIDES = ["L", "R"];
const BURST = { L: ["🔥", "💖", "😂", "✨"], R: ["💀", "🌊", "😭", "⚡"] };

export default function Home() {
  const [counts, setCounts] = useState({ L: 0, R: 0 });
  const [votedFor, setVotedFor] = useState(null);
  const [ready, setReady] = useState(false);
  const [imgOk, setImgOk] = useState({ L: false, R: false });
  const [toastMsg, setToastMsg] = useState("");
  const [pop, setPop] = useState(null);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const shareDlg = useRef(null);
  const shareUrl = useRef(SHARE_URL);

  const fp = useRef(null);
  const audio = useRef({});
  const toastTimer = useRef();
  const voting = useRef(false); // instant lock: blocks a fast double-tap before React re-renders

  useEffect(() => {
    // Sounds: one element per side, loaded up front so the tap plays instantly.
    for (const s of SIDES) {
      const a = new Audio(PEOPLE[s].sound);
      a.preload = "auto";
      a.load();
      audio.current[s] = a;
    }
    // Photos: show the emoji until the image actually loads.
    for (const s of SIDES) {
      const img = new Image();
      img.onload = () => setImgOk((o) => ({ ...o, [s]: true }));
      img.src = PEOPLE[s].image;
    }

    if (!shareUrl.current) shareUrl.current = window.location.origin + "/";
    setCanShare(typeof navigator.share === "function");

    fp.current = getFingerprint();
    fetch("/api/status", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fp: fp.current }),
    })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || "status " + r.status);
        if (d.counts) setCounts(d.counts);
        setVotedFor(d.votedFor ?? null);
      })
      .catch(() => toast("server's having a moment 😵 votes may not count rn"))
      .finally(() => setReady(true));

    return () => SIDES.forEach((s) => audio.current[s]?.pause());
  }, []);

  function toast(msg) {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 2200);
  }

  function openShare() {
    setCopied(false);
    shareDlg.current?.showModal();
  }

  async function copyLink() {
    const url = shareUrl.current;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Older/in-app browsers: copy via a hidden, selected text field.
      const t = document.createElement("textarea");
      t.value = url;
      t.setAttribute("readonly", "");
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      try { document.execCommand("copy"); } catch {}
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function nativeShare() {
    navigator.share?.({ title: "WHO YOU WITH?", text: SHARE_TEXT, url: shareUrl.current }).catch(() => {});
  }

  // Must run synchronously inside the tap, before any await, or phones block it.
  function playSound(side) {
    const other = audio.current[side === "L" ? "R" : "L"];
    if (other) { other.pause(); try { other.currentTime = 0; } catch {} }

    let a = audio.current[side];
    if (!a) a = audio.current[side] = new Audio(PEOPLE[side].sound);
    try { a.currentTime = 0; } catch {}
    const p = a.play();
    if (p) {
      p.catch(() => {
        // Retry once with a fresh element (fixes stuck elements on some Android browsers).
        const fresh = new Audio(PEOPLE[side].sound);
        audio.current[side] = fresh;
        fresh.play().catch(() => toast("🔇 sound blocked: turn off silent mode / raise volume"));
      });
    }
  }

  function burst(el, side) {
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      const s = document.createElement("span");
      s.className = "burst";
      s.textContent = BURST[side][i % 4];
      s.style.left = r.left + r.width / 2 + "px";
      s.style.top = r.top + "px";
      s.style.setProperty("--dx", Math.random() * 240 - 120 + "px");
      s.style.setProperty("--dy", -Math.random() * 260 - 40 + "px");
      s.style.setProperty("--rot", Math.random() * 360 - 180 + "deg");
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1000);
    }
  }

  async function vote(side, e) {
    playSound(side);
    const el = e.currentTarget;

    if (votedFor) {
      toast(`you already voted for ${PEOPLE[votedFor].name} 🫡 1 device = 1 vote`);
      return;
    }
    if (voting.current || !ready) return;
    voting.current = true;
    try {
      const r = await fetch("/api/vote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ side, fp: fp.current }),
      });
      const d = await r.json().catch(() => ({}));
      if (d.counts) setCounts(d.counts);
      if (r.ok) {
        setVotedFor(side);
        setPop(side);
        setTimeout(() => setPop(null), 400);
        burst(el, side);
        navigator.vibrate?.(30);
        toast(`+1 for ${PEOPLE[side].name} 🫡`);
        // Let the stamp + emoji burst land before the dialog covers them.
        setTimeout(openShare, 1100);
      } else if (r.status === 409) {
        setVotedFor(d.votedFor);
        toast(`nice try 💀 this device already voted${d.votedFor ? ` for ${PEOPLE[d.votedFor].name}` : ""}`);
      } else if (r.status === 429) {
        toast("too many votes from this network rn 🚦 try again in a bit");
      } else {
        toast("vote didn't go through, try again 😵");
      }
    } catch {
      toast("no internet? vote didn't go through 😵");
    } finally {
      voting.current = false;
    }
  }

  const total = counts.L + counts.R;
  const pl = total ? Math.round((counts.L / total) * 100) : 50;

  const TICKER = [
    <span key="a"><b>LIVE</b> · who’s winning the internet</span>,
    <span key="b">1 phone = 1 vote</span>,
    <span key="c"><b>NO</b> rigging bestie</span>,
    <span key="d">sound on 🔊</span>,
  ];

  return (
    <>
      <div className="ticker" aria-hidden="true">
        <div className="track">{TICKER}{TICKER.map((t) => ({ ...t, key: t.key + "2" }))}</div>
      </div>

      <main className="wrap">
        <p className="kicker"><span className="dot" /> live poll · {total} {total === 1 ? "vote" : "votes"} in</p>
        <h1>Who you <mark>with?</mark></h1>
        <p className="scribble">pick ur fighter ↓</p>

        <section className="arena">
          {SIDES.map((s) => (
            <div
              key={s}
              className={`card ${s.toLowerCase()} ${pop === s ? "bump" : ""} ${votedFor && votedFor !== s ? "lost" : ""}`}
            >
              <span className="tape" />
              <div className="photo">
                <span className="count">{counts[s]}<small>{counts[s] === 1 ? "vote" : "votes"}</small></span>
                {imgOk[s] ? <img src={PEOPLE[s].image} alt={PEOPLE[s].name} /> : PEOPLE[s].emoji}
                {votedFor === s && <span className="stamp">Voted</span>}
              </div>
              <span className="name">{PEOPLE[s].name}</span>
              <div className="links">
                {PEOPLE[s].links.map((l, i) => (
                  <a key={i} href={l.url} target="_blank" rel="noopener noreferrer">
                    {l.label}
                  </a>
                ))}
              </div>
            </div>
          ))}
          <div className="vs" aria-hidden="true">
            <svg viewBox="0 0 100 100">
              <polygon points={STAR} fill="#ffe14d" stroke="#111" strokeWidth="4" strokeLinejoin="round" />
            </svg>
            <span>VS</span>
          </div>
        </section>

        <div className="ballot">
          <p className="ballot-label">{votedFor ? "ur vote is locked in 🔒" : "tap a name to vote →"}</p>
          <div className={`vote ${votedFor ? "done" : ""}`}>
            {SIDES.map((s) => (
              <button
                key={s}
                className={`${s === "L" ? "bl" : "br"} ${votedFor === s ? "chosen" : ""}`}
                onClick={(e) => vote(s, e)}
              >
                <small>{votedFor === s ? "✓ your pick" : "vote"}</small>
                <strong>{PEOPLE[s].name}</strong>
              </button>
            ))}
          </div>
          <p className="hint">
            {!ready ? "loading…" : votedFor ? "tap the names to replay the sound" : "choose wisely. no takebacks 👀"}
          </p>
          {votedFor && (
            <button className="share-btn" onClick={openShare}>
              share the poll 📣
            </button>
          )}
        </div>

        <section className="score">
          <div className="score-top">
            <div className="big">{pl}%</div>
            <em>scoreboard</em>
            <div className="big r">{100 - pl}%</div>
          </div>
          <div className="bar"><i style={{ width: pl + "%" }} /></div>
          <p className="total">{total} total {total === 1 ? "vote" : "votes"}</p>
        </section>

        <p className="foot">1 phone = 1 vote. we checked. 🫵</p>

        <div className={`toast ${toastMsg ? "show" : ""}`}>{toastMsg}</div>

        <dialog
          ref={shareDlg}
          className="share"
          aria-labelledby="share-title"
          onClick={(e) => e.target === e.currentTarget && shareDlg.current.close()}
        >
          <div className="share-in">
            <button className="share-x" onClick={() => shareDlg.current.close()} aria-label="Close">✕</button>
            <h2 id="share-title">vote locked 🔒</h2>
            <p>now drag ur friends into this 👇</p>
            <div className="share-link">
              <input
                readOnly
                value={shareUrl.current || SHARE_URL}
                onFocus={(e) => e.target.select()}
                aria-label="Poll link"
              />
              <button onClick={copyLink} className={copied ? "ok" : ""}>
                {copied ? "copied ✓" : "copy"}
              </button>
            </div>
            <div className="share-row">
              {canShare && <button onClick={nativeShare}>share…</button>}
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT} ${shareUrl.current || SHARE_URL}`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
              <a
                href={`https://x.com/intent/post?text=${encodeURIComponent(SHARE_TEXT)}&url=${encodeURIComponent(shareUrl.current || SHARE_URL)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                X
              </a>
            </div>
          </div>
        </dialog>
      </main>
    </>
  );
}

// 14-point starburst for the VS badge
const STAR = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
  const r = i % 2 ? 36 : 48;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");
