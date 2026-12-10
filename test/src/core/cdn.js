// Script loading from a list of CDN mirrors: the first mirror to answer wins.
// The script is fetched as text and only then executed, so a mirror that answers after its
// timeout was aborted can never run (a late <script src> would execute a second copy and
// redeclare the loader's globals).

export function loadScript(bases, file, timeout, rounds = 2) {
  return new Promise((res, rej) => {
    let i = 0, won = false;
    const ctrls = [];
    // one mirror failing once is usually a dropped connection, not a dead CDN — so try every mirror again
    const last = bases.length * rounds;
    const attempt = () => {
      if (won) return;
      if (i >= last) return rej(new Error("cdn: " + file));
      const base = bases[i++ % bases.length];
      const c = new AbortController();
      ctrls.push(c);
      // covers headers and body: a mirror may answer quickly and then stall the body
      const timer = setTimeout(() => { if (!won) { c.abort(); attempt(); } }, timeout);
      fetch(base + file)
        .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
        .then((text) => {
          if (won) return;
          won = true;
          clearTimeout(timer);
          ctrls.forEach((x) => x.abort());
          const s = document.createElement("script");
          const url = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
          s.src = url;
          s.onload = () => { URL.revokeObjectURL(url); res(base); };
          s.onerror = () => rej(new Error("cdn eval: " + file));
          document.head.appendChild(s);
        })
        .catch(() => { clearTimeout(timer); attempt(); });
    };
    attempt();
  });
}
