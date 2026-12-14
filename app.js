var w = {
    get(e, t = null) {
      try {
        let n = localStorage.getItem("watcher." + e);
        return n == null ? t : JSON.parse(n);
      } catch {
        return t;
      }
    },
    set(e, t) {
      try {
        t == null ? localStorage.removeItem("watcher." + e) : localStorage.setItem("watcher." + e, JSON.stringify(t));
      } catch {}
    }
  },
  T = {
    get syncProgress() {
      return w.get("pref.sync", !0);
    },
    set syncProgress(e) {
      w.set("pref.sync", e);
    },
    get onlyWorking() {
      return w.get("pref.onlyWorking", !0);
    },
    set onlyWorking(e) {
      w.set("pref.onlyWorking", e);
    },
    get subLang() {
      return w.get("pref.subLang", "");
    },
    set subLang(e) {
      w.set("pref.subLang", e);
    },
    get skip() {
      return w.get("pref.skip", 10);
    }
  },
  ae = () => new Date().toISOString(),
  x = e => e == null ? null : typeof e == "string" ? e : typeof e == "number" ? String(e) : null,
  We = e => {
    let t = parseInt(e, 10);
    return Number.isFinite(t) ? t : null;
  },
  G = e => {
    let t = x(e)?.trim();
    return t || null;
  };
function et(e) {
  if (!Number.isFinite(e) || e < 0) return "0:00";
  let t = Math.floor(e),
    n = Math.floor(t / 3600),
    s = Math.floor(t % 3600 / 60),
    r = t % 60;
  return n ? `${n}:${String(s).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${s}:${String(r).padStart(2, "0")}`;
}
function oe(e) {
  return {
    movie: "Movie",
    series: "Series",
    tv: "TV",
    channel: "Channel"
  }[e] || (e ? e[0].toUpperCase() + e.slice(1) : "");
}
async function P(e, t = {}, n = 2e4) {
  let s = new AbortController(),
    r = setTimeout(() => s.abort(), n);
  try {
    let i = await fetch(e, {
      ...t,
      signal: s.signal
    });
    if (!i.ok) {
      let o = new Error("HTTP " + i.status);
      throw o.status = i.status, o;
    }
    return await i.json();
  } finally {
    clearTimeout(r);
  }
}
var j = class extends Error {
  constructor(t, n = 0) {
    super(t), this.code = n;
  }
  get sessionExpired() {
    return this.code === 1 || /session/i.test(this.message);
  }
};
// Watcher's own accounts answer the same calls as Stremio's account API. Their auth keys
// start with "w1_", so any call carrying one goes there (watcher-app/accounts-server).
const WATCHER_API = "https://watcher-accounts.danielayala.workers.dev/api/";
const isWatcherKey = k => typeof k === "string" && k.startsWith("w1_");
async function Y(e, t, base) {
  let n;
  base ||= isWatcherKey(t?.authKey) ? WATCHER_API : "https://api.strem.io/api/";
  const who = base === WATCHER_API ? "Watcher" : "Stremio";
  try {
    n = await P(base + e, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(t)
    }, 25e3);
  } catch (s) {
    throw new j(s.name === "AbortError" ? who + " took too long to answer." : "Couldn't reach " + who + ". Check your connection.");
  }
  if (n?.error) {
    let s = n.error;
    throw new j(typeof s == "string" ? s : s.message || who + " returned an error.", s.code || 0);
  }
  if (!("result" in (n || {}))) throw new j(who + " sent an unexpected response.");
  return n.result;
}
var $ = {
    async login(e, t) {
      let n = await Y("login", {
        type: "Login",
        email: e,
        password: t,
        facebook: !1
      });
      return {
        authKey: n.authKey,
        email: n.user?.email ?? e
      };
    },
    // A Watcher account: no Stremio account needed. New ones start with Cinemeta and OpenSubtitles.
    async watcherAccount(email, password, create) {
      let n = await Y(create ? "register" : "login", {email, password}, WATCHER_API);
      return {authKey: n.authKey, email: n.user?.email ?? email};
    },
    async deleteAccount(e) {
      await Y("deleteAccount", {authKey: e});
    },
    async setAddons(e, list) {
      await Y("addonCollectionSet", {type: "AddonCollectionSet", authKey: e, addons: list});
    },
    async userEmail(e) {
      try {
        return (await Y("getUser", {
          type: "GetUser",
          authKey: e
        }))?.email ?? null;
      } catch {
        return null;
      }
    },
    async logout(e) {
      try {
        await Y("logout", {
          type: "Logout",
          authKey: e
        });
      } catch {}
    },
    async createLinkCode() {
      let e = await P("https://link.stremio.com/api/v2/create?type=Create");
      if (!e?.result?.code) throw new j("Couldn't get a sign-in code.");
      return {
        code: e.result.code,
        link: e.result.link
      };
    },
    async readLinkCode(e) {
      try {
        return (await P("https://link.stremio.com/api/v2/read?type=Read&code=" + encodeURIComponent(e)))?.result?.authKey ?? null;
      } catch {
        return null;
      }
    },
    async addons(e) {
      let t = await Y("addonCollectionGet", {
        type: "AddonCollectionGet",
        authKey: e,
        update: !0
      });
      return Array.isArray(t?.addons) ? t.addons : [];
    },
    async library(e, t = []) {
      let n = await Y("datastoreGet", {
        authKey: e,
        collection: "libraryItem",
        ids: t,
        all: t.length === 0
      });
      return Array.isArray(n) ? n : [];
    },
    async putLibrary(e, t) {
      await Y("datastorePut", {
        authKey: e,
        collection: "libraryItem",
        changes: t
      });
    }
  },
  De = e => (e || []).map($t).filter(Boolean);
var Ls = v => Array.isArray(v) ? v : [],
  Ix = e => {
    try {
      return Ie(e);
    } catch {
      return null;
    }
  },
  Ar = v => Array.isArray(v) ? v.filter(s => typeof s == "string") : [];
function $t(e) {
  try {
    return $t0(e);
  } catch {
    return null;
  }
}
function $t0(e) {
  if (typeof e?.transportUrl != "string" || !e.manifest || typeof e.manifest != "object") return null;
  let t = e.manifest,
    n = (Array.isArray(t.resources) ? t.resources : []).map(r => typeof r == "string" ? {
      name: r,
      short: !0
    } : {
      name: r.name,
      short: !1,
      types: Array.isArray(r.types) ? Ar(r.types) : null,
      idPrefixes: Array.isArray(r.idPrefixes) ? Ar(r.idPrefixes) : null
    }).filter(r => typeof r.name == "string" && r.name),
    s = (Array.isArray(t.catalogs) ? t.catalogs : []).map(r => {
      if (typeof r?.type != "string" || !x(r.id)) return null;
      let i = Array.isArray(r.extra) ? r.extra.filter(d => typeof d?.name == "string") : [],
        o = new Set([...i.filter(d => d.isRequired).map(d => d.name), ...Ar(r.extraRequired)]),
        l = new Set([...i.map(d => d.name), ...Ar(r.extraSupported), ...o]);
      return {
        type: r.type,
        id: x(r.id),
        name: x(r.name),
        required: o,
        supported: l,
        genres: Ar(i.find(d => d.name === "genre")?.options),
        get isBoard() {
          return o.size === 0;
        },
        // Live sports and events go to the Live Sports section instead of Home rows.
        get isSports() {
          return ["sport", "sports", "events"].includes(r.type.toLowerCase());
        },
        get isSearchable() {
          return l.has("search") && [...o].every(d => d === "search");
        },
        get supportsSkip() {
          return l.has("skip");
        }
      };
    }).filter(Boolean);
  return {
    transportUrl: e.transportUrl,
    flags: e.flags || {},
    manifest: {
      id: x(t.id) || e.transportUrl,
      name: x(t.name) || "Addon",
      logo: G(t.logo),
      types: Ar(t.types),
      idPrefixes: Array.isArray(t.idPrefixes) ? Ar(t.idPrefixes) : null,
      resources: n,
      catalogs: s
    }
  };
}
function Be(e, t, n, s) {
  let r = e.manifest.resources.find(l => l.name === t);
  if (!r) return !1;
  let i = r.short ? e.manifest.types : r.types,
    o = r.short ? e.manifest.idPrefixes : r.idPrefixes;
  return !i || !i.includes(n) ? !1 : !o || o.length === 0 ? !0 : o.some(l => s.startsWith(l));
}
function Ce(e, t) {
  return `${t.name || e.manifest.name} \u2013 ${oe(t.type)}`;
}
function ve(e, t, n, s, r = []) {
  let i = e.transportUrl,
    o = i.lastIndexOf("/manifest.json");
  if (o < 0) return null;
  let l = `/${encodeURIComponent(t)}/${encodeURIComponent(n)}/${encodeURIComponent(s)}`;
  return r.length && (l += "/" + r.map(([d, u]) => `${encodeURIComponent(d)}=${encodeURIComponent(u)}`).join("&")), i.slice(0, o) + l + ".json";
}
var U = {
  async catalog(e, t, n = []) {
    let s = ve(e, "catalog", t.type, t.id, n);
    return s ? Ls((await P(s))?.metas).map(Ix).filter(Boolean) : [];
  },
  async meta(e, t, n) {
    for (let s of e) if (Be(s, "meta", t, n)) try {
      let r = await P(ve(s, "meta", t, n)),
        i = Ie(r?.meta);
      if (i) return i;
    } catch {}
    return null;
  },
  streamAddons(e, t, n) {
    return e.filter(s => Be(s, "stream", t, n));
  },
  async streams(e, t, n) {
    return Ls((await P(ve(e, "stream", t, n), {}, 3e4))?.streams).map(Rt).filter(Boolean);
  },
  async subtitles(e, t, n, s, r) {
    let i = [];
    r && i.push(["videoSize", String(r)]), s && i.push(["filename", s]);
    let o = e.filter(d => Be(d, "subtitles", t, n));
    return (await Promise.all(o.map(async d => {
      try {
        return Ls((await P(ve(d, "subtitles", t, n, i), {}, 15e3))?.subtitles).filter(p => p?.url).map(p => ({
          id: x(p.id) || p.url,
          url: p.url,
          lang: x(p.lang) || "und"
        }));
      } catch {
        return [];
      }
    }))).flat();
  },
  async search(e, t) {
    let n = [];
    for (let r of t) for (let i of r.manifest.catalogs) i.isSearchable && n.push([r, i]);
    return (await Promise.all(n.map(async ([r, i]) => {
      try {
        let o = await U.catalog(r, i, [["search", e]]);
        return o.length ? {
          addon: r,
          catalog: i,
          items: o
        } : null;
      } catch {
        return null;
      }
    }))).filter(Boolean);
  }
};
function Ie(e) {
  if (!e || !x(e.id)) return null;
  let t = (Array.isArray(e.videos) ? e.videos : []).map(n => n && x(n.id) ? {
    id: x(n.id),
    title: x(n.title) || x(n.name) || "",
    season: We(n.season),
    episode: We(n.episode) ?? We(n.number),
    released: x(n.released),
    thumbnail: G(n.thumbnail),
    overview: x(n.overview) || x(n.description)
  } : null).filter(Boolean);
  return {
    id: x(e.id),
    type: x(e.type) || "movie",
    name: x(e.name) || "",
    poster: G(e.poster),
    background: G(e.background),
    logo: G(e.logo),
    posterShape: x(e.posterShape),
    description: x(e.description),
    releaseInfo: x(e.releaseInfo) || x(e.year),
    runtime: x(e.runtime),
    imdbRating: x(e.imdbRating),
    genres: z(e.genres || e.genre).length ? z(e.genres || e.genre) : we(e, "Genres"),
    directors: z(e.director).length ? z(e.director) : we(e, "Directors"),
    writers: z(e.writer).length ? z(e.writer) : we(e, "Writers"),
    cast: z(e.cast).length ? z(e.cast) : we(e, "Cast"),
    popularity: Number(e.popularity) || 0,
    videos: t,
    trailer: [...Ls(e.trailerStreams),...Ls(e.trailers)].map(x=>x?.ytId||x?.source).find(id=>typeof id==="string"&&/^[A-Za-z0-9_-]{11}$/.test(id)),
    defaultVideoId: x(e.behaviorHints?.defaultVideoId),
    status: x(e.status),
    liveFlag: typeof e.isLive === "boolean" ? e.isLive : typeof e.live === "boolean" ? e.live : null,
    startTime: x(e.startTime) || x(e.scheduledAt) || x(e.start) || x(e.released)
  };
}
function z(e) {
  return Array.isArray(e) ? e.filter(t => typeof t == "string" && t) : typeof e == "string" ? e.split(",").map(t => t.trim()).filter(Boolean) : [];
}
var we = (e, t) => Ls(e.links).filter(n => n?.category === t && n.name).map(n => n.name);
function ie(e) {
  if (e.background) return e.background;
  let t = e.id.split(":")[0];
  return t.startsWith("tt") ? `https://images.metahub.space/background/medium/${t}/img` : null;
}
// Episode groups, the same rule as the apps: numbered seasons in order, then episodes the addon gave no
// season ("Episodes", or "More Episodes" next to numbered seasons), then Specials (an explicit season 0).
// The menu, the group the page opens on and the list all use it, so every episode shows exactly once.
const NO_SEASON = -1,
  seasonGroup = v => v.season ?? NO_SEASON,
  groupRank = v => v.season == null ? 1 : v.season === 0 ? 2 : 0;
function seasonName(group, groups) {
  return group === 0 ? "Specials" : group === NO_SEASON ? (groups.some(g => g > 0) ? "More Episodes" : "Episodes") : `Season ${group}`;
}
function Ue(e) {
  return [...e.videos].sort((t, n) => {
    let ra = groupRank(t), rb = groupRank(n);
    if (ra !== rb) return ra - rb;
    let s = t.season ?? 0,
      r = n.season ?? 0;
    if (s !== r) return s - r;
    let i = t.episode ?? 0,
      o = n.episode ?? 0;
    return i !== o ? i - o : (Date.parse(t.released || 0) || 0) - (Date.parse(n.released || 0) || 0);
  });
}
function tt(e) {
  // A series with a single episode lists it even when the addon left out its season.
  return e.videos.length > 1 || e.videos.length === 1 && (e.videos[0].season != null || e.type === "series");
}
function Oe(e) {
  let t = new Set(e.videos.map(seasonGroup)),
    n = [...t].filter(s => s > 0).sort((s, r) => s - r);
  return [...n, ...(t.has(NO_SEASON) ? [NO_SEASON] : []), ...(t.has(0) ? [0] : [])];
}
function nt(e, t) {
  let n = Ue(e),
    s = n.findIndex(i => i.id === t);
  if (s < 0 || s + 1 >= n.length) return null;
  let r = n[s + 1];
  // Next Episode stays in its group (season to season is fine), never into extras or specials.
  let from = seasonGroup(n[s]), to = seasonGroup(r);
  return from === to || from > 0 && to > 0 ? r : null;
}
function H(e) {
  return e.season != null && e.episode != null ? e.season === 0 ? `Special ${e.episode}` : `S${e.season} E${e.episode}` : e.episode != null ? `Episode ${e.episode}` : e.title || "Episode";
}
var le = e => e.defaultVideoId || e.id;
function Ne(e) {
  if (!e?._id) return null;
  let t = e.state || {},
    n = t.video_id || null,
    s = Number(t.timeOffset) || 0,
    r = Number(t.duration) || 0,
    i = {
      raw: e,
      id: e._id,
      type: e.type || "movie",
      name: e.name || "",
      poster: e.poster || null,
      posterShape: e.posterShape || null,
      removed: !!e.removed,
      temp: !!e.temp,
      mtime: Date.parse(e._mtime || 0) || 0,
      lastWatched: Date.parse(t.lastWatched || 0) || 0,
      timeOffset: s,
      duration: r,
      videoId: n,
      isWatched: (Number(t.timesWatched) || 0) > 0 || (Number(t.flaggedWatched) || 0) > 0
    };
  return i.isInLibrary = !i.removed && !i.temp, i.isInContinueWatching = i.type !== "other" && (!i.removed || i.temp) && s > 0, i.progress = s > 0 && r > 0 ? Math.min(1, s / r) : 0, i.sortDate = i.lastWatched || i.mtime, i.resumeSeconds = s / 1e3, i;
}
function Z(e) {
  return {
    id: e.id,
    type: e.type,
    name: e.name,
    poster: e.poster,
    posterShape: e.posterShape,
    defaultVideoId: e.type === "movie" ? e.videoId || undefined : undefined,
    videos: []
  };
}
function _e(e) {
  let t = ae(),
    n = {
      _id: e.id,
      name: e.name,
      type: e.type,
      posterShape: "poster",
      removed: !0,
      temp: !0,
      _ctime: t,
      _mtime: t,
      state: {
        lastWatched: null,
        timeWatched: 0,
        timeOffset: 0,
        overallTimeWatched: 0,
        timesWatched: 0,
        flaggedWatched: 0,
        duration: 0,
        video_id: null,
        watched: null,
        noNotif: !1
      },
      behaviorHints: {
        defaultVideoId: null,
        featuredVideoId: null,
        hasScheduledVideos: !1
      }
    };
  return e.poster && (n.poster = e.poster), n;
}
var Pe = e => JSON.parse(JSON.stringify(e)),
  A = {
    watched: .7,
    credits: .9,
    restart: 5,
    apply(e, {
      videoId: t,
      positionMs: n,
      durationMs: s,
      watchedMs: r,
      closing: i,
      nextVideoId: o,
      resetToStart: rs = !1
    }) {
      let l = Pe(e),
        d = l.state || {},
        u = k => Math.max(0, Math.round(Number(k) || 0)),
        p = u(d.timeWatched),
        g = u(d.overallTimeWatched),
        b = u(d.flaggedWatched),
        m = u(d.timesWatched),
        f = u(d.timeOffset),
        y = u(d.duration);
      return d.lastWatched = ae(), d.video_id !== t && (d.video_id = t, p = 0, b = 0), p += u(r), g += u(r), rs ? (f = 0, s > 0 && (y = u(s))) : n > 0 && (f = u(n), s > 0 && (y = u(s))), b === 0 && y > 0 && p > y * A.watched && (b = 1, m += 1), i && y > 0 && f > y * A.credits && (f = 0, o && (d.video_id = o, p = 0, b = 0, f = 1)), Object.assign(d, {
        timeWatched: p,
        overallTimeWatched: g,
        flaggedWatched: b,
        timesWatched: m,
        timeOffset: f,
        duration: y
      }), l.state = d, l._mtime = ae(), l;
    },
    setInLibrary(e, t) {
      let n = Pe(e);
      return n.removed = !t, n.temp = !1, n._mtime = ae(), n;
    },
    dismiss(e) {
      let t = Pe(e);
      return t.state = {
        ...(t.state || {}),
        timeOffset: 0
      }, t._mtime = ae(), t;
    }
  },
  Rk = (e, p) => (p === void 0 ? c.activeId : p ?? "-") + "|" + e,
  ze = {
    get(e, p) {
      return w.get("resume2", {})[Rk(e, p)] ?? null;
    },
    set(e, t, p) {
      let n = w.get("resume2", {});
      e = Rk(e, p), t == null ? delete n[e] : n[e] = t;
      let s = Object.keys(n);
      s.length > 300 && s.slice(0, s.length - 200).forEach(r => delete n[r]), w.set("resume2", n);
    }
  },
  X = {
    week: 7 * 24 * 3600 * 1e3,
    all() {
      let e = Date.now(),
        t = w.get("bad", {}),
        n = {};
      for (let [s, r] of Object.entries(t)) e - r < this.week && (n[s] = r);
      return n;
    },
    isBad(e) {
      return e in this.all();
    },
    mark(e) {
      let t = this.all();
      t[e] = Date.now(), w.set("bad", t);
    }
  };
function Rt(e) {
  if (!e || typeof e != "object") return null;
  let t = e.behaviorHints || {};
  return {
    url: G(e.url),
    ytId: x(e.ytId),
    infoHash: x(e.infoHash),
    externalUrl: G(e.externalUrl),
    name: x(e.name),
    title: x(e.title),
    description: x(e.description),
    filename: x(t.filename),
    videoSize: Number(t.videoSize) || null,
    notWebReady: !!t.notWebReady,
    headers: t.proxyHeaders?.request || null
  };
}
var Me = e => (e.description || e.title || "").trim(),
  je = e => /\[[A-Za-z]{2,3}\s*download\]/i.test(e.name || ""),
  ce = e => !!e.url && !je(e) && !X.isBad(e.url),
  st = e => (e.name || "Stream").split(/\n+/).map(t => t.trim()).filter(Boolean).join(" \xB7 "),
  ke = navigator.userAgent,
  ios = /iPhone|iPad|iPod/.test(ke) || /Mac/.test(navigator.platform || ke) && navigator.maxTouchPoints > 1,
  J = {
    safari: /Safari/.test(ke) && !/Chrome|Chromium|Edg\//.test(ke),
    edge: /Edg\//.test(ke),
    ios,
    android: /Android/.test(ke),
    // HEVC only plays in browsers with hardware support for it, and never from an MKV file.
    hevc: (() => {
      try {
        const v = document.createElement("video");
        return !!(v.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"') || v.canPlayType('video/mp4; codecs="hev1.1.6.L93.B0"'));
      } catch {
        return !1;
      }
    })(),
    mac: /Mac/.test(navigator.platform || ke) && !ios
  };
function He(e) {
  return [e.name || "", Me(e), e.filename || ""].join(`
`);
}
function at(e) {
  let t = (e.filename || (e.url ? (() => {
      let u = e.url.split("?")[0].split("/").pop() || "";
      try {
        return decodeURIComponent(u);
      } catch {
        return u;
      }
    })() : "")).toLowerCase(),
    n = t.includes(".") ? t.split(".").pop() : "";
  return n && n.length <= 4 ? n : "";
}
function Ve(e) {
  let t = He(e),
    n = t.toLowerCase(),
    s = (...p) => p.some(g => n.includes(g)),
    r = ({2160: "4K", 1440: "1440p", 1080: "1080p", 720: "720p", 480: "SD"})[resolutionOf(n)] || null,
    i = s("dolby vision", "dovi", ".dv.", " dv ", "dv hdr", "hdr dv", "| dv", "dv |") ? "Dolby Vision" : s("hdr10+", "hdr10plus") ? "HDR10+" : /hdr(?!-?r?ip)/.test(n) ? "HDR" : null,
    o = s("av1") ? "AV1" : s("x265", "h265", "h.265", "hevc") ? "HEVC" : s("x264", "h264", "h.264", "avc") ? "H.264" : null,
    l = s("atmos") ? "Atmos" : s("truehd") ? "TrueHD" : s("dts") ? "DTS" : s("ddp", "dd+", "eac3", "e-ac-3") ? "DD+" : s("ac3", "dd5.1", "dd 5.1") ? "DD" : s("aac") ? "AAC" : s("opus") ? "Opus" : null,
    d = null;
  if (e.videoSize) d = Et(e.videoSize);else {
    let p = t.match(/\d+(\.\d+)?\s?(GB|MB|GiB|MiB)/);
    p && (d = p[0]);
  }
  let u = /\[[A-Za-z]{2,3}\+\]/.test(e.name || "") || (e.name || "").includes("\u26A1");
  return {
    res: r,
    hdr: i,
    codec: o,
    audio: l,
    size: d,
    container: at(e).toUpperCase(),
    cached: u,
    browserOk: rt(e)
  };
}
function Et(e) {
  return e >= 1073741824 ? (e / 1073741824).toFixed(1) + " GB" : Math.round(e / 1048576) + " MB";
}
function rt(e) {
  let t = He(e).toLowerCase(),
    n = (...d) => d.some(u => t.includes(u)),
    s = d => new RegExp(`(^|[^a-z0-9])(${d})([^a-z0-9]|$)`).test(t),
    r = at(e);
  // Browsers play the sound of video they can't decode over a black picture.
  if (s("hevc|h265|h\\.265|x265") && (r === "mkv" || !J.hevc) || s("hi10p|hi10")) return !1;
  if (["avi", "wmv", "flv", "rm", "rmvb", "iso", "vob", "ts", "m2ts"].includes(r) || J.safari && r === "mkv" || n("truehd", "true-hd") || s("dts") || n("dts-hd", "dts:x", "dtsx") || (n("ddp", "dd+", "eac3", "e-ac-3", "ac3", "atmos", "dd5", "dd 5") || s("dd")) && !(J.safari || J.edge)) return !1;
  let o = n("dolby vision", "dovi") || s("dv"),
    l = /hdr(?!-?r?ip)/.test(t);
  return !(o && !l && !J.safari || e.notWebReady);
}
function Le(e) {
  let t = null,
    n = null;
  return e.forEach((s, r) => {
    let i = Bt(s);
    i.push(-r), (!n || Wt(i, n) > 0) && (t = s, n = i);
  }), t;
}
function Wt(e, t) {
  for (let n = 0; n < e.length; n++) if (e[n] !== t[n]) return e[n] - t[n];
  return 0;
}
// Height from explicit dimensions first ("1080p" beats a "UHD BluRay" source label),
// then standalone 4K/UHD tokens, so "144kbps" or "x264-4KiDS" never reads as 4K.
// One parser for ranking, badges and launch decisions. "2160p60" and "3840x2160" count;
// widths decide pixel sizes so a cropped 3840x1600 film is still 4K.
function resolutionOf(text) {
  const t = text.toLowerCase(), word = p => new RegExp(`(^|[^a-z0-9])(${p})([^a-z0-9]|$)`).test(t);
  for (const h of [2160, 1440, 1080, 720, 576, 480])
    if (word(h + "[pi](?:24|25|30|48|50|60|100|120)?(?:fps)?")) return h === 576 ? 480 : h;
  const dims = t.match(/(?:^|[^0-9])([1-9][0-9]{2,3}) ?[x×] ?([1-9][0-9]{2,3})(?![0-9])/);
  if (dims) {
    const width = +dims[1];
    return width >= 3200 ? 2160 : width >= 2200 ? 1440 : width >= 1700 ? 1080 : width >= 1100 ? 720 : 480;
  }
  if (word("4k|uhd|2160")) return 2160;
  return 0;
}
function Bt(e) {
  let t = He(e),
    n = t.toLowerCase(),
    s = (...h) => h.some(v => n.includes(v)),
    r = h => new RegExp(`(^|[^a-z0-9])(${h})([^a-z0-9]|$)`).test(n),
    i = r("cam|camrip|hdcam|ts|hdts|telesync|tc|telecine|scr|screener|dvdscr") || s("upscale", "upscaling", "ai-enhanced", "ai enhanced"),
    o = rt(e) ? 1 : 0,
    l = resolutionOf(n),
    d = qualityOrder(),
    u = l ? d.length - d.indexOf(l) : 0,
    p = s("dolby vision", "dovi") || r("dv"),
    g = s("hdr10+", "hdr10plus", "hdr10 plus"),
    b = /hdr(?!-?r?ip)/.test(n),
    m = p && (g || b) ? 5 : g ? 4 : b ? 3 : p ? 2 : 1,
    f = s("remux") ? 6 : s("bluray", "blu-ray", "bdrip", "brrip") || r("bd") ? 5 : s("web-dl", "webdl", "web dl") ? 4 : s("webrip", "web-rip", "web rip") || r("web") ? 3 : s("hdtv", "dvdrip", "dvd") ? 1 : 2,
    y = (J.safari || J.edge)
      ? (s("ddp", "dd+", "eac3", "e-ac-3") && s("atmos") ? 5 : s("ddp", "dd+", "eac3", "e-ac-3") ? 4 : s("aac", "opus") ? 3 : s("ac3") || r("dd") ? 2 : 1)
      : (s("aac", "opus") ? 3 : s("ddp", "dd+", "eac3", "atmos") ? 2 : 1),
    k = (h => /(?<![0-9])7\.1(?![0-9]|\s?(gb|gib|mb|mib))/.test(h) ? 3 : /(?<![0-9])5\.1(?![0-9]|\s?(gb|gib|mb|mib))/.test(h) ? 2 : /(?<![0-9])2\.0(?![0-9]|\s?(gb|gib|mb|mib))/.test(h) || h.includes("stereo") ? 1 : 0)(n),
    S = e.videoSize || 0;
  if (!S) {
    let h = t.match(/(\d+(?:\.\d+)?)\s?(GB|GiB|MB|MiB)/i);
    h && (S = parseFloat(h[1]) * (/g/i.test(h[2]) ? 1073741824 : 1048576));
  }
  return [i ? 0 : 1, o, u, m, f, y, k, S];
}
var W = {
    get key() {
      return w.get("tmdb.key", "");
    },
    set key(e) {
      w.set("tmdb.key", e ? e.trim() : null);
    },
    get configured() {
      return !0;
    },
    async get(e, t = {}) {
      let r = new URLSearchParams(t),
        i = r.toString();
      return P(`https://watcher-tmdb.danielayala.workers.dev/3${e}${i ? "?" + i : ""}`, {
        headers: {
          Accept: "application/json"
        }
      }, 15e3);
    },
    async validate(e) {
      try {
        return await this.get("/trending/movie/week", {}, e.trim()), !0;
      } catch {
        return !1;
      }
    },
    async tmdbId(e, t) {
      let n = w.get("tmdb.byImdb", {});
      if (e in n) {
        let d = n[e];
        if (d === "none") return null;
        let [u, p] = d.split(":");
        return {
          kind: u,
          id: Number(p)
        };
      }
      let s;
      try {
        s = await this.get(`/find/${e}`, {
          external_source: "imdb_id"
        });
      } catch {
        return null;
      }
      let r = s.tv_results?.[0],
        i = s.movie_results?.[0],
        o = t === "series" ? r ? ["tv", r] : i ? ["movie", i] : null : i ? ["movie", i] : r ? ["tv", r] : null,
        l = w.get("tmdb.byImdb", {});
      return l[e] = o ? `${o[0]}:${o[1].id}` : "none", w.set("tmdb.byImdb", l), o ? {
        kind: o[0],
        id: o[1].id
      } : null;
    },
    async imdbId(e, t) {
      let n = `${e}:${t}`,
        s = w.get("tmdb.toImdb", {});
      if (n in s) return s[n] === "none" ? null : s[n];
      let r;
      try {
        r = await this.get(`/${e}/${t}/external_ids`);
      } catch {
        return null;
      }
      let i = r?.imdb_id && r.imdb_id.startsWith("tt") ? r.imdb_id : null,
        o = w.get("tmdb.toImdb", {});
      return o[n] = i || "none", w.set("tmdb.toImdb", o), i;
    },
    async recommendations(e, t) {
      try {
        return ((await this.get(`/${e}/${t}/recommendations`, {
          language: "en-US",
          page: "1"
        })).results || []).map(s => ({
          ...s,
          media_type: s.media_type || e
        }));
      } catch {
        return [];
      }
    },
    async trending() {
      try {
        return ((await this.get("/trending/all/week", {
          language: "en-US"
        })).results || []).filter(t => t.media_type === "movie" || t.media_type === "tv");
      } catch {
        return [];
      }
    },
    toMeta(e, t) {
      let n = e.media_type === "tv" ? "tv" : "movie",
        s = (e.release_date || e.first_air_date || "").slice(0, 4);
      return {
        id: t,
        type: n === "tv" ? "series" : "movie",
        name: e.title || e.name || "",
        poster: e.poster_path ? `https://image.tmdb.org/t/p/w342${e.poster_path}` : null,
        background: e.backdrop_path ? `https://image.tmdb.org/t/p/w1280${e.backdrop_path}` : null,
        description: e.overview || null,
        releaseInfo: s || null,
        imdbRating: e.vote_average > 0 ? e.vote_average.toFixed(1) : null,
        videos: [],
        genres: []
      };
    }
  },
  Pt = e => `${e.media_type === "tv" ? "tv" : "movie"}:${e.id}`;
async function At(e, t, n) {
  return (await Promise.all(e.map(async r => {
    let i = r.media_type === "tv" ? "tv" : "movie",
      o = await W.imdbId(i, r.id);
    return o ? W.toMeta(r, o) : null;
  }))).filter(r => r && !t.has(r.id)).slice(0, n);
}
var ot = "https://v3-cinemeta.strem.io";
async function Ae(e, t, n, k) {
  try {
    return Ls((await P(`${ot}/catalog/${e}/${t}${n || k ? "/" + [n && "genre=" + encodeURIComponent(n), k && "skip=" + k].filter(Boolean).join("&") : ""}.json`, {}, 15e3))?.metas).map(Ix).filter(r => r && r.id.startsWith("tt"));
  } catch {
    return [];
  }
}
async function it(e, t) {
  let n = t.split(":")[0];
  if (!n.startsWith("tt")) return null;
  let s = w.get("features", {});
  if (s[n]) return s[n];
  try {
    let r = Ie((await P(`${ot}/meta/${e}/${n}.json`, {}, 15e3))?.meta);
    if (!r) return null;
    let i = lt(r),
      o = w.get("features", {});
    o[n] = i;
    let l = Object.keys(o);
    return l.length > 600 && l.slice(0, 200).forEach(d => delete o[d]), w.set("features", o), i;
  } catch {
    return null;
  }
}
var lt = e => ({
    genres: e.genres || [],
    directors: e.directors || [],
    writers: e.writers || [],
    cast: (e.cast || []).slice(0, 4)
  }),
  re = class {
    constructor() {
      this.genres = {}, this.byType = {}, this.people = {}, this.types = {};
    }
    get empty() {
      return Object.keys(this.genres).length === 0;
    }
    add(t, n, s) {
      let r = Math.sqrt(Math.max(1, t.genres.length));
      for (let o of t.genres) this.genres[o] = (this.genres[o] || 0) + s / r, (this.byType[n] ||= {})[o] = (this.byType[n][o] || 0) + s / r;
      let i = (o, l) => {
        this.people[o] = (this.people[o] || 0) + l;
      };
      t.directors.forEach(o => i("d:" + o, 3 * s)), t.writers.slice(0, 3).forEach(o => i("w:" + o, 2 * s)), t.cast.slice(0, 3).forEach(o => i("c:" + o, s)), s > 0 && (this.types[n] = (this.types[n] || 0) + s);
    }
    genreWeights(t) {
      return this.byType[t] || this.genres;
    }
    topGenres(t, n) {
      return Object.entries(this.genreWeights(t)).sort((s, r) => r[1] - s[1]).slice(0, n).map(([s]) => s);
    }
    score(t, n) {
      let s = this.genreWeights(t.type),
        r = Math.max(1e-9, ...Object.values(s)),
        i = t.genres.map(y => (s[y] || 0) / r).sort((y, k) => k - y),
        o = i.length ? (i[0] + .5 * (i[1] || 0)) / 1.5 : 0,
        l = Math.max(1e-9, ...Object.values(this.people), 0),
        d = 0;
      t.directors.forEach(y => {
        d += (this.people["d:" + y] || 0) / l;
      }), t.writers.slice(0, 3).forEach(y => {
        d += .7 * (this.people["w:" + y] || 0) / l;
      }), t.cast.slice(0, 4).forEach(y => {
        d += .4 * (this.people["c:" + y] || 0) / l;
      });
      let u = Math.min(1, d),
        p = ct(t),
        g = p == null ? .4 : Math.min(1, Math.max(0, (p - 5) / 4)),
        b = n > 0 ? Math.log1p(t.popularity || 0) / Math.log1p(n) : 0,
        m = Object.values(this.types).reduce((y, k) => y + k, 0),
        f = m > 0 ? (this.types[t.type] || 0) / m : .5;
      return (.5 * o + .25 * u + .15 * g + .1 * b) * (.6 + .4 * f);
    }
  },
  ct = e => {
    let t = parseFloat(e.imdbRating);
    return t > 0 ? t : null;
  };
async function xe(e) {
  let t = await Promise.all(e.map(([r, i, o]) => Ae(r, i, o))),
    n = new Set(),
    s = [];
  for (let r of t) for (let i of r) n.has(i.id) || (n.add(i.id), s.push(i));
  return s;
}
function Se(e, t, n, s, {
  minRating: r = 5.8,
  perGenre: i = 6
} = {}) {
  let o = Math.max(0, ...e.map(p => p.popularity || 0)),
    l = e.filter(p => !n.has(p.id)).filter(p => {
      let g = ct(p);
      return g == null || g >= r;
    }).map(p => [p, t.score(p, o)]).sort((p, g) => g[1] - p[1]),
    d = {},
    u = [];
  for (let [p] of l) {
    let g = p.genres[0] || "";
    if (!((d[g] || 0) >= i) && (d[g] = (d[g] || 0) + 1, u.push(p), u.length === s)) break;
  }
  return u;
}
function Xe(e, t = ["top", "imdbRating"], n = 3) {
  let s = Object.values(e.types).reduce((i, o) => i + o, 0),
    r = [];
  for (let i of ["movie", "series"]) {
    let o = s > 0 ? (e.types[i] || 0) / s : 0,
      l = o >= .25 ? n : o > 0 ? 1 : 0;
    for (let d of e.topGenres(i, l)) for (let u of t) r.push([i, u, d]);
  }
  return r;
}
var Qe = (e, t) => {
  let n = [],
    s = new Set();
  for (let r = 0; r < Math.max(e.length, t.length); r++) for (let i of [e, t]) {
    let o = i[r];
    o && !s.has(o.id) && (s.add(o.id), n.push(o));
  }
  return n;
};
async function Dt(e, t) {
  if (!W.configured) return [];
  let n = await Promise.all(e.slice(0, 8).map(async o => {
      let l = await W.tmdbId(o.id.split(":")[0], o.type);
      return l ? W.recommendations(l.kind, l.id) : [];
    })),
    s = new Map(),
    r = new Map();
  n.forEach((o, l) => o.forEach((d, u) => {
    let p = Pt(d);
    s.set(p, (s.get(p) || 0) + 1 / (l + 1) * (1 - u / 40)), r.set(p, d);
  }));
  let i = [...s.entries()].sort((o, l) => l[1] - o[1]).slice(0, 24).map(([o]) => r.get(o));
  return At(i, t, 24);
}
var Nk = () => "ni." + (c.activeId || "-"),
  Nl = () => w.get(Nk(), []),
  Nx = v => {
    let l = Nl().filter(x => !x.startsWith(v.id + "|"));
    l.push(v.id + "|" + v.type), w.set(Nk(), l.slice(-500));
    let d = c.recs.data;
    if (d) {
      let f = x => x.id !== v.id;
      d.recommended = d.recommended.filter(f), d.trending = d.trending.filter(f), d.fresh = d.fresh.filter(f), d.gems = (d.gems || []).filter(f), d.because = d.because.map(b => ({
        ...b,
        items: b.items.filter(f)
      }));
    }
  };
async function Gm(o, ex) {
  let s = Object.values(o.types).reduce((a, b) => a + b, 0),
    q = [];
  for (let i of ["movie", "series"]) {
    let f = s > 0 ? (o.types[i] || 0) / s : 0,
      l = f >= .25 ? 2 : f > 0 ? 1 : 0;
    for (let g of o.topGenres(i, l)) {
      for (let k of [0, 50, 100]) q.push(Ae(i, "imdbRating", g, k));
      q.push(Ae(i, "top", g, 100));
    }
  }
  let seen = new Set(),
    rated = (await Promise.all(q)).flat().filter(m => !seen.has(m.id) && seen.add(m.id)).filter(m => {
      let r = ct(m);
      return !ex.has(m.id) && r != null && r >= 7.3 && m.popularity > 0;
    });
  if (rated.length < 8) return [];
  let ps = rated.map(m => m.popularity).sort((a, b) => a - b),
    cut = ps[Math.floor(ps.length / 2)],
    g = Se(rated.filter(m => m.popularity <= cut), o, ex, 20, {
      minRating: 7.3,
      perGenre: 5
    });
  return g.length >= 4 ? g : [];
}
async function dt(e) {
  let t = e.filter(f => f.id.startsWith("tt") && (f.type === "movie" || f.type === "series")).filter(f => f.isWatched || f.timeOffset > 0 || f.isInLibrary).sort((f, y) => y.sortDate - f.sortDate).slice(0, 20),
    ni = Nl().map(x => x.split("|")),
    n = new Set([...e.filter(f => f.isWatched || f.isInLibrary || f.isInContinueWatching).map(f => f.id), ...ni.map(x => x[0])]),
    s = Promise.all([Ae("movie", "top"), Ae("series", "top")]),
    r = Dt(t, n),
    i = (await Promise.all(t.map(async (f, y) => {
      let k = await it(f.type, f.id),
        S = f.isWatched ? 1 : f.timeOffset > 0 ? .8 : .5;
      return k ? {
        e: f,
        f: k,
        w: S / (1 + y * .15)
      } : null;
    }))).filter(Boolean),
    o = new re();
  i.forEach(({
    e: f,
    f: y,
    w: k
  }) => o.add(y, f.type, k));
  if (!o.empty) {
    let df = (await Promise.all(ni.slice(-15).map(([x, ty]) => it(ty, x).then(f => f && [f, ty])))).filter(Boolean),
      pw = i.reduce((a, x) => a + x.w, 0),
      pn = Math.min(.35, .5 * pw / Math.max(1, df.length));
    df.forEach(([f, ty]) => o.add(f, ty, -pn));
  }
  let l = [],
    d = [],
    u = [],
    gm = [];
  if (!o.empty) {
    let [f, y] = await Promise.all([xe(Xe(o)), xe(Xe(o, ["year"], 2))]);
    l = Se(f, o, n, 24), d = Se(y, o, new Set([...n, ...l.map(k => k.id)]), 20, {
      minRating: 6
    });
    gm = await Gm(o, new Set([...n, ...l.map(k => k.id), ...d.map(k => k.id)]));
    for (let {
      e: k,
      f: S
    } of i.filter(h => h.e.isWatched || h.e.timeOffset > 0).slice(0, 2)) {
      let h = new re();
      h.add(S, k.type, 1);
      let v = S.genres.slice(0, 2).flatMap(_ => [[k.type, "top", _], [k.type, "imdbRating", _]]),
        I = Se(await xe(v), h, new Set([...n, k.id]), 15, {
          perGenre: 15
        });
      I.length >= 4 && u.push({
        id: "because-" + k.id,
        title: `Because you watched ${k.name}`,
        items: I
      });
    }
  }
  let p = await r;
  p.length && (l = Qe(l, p).slice(0, 24));
  let [g, b] = await s,
    m = Qe(g, b).filter(f => !n.has(f.id)).slice(0, 20);
  return {
    recommended: l,
    trending: m,
    fresh: d,
    gems: gm,
    because: u
  };
}
async function qe(e) {
  if (!e.id.startsWith("tt")) return [];
  let t = e.directors?.length || e.cast?.length ? lt(e) : null;
  if ((!t || !t.genres.length) && (t = (await it(e.type, e.id)) || t), !t || !t.genres.length) return [];
  let n = new re();
  n.add(t, e.type, 1);
  let s = e.type === "series" ? "series" : "movie",
    r = t.genres.slice(0, 2).flatMap(i => [[s, "top", i], [s, "imdbRating", i]]);
  return Se(await xe(r), n, new Set([e.id.split(":")[0], ...Nl().map(x => x.split("|")[0])]), 15, {
    perGenre: 15
  });
}
async function ut(e) {
  let t = await fetch(e);
  if (!t.ok) throw new Error("HTTP " + t.status);
  let n = await t.arrayBuffer(),
    s;
  try {
    s = new TextDecoder("utf-8", {
      fatal: !0
    }).decode(n);
  } catch {
    s = new TextDecoder("windows-1252").decode(n);
  }
  return s = s.replace(/^\uFEFF/, "").replace(/\r\n?/g, `
`), /^WEBVTT/.test(s) || (s = `WEBVTT

` + s.replace(/^\d+\n(?=\d\d:\d\d)/gm, "").replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, "$1.$2").replace(/<\/?font[^>]*>/gi, "").replace(/\{\\[^}]*\}/g, "")), URL.createObjectURL(new Blob([s], {
    type: "text/vtt"
  }));
}
function de(e) {
  let n = {
    eng: "en",
    spa: "es",
    fre: "fr",
    fra: "fr",
    ger: "de",
    deu: "de",
    ita: "it",
    por: "pt",
    pob: "pt-BR",
    rus: "ru",
    jpn: "ja",
    kor: "ko",
    chi: "zh",
    zho: "zh",
    ara: "ar",
    hin: "hi",
    dut: "nl",
    nld: "nl",
    pol: "pl",
    tur: "tr",
    swe: "sv",
    nor: "no",
    dan: "da",
    fin: "fi",
    gre: "el",
    ell: "el",
    heb: "he",
    cze: "cs",
    ces: "cs",
    hun: "hu",
    rum: "ro",
    ron: "ro",
    tha: "th",
    vie: "vi",
    ind: "id",
    ukr: "uk"
  }[e] || e;
  try {
    return new Intl.DisplayNames(["en"], {
      type: "language"
    }).of(n) || e;
  } catch {
    return e;
  }
}
function a(e, t, ...n) {
  let s = document.createElement(e);
  for (let [r, i] of Object.entries(t || {})) if (!(i == null || i === !1)) if (r === "class") s.className = i;else if (r === "style" && typeof i == "object") for (let [o, l] of Object.entries(i)) o.startsWith("--") ? s.style.setProperty(o, l) : s.style[o] = l;else r.startsWith("on") ? s.addEventListener(r.slice(2), i) : r === "html" ? s.innerHTML = i : s.setAttribute(r, i === !0 ? "" : i);
  return Re(s, n), s;
}
var pt = (e, ...t) => (e.replaceChildren(), Re(e, t));
function Re(e, t) {
  for (let n of t.flat(1 / 0)) n == null || n === !1 || e.append(n instanceof Node ? n : document.createTextNode(String(n)));
  return e;
}
var R = (e, t = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${t}>${e}</svg>`,
  F = e => a("span", {
    html: B[e],
    style: {
      display: "contents"
    }
  }),
  B = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z"/></svg>',
    plus: R('<path d="M12 5v14M5 12h14"/>'),
    check: R('<path d="m5 12 5 5 9-10"/>'),
    info: R('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    search: R('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
    back: R('<path d="m15 18-6-6 6-6"/>'),
    left: R('<path d="m15 18-6-6 6-6"/>'),
    right: R('<path d="m9 18 6-6-6-6"/>'),
    close: R('<path d="M18 6 6 18M6 6l12 12"/>'),
    cc: R('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 10.5a2 2 0 1 0 0 3M17 10.5a2 2 0 1 0 0 3"/>'),
    more: R('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'),
    list: R('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
    next: R('<path d="m5 4 10 8-10 8z"/><path d="M19 5v14"/>'),
    home: R('<path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z"/>'),
    person: R('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    chevron: R('<path d="m6 9 6 6 6-6"/>')
  },
  ht;
function K(e, t = 2600) {
  let n = document.getElementById("toast");
  n.textContent = e, n.classList.add("show"), clearTimeout(ht), t && (ht = setTimeout(() => n.classList.remove("show"), t));
}
var Ut = () => document.getElementById("toast").classList.remove("show"),
  ee = [["\u{1F37F}", "#f25454", "#9e1a3d"], ["\u{1F3AC}", "#7d66ff", "#3d269e"], ["\u2B50", "#ffc740", "#db6e14"], ["\u26A1", "#40ccf2", "#175cb3"], ["\u{1F343}", "#66db80", "#127a54"], ["\u2764\uFE0F", "#ff80bf", "#b3297a"], ["\u{1F3AE}", "#9ee64d", "#338524"], ["\u{1F43E}", "#ff9e59", "#b84d1f"], ["\u{1F319}", "#6b7af2", "#1a1f66"], ["\u{1F697}", "#eb4233", "#404047"], ["\u{1F3B5}", "#33e6cc", "#0d738c"], ["\u{1F9F8}", "#dba87a", "#805233"]];
function ge(e, t = 120) {
  let [n, s, r] = ee[(e % ee.length + ee.length) % ee.length];
  return a("span", {
    class: "tile",
    style: {
      "--size": t + "px",
      background: `linear-gradient(135deg, ${s}, ${r})`
    }
  }, n);
}
var c = {
  profiles: w.get("profiles", []),
  activeId: w.get("active", null),
  addons: [],
  library: [],
  byId: new Map(),
  error: null,
  choosing: !1,
  managing: !1,
  refreshing: null,
  lastRefresh: 0,
  home: {
    key: "",
    rows: null
  },
  recs: {
    key: "",
    data: null
  }
};
c.profiles.some(e => e.id === c.activeId) || (c.activeId = c.profiles[0]?.id ?? null);
c.choosing = c.profiles.length > 1 && !w.get("rememberProfile",false);
var N = () => c.profiles.find(e => e.id === c.activeId) || null,
  te = () => N()?.authKey || null,
  ne = () => {
    w.set("profiles", c.profiles), w.set("active", c.activeId);
  },
  St = () => crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
function Ot(e) {
  let n = ((e || "").split("@")[0].match(/[A-Za-z]+/) || [""])[0];
  return n.length >= 2 ? n[0].toUpperCase() + n.slice(1, 12).toLowerCase() : "Me";
}
var Mr = s => {
  let m = new Map(s.filter(r => r && r._id).map(r => [r._id, r]));
  for (let l of c.library) {
    let f = m.get(l.id);
    (Pd[l.id] || Cf.has(l.id + "|" + l.raw._mtime)) && (!f || (Date.parse(f._mtime || 0) || 0) < l.mtime) && m.set(l.id, l.raw);
  }
  return [...m.values()];
};
function Fe(e) {
  c.library = e.map(Ne).filter(Boolean), c.byId = new Map(c.library.map(t => [t.id, t]));
}
function ye() {
  cancelLookup();
  c.addons = [], Fe([]), c.error = null, c.lastRefresh = 0, c.loadedOnce = !1, c.home = {
    key: "",
    rows: null
  }, c.recs = {
    key: "",
    data: null
  };
  let e = N();
  e?.authKey && (c.addons = De(w.get(`cache.${e.id}.addons`, [])), Fe(w.get(`cache.${e.id}.library`, [])));
}
// A profile can be reused after a session expires. Check its session before
// using a network response, including when the profile is in the background.
function ownsSession(profile,key) {
  return !!key && c.profiles.some(p=>p.id===profile && p.authKey===key);
}
function refreshView() {
  if (te() && (lookupCancel || L.current || document.querySelector(".drawer,.title-menu"))) return;
  M();
}
async function se() {
  let e = te();
  if (!e) return;
  if (c.refreshing) return c.refreshingFor === c.activeId && c.refreshingKey === e ? c.refreshing : c.refreshing.then(() => se());
  let t = c.activeId;
  c.refreshingFor = t; c.refreshingKey = e;
  return c.lastRefresh = Date.now(), c.refreshing = (async () => {
    try {
      let [n, s] = await Promise.all([$.addons(e), $.library(e)]);
      if (c.activeId !== t || e !== te()) return;
      s = Mr(s), c.addons = De(n), Fe(s), w.set(`cache.${t}.addons`, n), w.set(`cache.${t}.library`, s), c.error = null, c.loadedOnce = !0;
      mergeLikes();
    } catch (n) {
      if (c.activeId !== t || e !== te()) return;
      if (n instanceof j && n.sessionExpired) {
        let s = N();
        s && (s.authKey = null, ne()), c.error = s?.service === "watcher" ? "Your Watcher session ended. Sign in again." : "Your Stremio session ended. Sign in again.";
      } else c.addons.length || (c.error = n.message);
    } finally {
      c.refreshing = null;
    }
  })(), c.refreshing;
}
function It(e) {
  e.id !== c.activeId && (c.activeId = e.id, ne(), ye()), c.choosing = !1, c.managing = !1, location.hash = "#/", M(), se().then(refreshView);
}
function Xc(id) {
  w.set("liked."+id,null); w.set("cinema."+id,null);
  w.set(`cache.${id}.addons`, null), w.set(`cache.${id}.library`, null), w.set("ni." + id, null);
  for (let k of ["resume2", "unsynced2"]) {
    let o = w.get(k, {});
    for (let x of Object.keys(o)) x.startsWith(id + "|") && delete o[x];
    w.set(k, o);
  }
}
async function ft(e, k) {
  let p = k ? k.p : void 0;
  if (k) {
    let q = k.p ?? "";
    if (((c.se ||= {})[q] || 0) !== k.n) {
      $.logout(e.authKey);
      return;
    }
    c.se[q] = (c.se[q] || 0) + 1;
  }
  let t = p === void 0 ? N() : p ? c.profiles.find(n => n.id === p) : null;
  if (p && !t) {
    $.logout(e.authKey);
    return;
  }
  const service = isWatcherKey(e.authKey) ? "watcher" : undefined;
  t && t.email && e.email && (t.email.toLowerCase() !== e.email.toLowerCase() || t.service !== service) && Xc(t.id);
  t || (t = {
    id: St(),
    name: Ot(e.email),
    avatar: c.profiles.length + 1
  }, c.profiles.push(t), c.activeId || (c.activeId = t.id)), t.authKey = e.authKey, t.email = e.email, t.service = service;
  if (t.id !== c.activeId) {
    ne();
    return;
  }
  ne(), c.choosing = !1, ye(), location.hash = "#/", M(), await se(), refreshView();
}
function Ge(e) {
  Xc(e);
  let t = c.profiles.find(n => n.id === e);
  t && (t.authKey && $.logout(t.authKey), w.set(`cache.${e}.addons`, null), w.set(`cache.${e}.library`, null), c.profiles = c.profiles.filter(n => n.id !== e), c.activeId === e && (c.activeId = c.profiles[0]?.id ?? null, ye(), c.choosing = c.profiles.length > 1), ne());
}
var mt = Promise.resolve();
var Qs = {},
  Pd = {},
  Cf = new Set();
function Ye(e, a, f, id) {
  let t = a ? a.key : te(),
    n = a ? a.id : c.activeId;
  if (!t) return;
  id && (Pd[id] = (Pd[id] || 0) + 1);
  let q = (Qs[t] || Promise.resolve()).then(() => ownsSession(n,t) && e(t, n)).catch(() => {
    if (ownsSession(n,t)) f?.();
  }).finally(() => {
    id && --Pd[id] <= 0 && delete Pd[id];
  });
  Qs[t] = q, mt = Promise.all([mt, q]).then(() => {});
}
function pe(e, t) {
  if (t && t !== c.activeId) return;
  let n = Ne(e);
  if (!n) return;
  let s = c.library.findIndex(r => r.id === n.id);
  s >= 0 ? c.library[s] = n : c.library.push(n), c.byId.set(n.id, n), w.set(`cache.${c.activeId}.library`, c.library.map(r => r.raw));
}
async function Je(e, t, p) {
  const rows = await $.library(e,[t.id]);
  if (p !== undefined && !ownsSession(p,e)) throw new j("Session changed",1);
  return rows[0] || (p === void 0 || p === c.activeId ? c.byId.get(t.id)?.raw : null) || _e(t);
}
var Ze = e => ({
  id: e.id,
  type: e.type,
  name: e.name,
  poster: e.poster || null
});
function Nt(e) {
  let t = Ze(e),
    pv = c.byId.get(t.id)?.raw,
    pid = c.activeId,
    n = !c.byId.get(t.id)?.isInLibrary;
  if (!n) dropLike(pid, t.id);
  return pe(A.setInLibrary(pv || _e(t), n)), Ye(async (s, r) => {
    let i = A.setInLibrary(await Je(s, t, r), n);
    await $.putLibrary(s,[i]);
    if (!ownsSession(r,s)) return;
    Cf.add(i._id+"|"+i._mtime); pe(i,r);
  }, null, () => {
    pe(pv || _e(t), pid), c.activeId === pid && K("Couldn't update My List. Check your connection and try again.");
  }, t.id), n;
}
function _t(e) {
  let pid = c.activeId;
  pe(A.dismiss(e.raw)), Ye(async (t, n) => {
    const latest = await Je(t,Ze(Z(e)),n);
    if ((latest.state?.video_id || e.id) !== (e.videoId || e.id)) {
      pe(latest,n);
      if (c.activeId === n) { refreshView(); K("The episode changed. Your newer progress was kept."); }
      return;
    }
    const s = A.dismiss(latest);
    await $.putLibrary(t,[s]);
    if (!ownsSession(n,t)) return;
    Cf.add(s._id+"|"+s._mtime); pe(s,n);
  }, null, () => {
    pe(e.raw, pid), c.activeId === pid && K("Couldn't remove that from Continue Watching. Try again.");
  }, e.id);
}
function zt(e, t, a) {
  T.syncProgress && Ye(async (n, s) => {
    const uk = Rk(t.videoId,s);
    let z0 = null;
    function setPending(pending) {
      // Another profile may have saved while this one waited for the network.
      const latest = w.get("unsynced2",{});
      if (pending) latest[uk]=1; else delete latest[uk];
      w.set("unsynced2",latest);
    }
    for (let i = 0;; i++) try {
      let q0 = await Je(n, e, s);
      if (z0 && (Date.parse(q0._mtime) || 0) >= Date.parse(z0)) {
        pe(q0, s); setPending(false);
        return;
      }
      let r = A.apply(q0, t);
      z0 = r._mtime;
      await $.putLibrary(n,[r]);
      if (!ownsSession(s,n)) return;
      Cf.add(r._id+"|"+r._mtime); pe(r,s); setPending(false);
      return;
    } catch (o) {
      if (!ownsSession(s,n)) return;
      if (i >= 3 || o instanceof j && o.sessionExpired) {
        if (t.closing) setPending(true);
        throw o;
      }
      await new Promise(d => setTimeout(d, 0)), await new Promise(d => setTimeout(d, 5e3 * (i + 1) ** 2));
    }
  }, a, null, e.id);
}
function Ct(e, t, f = !0) {
  if (f && w.get("unsynced2", {})[Rk(t)]) {
    let s = ze.get(t);
    return s && s >= A.restart ? s : null;
  }
  if (f && !T.syncProgress) {
    let s = ze.get(t);
    if (s && s >= A.restart) return s;
  }
  let n = e ? c.byId.get(e) : null;
  if (n && (n.videoId === t || !n.videoId && t === e) && n.timeOffset >= A.restart * 1e3 && (n.duration === 0 || n.progress < A.credits)) return n.resumeSeconds;
  if (!f || e && T.syncProgress) return null;
  let s = ze.get(t);
  return s && s >= A.restart ? s : null;
}
var gt = () => c.addons.map(e => e.transportUrl).join() + "|" + c.library.length + "|" + Math.max(0, ...c.library.map(e => e.mtime)) + "|" + !!c.error,
  jt = () => c.library.filter(e => e.isInContinueWatching).sort((e, t) => t.sortDate - e.sortDate),
  Ke = () => c.library.filter(e => e.isInLibrary).sort((e, t) => t.mtime - e.mtime),
  Ht = () => c.addons.flatMap(e => e.manifest.catalogs.filter(t => t.isBoard && !t.isSports).map(t => ({
    addon: e,
    catalog: t
  })));
// Sports lists, one of each (the same addon can be installed twice), "Live Now" lists first.
const isLive = item => ["sport", "sports", "events", "tv", "channel"].includes(String(item?.type || "").toLowerCase());
function sportsCatalogs() {
  const seen = new Set(), all = [];
  for (const addon of c.addons) for (const catalog of addon.manifest.catalogs)
    if (catalog.isBoard && catalog.isSports && !seen.has(catalog.type + "|" + catalog.id + "|" + catalog.name)) {
      seen.add(catalog.type + "|" + catalog.id + "|" + catalog.name);
      all.push({addon, catalog});
    }
  const live = x => /live/i.test(x.catalog.id + " " + (x.catalog.name || ""));
  return [...all.filter(live), ...all.filter(x => !live(x))];
}
function he() {
  let e = location.hash.slice(1) || "/",
    [t, n] = e.split("?");
  return {
    parts: t.split("/").filter(Boolean).map(decodeURIComponent),
    q: new URLSearchParams(n || "")
  };
}
var fe = (e, t) => `#/title/${encodeURIComponent(e.type)}/${encodeURIComponent(e.id)}${t ? "?play=" + encodeURIComponent(t) : ""}`,
  Q = document.getElementById("app"),
  yt = 0;
function M() {
  cancelLookup(); clearInterval(spotlightTimer); document.querySelectorAll(".title-menu").forEach(d=>d.close());
  let e = ++yt;
  if (Te(), Q.replaceChildren(), window.scrollTo(0, 0), !c.profiles.length || !c.choosing && !te() && !N()) return Q.append(xt());
  if (c.choosing) return Q.append(an());
  if (!te()) return Q.append(xt());
  let {
    parts: t,
    q: n
  } = he();
  if (document.body?.dataset) document.body.dataset.page = t[0] || "home";
  Q.append(Vt(t[0] || ""));
  let s = a("main");
  Q.append(s);
  let r = () => e === yt;
  if (!c.addons.length && !c.loadedOnce && (t[0] || "") !== "settings") {
    s.append(D()), se().then(() => {
      c.loadedOnce = !0, r() && M();
    });
    return;
  }
  ({
    "": () => Ft(s, r),
    search: () => Gt(s, n, r),
    discover: () => Jt(s, n, r),
    list: () => Xt(s, n),
    shelf: () => collectionPage(s,t[1],r),
    settings: () => sn(s),
    catalog: () => Zt(s, n, r),
    title: () => Qt(s, t[1], t[2], n, r)
  }[t[0] || ""] || (() => s.append(a("div", {
    class: "page"
  }, a("div", {
    class: "empty"
  }, a("h2", {}, "Page not found"), a("a", {
    class: "btn",
    href: "#/"
  }, "Go to Home"))))))();
}
window.addEventListener("hashchange", () => {
  q(), $e(), L.current || M();
});
document.addEventListener("keydown", e => {
  e.key !== "Escape" || L.current || (document.querySelector(".drawer") ? q() : document.querySelector(".postplay") && $e());
});
function Vt(e) {
  let t = a("header", {
      class: "topbar"
    }),
    n = () => t.classList.toggle("solid", window.scrollY > 40);
  window.onscroll = n, n();
  let s = a("input", {
      type: "search",
      placeholder: "Search movies and shows",
      "aria-label": "Search",
      value: e === "search" && he().q.get("q") || ""
    }),
    r;
  s.addEventListener("input", () => {
    if (he().parts[0] === "search") searchTyping(s.value.trim());
    clearTimeout(r), r = setTimeout(() => {
      let l = s.value.trim();
      he().parts[0] === "search" ? (history.replaceState(null, "", "#/search" + (l ? "?q=" + encodeURIComponent(l) : "")), Mt(l)) : l && (location.hash = "#/search?q=" + encodeURIComponent(l));
    }, 350);
  });
  let i = N(),
    o = a("button", {
      class: "avatar-btn",
      "aria-label": "Profile menu",
      onclick: l => {
        l.stopPropagation(), qt();
      }
    }, ge(i?.avatar ?? 0, 34));
  const tab = (href, on, icon, label, extra) => a("a", {href, class: [on ? "on" : null, extra].filter(Boolean).join(" ") || null,
    "aria-current": on ? "page" : null}, a("span", {class: "tab-icon", html: B[icon]}), a("span", {class: "tab-label"}, label));
  return Re(t, [a("a", {
    class: "brand",
    href: "#/"
  }, a("span", {
    class: "brand-mark",
    html: B.play
  }), "Watcher"), a("nav", {
    class: "nav"
  }, tab("#/", e === "", "home", "Home"), tab("#/search", e === "search", "search", "Search", "phone-only"),
     tab("#/list", e === "list", "plus", "My List"), tab("#/settings", e === "settings", "person", "Profile")), a("div", {
    class: "spacer"
  }), a("label", {
    class: "search-box"
  }, F("search"), s), o]), e === "search" && setTimeout(() => {
    s.focus(), s.setSelectionRange(9999, 9999);
  }), t;
}
function Te() {
  document.querySelectorAll(".menu").forEach(e => e.remove());
}
document.addEventListener("click", Te);
function qt() {
  if (document.querySelector(".menu")) return Te();
  let e = N(),
    t = a("div", {
      class: "menu",
      onclick: n => n.stopPropagation()
    }, a("div", {
      class: "who"
    }, e?.email || e?.name || ""), c.profiles.filter(n => n.id !== c.activeId).map(n => a("button", {
      onclick: () => It(n)
    }, ge(n.avatar, 26), n.name)), a("button", {
      onclick: () => {
        c.choosing = !0, c.managing = !1, M();
      }
    }, "Switch profile"), a("hr"), a("a", {
      href: "#/settings",
      onclick: Te
    }, "Settings"));
  document.body.append(t);
}
function E(e, {
  progress: t,
  href: n,
  caption: s,
  wide: r,
  onDismiss: i,
  dismissLabel: dl,
  detailOnly = false,
  current = false
} = {}) {
  const art = r ? (ie(e) || e.poster) : e.poster;
  let o = e.posterShape === "landscape" ? "wide" : e.posterShape === "square" ? "square" : "",
    l = art ? a("img", {
      src: art,
      alt: "",
      loading: "lazy",
      onerror: p => {
        // A wide card whose backdrop is missing shows the poster before falling back to the title.
        if (e.poster && p.target.dataset.tried !== "poster" && p.target.src !== e.poster) {
          p.target.dataset.tried = "poster";
          p.target.src = e.poster;
          return;
        }
        p.target.replaceWith(a("span", {class: "fallback"}, e.name));
      }
    }) : a("span", {
      class: "fallback"
    }, e.name),
    d = c.byId.get(e.id)?.isWatched && !t,
    u = a("a", {
      class: `card ${r ? "wide" : o}`,
      href: n || fe(e),
      onclick: event => {
        if (document.querySelector(".title-menu")) {event.preventDefault();return}
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0 || detailOnly) return;
        if ((e.type === "movie" || isLive(e)) && (n || pref("mode","instant") !== "details")) {
          event.preventDefault();
          ue(e,null);
        }
      },
      title: e.name
    }, a("div", {
      class: "art"
    }, l, t ? a("div", {
      class: "bar"
    }, a("i", {
      style: {
        width: Math.max(4, t * 100) + "%"
      }
    })) : null, d ? a("span", {
      class: "tick",
      title: "Watched",
      html: B.check
    }) : null), s ? a("div", {
      class: "cap"
    }, a("b", {}, e.name), s) : null);
  if (r) u.children[0].append(a("span",{class:"resume-play","aria-hidden":"true"},F("play")));
  const wrap = a("div",{class:"card-wrap" + (current ? " current" : "")},u);
  const options = a("button",{class:"card-menu","aria-label":"Options for "+e.name, title:"Details and options",
    onclick:()=>cardMenu(e,wrap,i,dl,r)}, "•••");
  wrap.append(options);
  let timer, origin;
  const clear=()=>{clearTimeout(timer);origin=null};
  u.addEventListener("pointerdown",event=>{
    if(event.pointerType!=="touch")return;
    origin=[event.clientX,event.clientY];
    timer=setTimeout(()=>{clear();options.click()},550);
  });
  u.addEventListener("pointermove",event=>{if(origin && Math.hypot(event.clientX-origin[0],event.clientY-origin[1])>9)clear()});
  for(const name of ["pointerup","pointercancel","pointerleave"])u.addEventListener(name,clear);
  u.addEventListener("contextmenu",event=>{event.preventDefault();clear();options.click()});
  return wrap;
}
function O(e, t, {
  seeAll: n
} = {}) {
  let s = a("div", {
      class: "strip"
    }, t),
    r = i => s.scrollBy({
      left: i * s.clientWidth * .85,
      behavior: "smooth"
    });
  return a("section", {
    class: "row"
  }, a("div", {
    class: "row-head"
  }, a("h2", {}, e), n ? a("a", {
    href: n
  }, "See all") : null), a("button", {
    class: "arrow left",
    "aria-label": "Scroll left",
    html: B.left,
    onclick: () => r(-1)
  }), s, a("button", {
    class: "arrow right",
    "aria-label": "Scroll right",
    html: B.right,
    onclick: () => r(1)
  }));
}
var D = () => a("div", {
  class: "spinner",
  role: "progressbar",
  "aria-label": "Loading"
});
function Ft(e, t) {
  if (Date.now() - c.lastRefresh > 3e4) {
    let h = gt();
    se().then(() => {
      t() && he().parts.length === 0 && gt() !== h && refreshView();
    });
  }
  let n = a("div", {}, a("div", {
      style: {
        height: "92px"
      }
    })),
    s = c.error ? a("div", {
      class: "notice",
      style: {
        marginTop: "90px"
      }
    }, c.error) : null,
    r = a("div"),
    i = a("div"),
    o = a("div"),
    l = a("div"),
    d = a("div");
  const charts=a("div"), sportsSlot=a("div"), explore=exploreTiles();
  Re(e, [n,s,r,explore.el,i,sportsSlot,charts,o,l,d]);
  loadCharts().then(rows=>{
    if(!t())return;
    charts.replaceChildren(...rows.map(row=>O(row.title,row.items.map(item=>
      a("div",{class:"ranked"},a("span",{class:"rank"},String(item.rank)),Ni(item))))));
  }).catch(()=>{});
  let u = jt();
  u.length && r.append(O("Continue Watching", u.slice(0, 30).map((h, index) => {
    let v = Z(h),
      I = h.videoId && h.videoId !== h.id ? h.videoId.split(":") : null,
      _ = I && I.length >= 3 ? `S${I[I.length - 2]} E${I[I.length - 1]}` : h.duration ? `${Math.max(1, Math.round((h.duration - h.timeOffset) / 6e4))} min left` : null;
    return E(v, {
      wide: true, progress: h.progress || null,
      href: fe(v, h.videoId || h.id),
      caption: [_, I && I.length>=3 && h.duration && h.timeOffset>1 ? Math.max(1,Math.ceil((h.duration-h.timeOffset)/60000))+" min left":null].filter(Boolean).join(" · "),
      onDismiss: C => {
        C.preventDefault(), _t(h), C.target.closest(".card-wrap").remove(), K("Removed from Continue Watching");
      },
      current: index === 0
    });
  })));
  let p = Ke();
  p.length && o.append(O("My List", p.slice(0, 30).map(h => E(Z(h))), {
    seeAll: "#/list"
  }));
  let g = !1,
    b = h => {
      if (g || !t()) return;
      let v = h.filter(I => ie(I) && (I.description || I.background));
      v.length && (g = !0, spotlight(n,v.slice(0,6),t));
    },
    m = c.activeId+"|"+c.library.filter(h=>h.isWatched||h.timeOffset>0||h.isInLibrary).map(h=>h.id+":"+h.videoId+":"+h.isWatched+":"+h.isInLibrary).join(","),
    Ni = v => E(v, {
      dismissLabel: "Not Interested",
      onDismiss: C => {
        C.preventDefault(), Nx(v), C.target.closest(".card-wrap").remove(), K(`Got it. ${v.name} won't be recommended again.`);
      }
    }),
    f = data => {
      if(!t())return;
      const seen = new Set(Nl().map(x=>x.split("|")[0]));
      const unique=items=>items.filter(v=>!seen.has(v.id)&&seen.add(v.id));
      const h={recommended:unique(data.recommended),fresh:unique(data.fresh),gems:unique(data.gems||[]),
        because:data.because.map(row=>({...row,items:unique(row.items)})).filter(row=>row.items.length),
        trending:unique(data.trending)};
      t() && (i.replaceChildren(...(h.recommended.length ? [O("Picked for You", h.recommended.map(Ni))] : [])), l.replaceChildren(...(h.trending.length ? [O("Trending Now", h.trending.map(Ni))] : []), ...(h.fresh.length ? [O("New for You", h.fresh.map(Ni))] : []), ...(h.gems?.length ? [O("Hidden Gems", h.gems.map(Ni))] : []), ...h.because.map(v => O(v.title, v.items.map(Ni)))), b([...h.recommended.slice(0, 6), ...h.trending.slice(0, 4)]));
    };
  const cache = c.recs;
  if (cache.key !== m) {
    cache.key=m; cache.data=null;
    cache.p=dt(c.library).then(h=>c.recs===cache && cache.key===m ? cache.data=h : null)
      .catch(()=>{if(cache.key===m)cache.key="";return null});
  }
  if(cache.data)f(cache.data);
  else cache.p?.then(h=>{if(h && h===c.recs.data)f(h)});

  const sportsList = sportsCatalogs()[0];
  if (sportsList) {
    U.catalog(sportsList.addon, sportsList.catalog).then(items => {
      if (!t() || !items.length) return;
      explore.art("sports", ie(items[0]) || items[0].poster);
      sportsSlot.replaceChildren(O("Live Sports", items.slice(0, 20).map(I => E(I, {wide: true, caption: eventStatus(I)})), {seeAll: "#/shelf/sports"}));
    }).catch(() => {});
  }
  let y = Ht(),
    k = y.map(h => h.addon.transportUrl + h.catalog.type + h.catalog.id).join(),
    S = h => {
      for (const kind of ["movie", "series"]) {
        const pick = h.flatMap(v => v.items).find(v => v.type === kind && v.background);
        if (pick) explore.art(kind, pick.background);
      }
      t() && (d.replaceChildren(...h.map(v => O(Ce(v.addon, v.catalog), v.items.map(I => E(I)), {
        seeAll: `#/catalog?addon=${encodeURIComponent(v.addon.transportUrl)}&type=${encodeURIComponent(v.catalog.type)}&id=${encodeURIComponent(v.catalog.id)}`
      }))), setTimeout(() => b(h[0]?.items.slice(0, 8) || []), c.recs.data ? 0 : 2500), !h.length && !u.length && !p.length && c.addons.length && d.append(a("div", {
        class: "empty"
      }, a("h2", {}, "No catalogs yet"), "None of your addons have catalogs. Add Cinemeta in Profile to fill Home.")));
    };
  c.home.rows && c.home.key === k ? S(c.home.rows) : y.length ? (d.append(D()), Promise.all(y.map(async h => ({
    ...h,
    items: await U.catalog(h.addon, h.catalog).catch(() => [])
  }))).then(h => {
    if(!t())return;
    let v = h.filter(I => I.items.length);
    c.home = {
      key: k,
      rows: v
    }, S(v);
  })) : c.addons.length || d.append(c.refreshing ? D() : a("div", {
    class: "empty"
  }, a("h2", {}, "Nothing to show"), "Your account has no addons yet. Add some in Profile."));
}
function Kt(e) {
  let t = ie(e);
  return a("section", {
    class: "hero"
  }, a("div", {
    class: "hero-art"
  }, t ? a("img", {
    src: t,
    alt: ""
  }) : null), a("div", {
    class: "hero-copy"
  }, e.logo ? a("img", {
    class: "hero-logo",
    src: e.logo,
    alt: e.name
  }) : a("h1", {
    class: "hero-title"
  }, e.name), a("p", {
    class: "hero-meta"
  }, [e.releaseInfo, e.genres?.[0] || oe(e.type), e.imdbRating ? "\u2605 " + e.imdbRating : null].filter(Boolean).join("  \u2022  ")), e.description ? a("p", {
    class: "hero-desc"
  }, e.description) : null, a("div", {
    class: "hero-actions"
  }, a("a", {
    class: "btn white",
    href: fe(e, "auto"),
    onclick: event=>{if(e.type==="movie"){event.preventDefault();ue(e,null)}}
  }, F("play"), c.byId.get(e.id)?.timeOffset>=A.restart*1000?"Resume":"Play"), listButton(e, true), a("a", {
    class: "btn round",
    href: fe(e),
    "aria-label": "More info about " + e.name,
    title: "More info"
  }, F("info"), a("span", {class: "label"}, "More info")))));
}
var bt = 0,
  V = null;
function Gt(e, t) {
  const field = a("input", {type: "search", placeholder: "Movies and shows", "aria-label": "Search", value: t.get("q") || ""});
  let timer;
  field.addEventListener("input", () => {
    searchTyping(field.value.trim());
    clearTimeout(timer), timer = setTimeout(() => {
      const q = field.value.trim();
      history.replaceState(null, "", "#/search" + (q ? "?q=" + encodeURIComponent(q) : "")), Mt(q);
    }, 350);
  });
  V = a("div", {class: "results"});
  e.append(a("div", {class: "page search-page"}, a("h1", {}, "Search"), a("label", {class: "page-search"}, F("search"), field), V)),
    Mt(t.get("q") || "");
}
// The query the results area shows (or is loading). Typing something else hides the old results at once,
// so nothing from an earlier search can be opened, and shows loading until the new answer arrives.
var searchShown = null;
function searchTyping(q) {
  if (!V || !V.isConnected || q === searchShown) return;
  if (!q) return void Mt("");
  ++bt, searchShown = q;
  V.replaceChildren(a("h1", {}, `Results for \u201C${q}\u201D`), D());
}
async function Mt(e) {
  let t = ++bt;
  if (!V) return;
  searchShown = e;
  if (!e) {
    // Before typing: popular titles to browse.
    const popular = [...(c.home.rows || []).flatMap(r => r.items)];
    loadCharts().catch(() => []).then(rows => {
      if (t !== bt) return;
      const seen = new Set(), items = [...rows.flatMap(r => r.items), ...popular].filter(v => !seen.has(v.id) && seen.add(v.id)).slice(0, 40);
      V.replaceChildren(...(items.length ? [a("div", {class: "grid big"}, items.map(v => E(v)))]
        : [a("div", {class: "empty"}, "Type a movie or show to search your addons.")]));
    });
    return;
  }
  V.replaceChildren(a("h1", {}, `Results for \u201C${e}\u201D`), D());
  let n = await U.search(e, c.addons);
  if (t !== bt) return;
  if (V.replaceChildren(a("h1", {}, `Results for \u201C${e}\u201D`)), !n.length) return V.append(a("div", {
    class: "empty"
  }, a("h2", {}, "No matches"), "Try a different spelling, or search for the original title."));
  // Every addon's answers in one grid, each title once.
  const seen = new Set();
  V.append(a("div", {class: "grid big"}, n.flatMap(r => r.items).filter(i => !seen.has(i.id) && seen.add(i.id)).map(i => E(i))));
}
function Yt() {
  let e = [];
  for (let t of c.addons) for (let n of t.manifest.catalogs) [...n.required].every(s => s === "genre") && !(n.required.size === 0 && n.supported.has("search") && n.supported.size === 1) && e.push({
    addon: t,
    catalog: n
  });
  return e;
}
function Jt(e, t, n) {
  let s = Yt(),
    r = a("div", {
      class: "page"
    }, a("h1", {}, "Discover"));
  if (e.append(r), !s.length) return r.append(a("div", {
    class: "empty"
  }, a("h2", {}, "No catalogs"), "Your addons don't offer any catalogs to browse."));
  let i = [...new Set(s.map(m => m.catalog.type))],
    o = i.includes(t.get("type")) ? t.get("type") : i[0],
    l = s.filter(m => m.catalog.type === o),
    d = m => m.addon.transportUrl + "|" + m.catalog.id,
    u = l.find(m => d(m) === t.get("cat")) || l[0],
    p = u.catalog.genres,
    g = p.includes(t.get("genre")) ? t.get("genre") : u.catalog.required.has("genre") ? p[0] : "",
    b = m => {
      let f = new URLSearchParams({
        type: o,
        cat: d(u),
        genre: g,
        ...m
      });
      m.type && (f.delete("cat"), f.delete("genre")), m.cat && f.delete("genre"), location.hash = "#/discover?" + f.toString();
    };
  r.append(a("div", {
    class: "filters"
  }, a("div", {
    class: "chips"
  }, i.map(m => a("button", {
    class: "chip" + (m === o ? " on" : ""),
    onclick: () => b({
      type: m
    })
  }, oe(m)))), a("select", {
    class: "select",
    "aria-label": "Catalog",
    onchange: m => b({
      cat: m.target.value
    })
  }, l.map(m => a("option", {
    value: d(m),
    selected: m === u ? !0 : null
  }, `${m.catalog.name || m.addon.manifest.name}`))), p.length ? a("select", {
    class: "select",
    "aria-label": "Genre",
    onchange: m => b({
      genre: m.target.value
    })
  }, u.catalog.required.has("genre") ? null : a("option", {
    value: ""
  }, "All genres"), p.map(m => a("option", {
    value: m,
    selected: m === g ? !0 : null
  }, m))) : null)), Lt(r, u.addon, u.catalog, g ? [["genre", g]] : [], n);
}
function Zt(e, t, n) {
  let s = c.addons.find(o => o.transportUrl === t.get("addon")),
    r = s?.manifest.catalogs.find(o => o.type === t.get("type") && o.id === t.get("id")),
    i = a("div", {
      class: "page"
    });
  if (e.append(i), !r) return i.append(a("div", {
    class: "empty"
  }, a("h2", {}, "Catalog not found"), "This addon may have been removed."));
  i.append(a("h1", {}, Ce(s, r))), Lt(i, s, r, [], n);
}
function Lt(e, t, n, s, r) {
  let i = a("div", {
      class: "grid"
    }),
    o = a("div", {
      style: {
        textAlign: "center",
        margin: "30px 0"
      }
    });
  e.append(i, o);
  let l = new Set(),
    d = !1,
    u = !1,
    p = async () => {
      if (d || u) return;
      d = !0, o.replaceChildren(D());
      let g = l.size,
        b = [];
      try {
        b = await U.catalog(t, n, g ? [...s, ["skip", String(g)]] : s);
      } catch {}
      if (!r()) return;
      let m = b.filter(f => !l.has(f.id));
      m.forEach(f => {
        l.add(f.id), i.append(E(f));
      }), d = !1, u = !m.length || !n.supportsSkip, o.replaceChildren(u ? l.size ? "" : a("div", {
        class: "empty"
      }, a("h2", {}, "Nothing here"), "This catalog came back empty.") : a("button", {
        class: "btn",
        onclick: p
      }, "Load more"));
    };
  p();
}
function Xt(e, t) {
  // My List is filtered and sorted once per visit, not once per use.
  let all = Ke(),
    r = [...new Set(all.map(o => o.type))],
    // A type whose last title was removed falls back to All, so the remaining titles show.
    n = r.includes(t.get("type")) ? t.get("type") : "",
    s = n ? all.filter(o => o.type === n) : all,
    i = a("div", {
      class: "page"
    }, a("h1", {}, "My List"));
  if (e.append(i), r.length > 1 && i.append(a("div", {
    class: "filters"
  }, a("div", {
    class: "chips"
  }, a("a", {
    class: "chip" + (n ? "" : " on"),
    href: "#/list",
    style: {
      display: "inline-flex",
      alignItems: "center",
      textDecoration: "none"
    }
  }, "All"), r.map(o => a("a", {
    class: "chip" + (o === n ? " on" : ""),
    href: "#/list?type=" + o,
    style: {
      display: "inline-flex",
      alignItems: "center",
      textDecoration: "none"
    }
  }, oe(o)))))), t.get("type") && !n && history.replaceState(null, "", "#/list"), !s.length) return i.append(a("div", {
    class: "empty"
  }, a("h2", {}, "Your list is empty"), "Open a movie or show and choose Add to My List. It syncs across all your devices."));
  i.append(a("div", {
    class: "grid big"
  }, s.map(o => E(Z(o)))));
}
async function Qt(e, t, n, s, r) {
  if (!t || !n) return;
  e.append(D());
  let i = c.byId.get(n),
    o = await U.meta(c.addons, t, n);
  if (!r()) return;
  if (!o && i && (o = {
    ...Z(i),
    videos: [],
    genres: []
  }), !o) {
    e.replaceChildren(a("div", {
      class: "page"
    }, a("div", {
      class: "empty"
    }, a("h2", {}, "Couldn't load this title"), "None of your addons have details for it. Add Cinemeta in Profile, or try again.")));
    return;
  }
  o.type = o.type || t, e.replaceChildren();
  let l = tt(o),
    d = l ? Ue(o) : [],
    u = () => c.byId.get(o.id),
    p = () => {
      if (!l) return null;
      let C = u();
      return C?.videoId && d.find(Ee => Ee.id === C.videoId) || d.find(Ee => (Ee.season ?? 0) > 0) || d[0];
    },
    g = ie(o),
    b = p(),
    m = u(),
    f = Ct(o.id, b ? b.id : le(o)),
    y = l ? `${f ? "Resume" : "Play"} ${H(b)}` : f ? "Resume" : "Play",
    k = a("button", {
      class: "btn round"
    }),
    S = () => {
      let C = !!u()?.isInLibrary;
      k.replaceChildren(F(C ? "check" : "plus"), a("span", {class: "label"}, C ? "In My List" : "Add to My List"));
      k.setAttribute("aria-label", C ? "Remove from My List" : "Add to My List");
    };
  k.onclick = () => {
    let C = Nt(o);
    S(), K(C ? "Added to My List" : "Removed from My List");
  }, S();
  let h = () => l ? ue(o, p()) : ue(o, null),
    seasonsCount = l ? Oe(o).filter(C => C > 0).length : 0,
    v = [o.releaseInfo, o.genres?.[0], l ? null : o.runtime, l ? (seasonsCount === 1 ? "1 Season" : `${seasonsCount} Seasons`) : null].filter(Boolean);
  e.append(a("section", {
    class: "hero detail-hero"
  }, a("div", {
    class: "hero-art"
  }, g ? a("img", {
    src: g,
    alt: ""
  }) : null), a("div", {
    class: "hero-copy"
  }, o.logo ? a("img", {
    class: "hero-logo",
    src: o.logo,
    alt: o.name,
    onerror: C => C.target.replaceWith(a("h1", {
      class: "hero-title"
    }, o.name))
  }) : a("h1", {
    class: "hero-title"
  }, o.name), a("div", {
    class: "facts"
  }, v.map(C => a("span", {}, C)), o.imdbRating ? a("span", {
    class: "rating"
  }, o.imdbRating) : null), o.description ? a("p", {
    class: "hero-desc",
    style: {
      WebkitLineClamp: 5
    }
  }, o.description) : null, a("div", {
    class: "hero-actions"
  }, a("button", {
    class: "btn white",
    onclick: h
  }, F("play"), y), k, a("details", {class: "more-options inline"}, a("summary", {class: "btn round", "aria-label": "More playback options"}, "\u22ef"),
    f ? a("button",{class:"btn small",onclick:()=>ue(o,p(),true,true)},"Start Over") : null,
    a("button", {class: "btn small", onclick: () => me(o, p())}, "Choose Stream"))), f && m?.duration ? a("p", {
    class: "resume-note"
  }, a("span", {
    class: "bar"
  }, a("i", {
    style: {
      width: m.progress * 100 + "%"
    }
  })), m.duration > m.timeOffset ? `${Math.max(1, Math.ceil((m.duration - m.timeOffset) / 60000))} min left` : `${et(f)} watched`) : null,
    titleActions(o), o.genres?.length ? a("p", {
    class: "genres"
  }, o.genres.slice(0, 5).join(", ")) : null))), l && e.append(en(o, d, b));
  // On a phone the story comes after the episodes, like the streaming apps.
  o.description && e.append(a("p", {class: "after-desc"}, o.description));
  let I = a("div");
  e.append(I), qe(o).then(C => {
    r() && C.length && I.append(O("More Like This", C.map(be => E(be))));
  });
  let _ = s.get("play");
  if (_) {
    history.replaceState(null, "", fe(o));
    let C = _ === "auto" ? p() : d.find(be => be.id === _) || (l ? p() : null);
    if(_==="restart") ue(o,C,true,true);
    else if(_==="streams") me(o,C);
    else if(l || o.type!=="series") ue(o,C);
  }
}
function en(e, t, n) {
  let s = Oe(e),
    r = n && s.includes(seasonGroup(n)) ? seasonGroup(n) : s[0],
    i = a("div", {
      class: "episodes"
    }),
    o = a("select", {
      class: "select",
      "aria-label": "Season",
      onchange: u => {
        r = Number(u.target.value), d();
      }
    }, s.map(u => a("option", {
      value: u,
      selected: u === r ? !0 : null
    }, seasonName(u, s)))),
    l = c.byId.get(e.id),
    d = () => {
      i.replaceChildren(...t.filter(u => seasonGroup(u) === r).map(u => {
        let p = u.released && Date.parse(u.released) > Date.now(),
          g = l?.videoId === u.id,
          b = g && l.progress ? l.progress : 0;
        return a("button", {
          class: "episode" + (p ? " upcoming" : "") + (g ? " current" : ""),
          onclick: () => p ? me(e,u) : ue(e, u)
        }, a("div", {
          class: "thumb"
        }, u.thumbnail ? a("img", {
          src: u.thumbnail,
          alt: "",
          loading: "lazy",
          onerror: m => m.target.remove()
        }) : null, b ? a("div", {
          class: "bar"
        }, a("i", {
          style: {
            width: b * 100 + "%"
          }
        })) : null), a("div", {}, a("h3", {}, (u.episode != null && u.title ? `${u.episode}. ` : "") + (u.title || H(u))), a("div", {
          class: "num"
        }, [p ? `Coming ${new Date(u.released).toLocaleDateString()}` : H(u), g ? "Up next" : null].filter(Boolean).join("  \xB7  ")),
          u.overview ? a("p", {}, u.overview) : null), p ? null : a("span", {class: "ep-play", html: B.play}));
      }));
    };
  return d(), a("section", {
    class: "section"
  }, a("div", {
    class: "season-bar"
  }, s.length > 1 ? a("label", {class: "season-pick"}, o, F("chevron")) : a("h2", {}, seasonName(r, s))), i);
}
async function Tt(e, t, n) {
  let s = U.streamAddons(c.addons, e.type, t);
  return await Promise.all(s.map(async i => {
    let o = [],
      l = !1;
    try {
      o = await U.streams(i, e.type, t);
    } catch {
      l = !0;
    }
    let d = {
      addon: i,
      streams: o,
      failed: l
    };
    return n?.(d), d;
  }));
}
// Start after a short ranking window when a playable result is ready.
// Drop superseded responses even if the provider ignores cancellation.
async function ue(e, t, fromStart=false, restart=false) {
  cancelLookup();
  const saved = c.byId.get(e.id);
  if (!t && e.type === "movie" && !e.defaultVideoId && saved?.isInContinueWatching && saved.videoId)
    e = {...e, defaultVideoId:saved.videoId};
  if(pref("mode","instant")==="manual")return me(e,t,null,restart);
  const id=t?.id||le(e), account=c.activeId, key=te(), page=yt;
  const groups=[], token=++lookupId;
  let settle, grace=false, closed=false;
  const ready=new Promise(resolve=>{settle=resolve});
  function done(){if(!closed){closed=true;settle()}}
  const hasChoice=()=>groups.some(g=>g.streams.some(stream=>ce(stream)&&rt(stream)));
  // After the short ranking window, start right away only with a result at the target
  // resolution. A weaker first result waits a little longer for slower providers.
  // Strong = target resolution, no camera copy or upscale, a WEB-DL/Blu-ray/remux source and a
  // labeled 5.1 or 7.1 layout. Everything else (stereo, mono, unlabeled audio, camera copies,
  // upscales) waits for the 5-second window or for every provider to answer.
  const top=qualityOrder()[0];
  const strong=()=>{const b=Le(groups.flatMap(g=>g.streams).filter(ce).filter(rt));if(!b)return false;
    const sc=Bt(b);return sc[0]===1&&resolutionOf(He(b))===top&&sc[4]>=4&&sc[6]>=2};
  const ready2=()=>grace&&(strong()||patient&&hasChoice());
  let patient=false;
  const timer=setTimeout(()=>{grace=true;if(ready2())done()},1500);
  const soft=setTimeout(()=>{patient=true;if(hasChoice())done()},5000);
  const limit=setTimeout(done,12000);
  const stop=()=>{clearTimeout(timer);clearTimeout(soft);clearTimeout(limit);done()};
  const sheet=a("dialog",{class:"lookup","aria-label":"Finding a stream"},D(),a("strong",{},e.name),
    a("span",{},"Finding the best stream…"),
    a("button",{class:"btn small",onclick:()=>{cancelLookup();me(e,t,null,restart)}},"Choose Stream"),
    a("button",{class:"btn small",onclick:cancelLookup},"Cancel"));
  document.body.append(sheet);
  sheet.addEventListener("cancel",cancelLookup);
  sheet.showModal?.();
  lookupCancel=()=>{stop();sheet.remove()};
  Tt(e,id,group=>{
    if(!closed){groups.push(group);if(ready2())done();return}
    // A late result becomes a backup for this playback only.
    const cur=L.current;
    if(token!==lookupId||!cur||cur.closing||cur.launch!==token||cur.videoId!==id||cur.meta?.id!==e.id||!Array.isArray(cur.candidates))return;
    for(const stream of group.streams)
      if(ce(stream)&&rt(stream)&&!cur.candidates.some(x=>x.url===stream.url))cur.candidates.push(stream);
    // This playback failed before any backup existed: the first one to arrive takes over.
    if(cur.pendingRetry)L.retryPending();
  }).then(done,done).finally(()=>{const cur=L.current;if(cur&&cur.pendingRetry&&cur.launch===token)cur.pendingRetry=false});
  await ready;
  stop();sheet.remove();
  if(token!==lookupId)return;
  lookupCancel=null;
  if(account!==c.activeId||key!==te()||page!==yt||document.hidden)return;
  const choices=groups.flatMap(g=>g.streams).filter(ce).filter(rt);
  const best=Le(choices);
  if(!best){K("No automatic match. Choose another stream.");return me(e,t,null,restart)}
  L.open({meta:e,video:t,stream:best,candidates:choices,fromStart,offset:restart?0:undefined,attempt:0,launch:token});
}
function me(e, t, n, restart=false) {
  cancelLookup();
  $e();
  q();
  let s = t ? t.id : le(e),
    r = a("div", {
      class: "drawer-body"
    }),
    i = a("input", {
      type: "checkbox",
      class: "switch",
      checked: T.onlyWorking ? !0 : null
    }),
    o = a("button", {
      class: "btn white small",
      disabled: !0
    }, F("play"), "Play best match"),
    l = a("aside", {
      class: "drawer",
      role: "dialog",
      "aria-label": "Streams"
    }, a("div", {
      class: "drawer-head"
    }, a("div", {
      class: "top"
    }, a("h2", {}, e.name), a("button", {
      class: "icon-btn",
      "aria-label": "Close",
      html: B.close,
      onclick: q
    })), t ? a("p", {}, `${H(t)}${t.title ? " \xB7 " + t.title : ""}`) : null, a("div", {
      class: "actions"
    }, o, a("label", {}, i, "Only streams that play now"))), r),
    d = a("div", {
      class: "scrim",
      onclick: q
    });
  document.body.append(d, l), document.body.style.overflow = "hidden";
  let u = [],
    p = () => {
      let b = i.checked;
      r.replaceChildren();
      let m = !1;
      for (let y of u) {
        let k = y.streams.filter(S => b ? ce(S) : !0);
        if (!(!k.length && !y.failed)) {
          m = !0, r.append(a("div", {
            class: "group-head"
          }, y.addon.manifest.logo ? a("img", {
            src: y.addon.manifest.logo,
            alt: "",
            onerror: S => S.target.remove()
          }) : null, y.addon.manifest.name, y.failed ? " \u2013 didn't respond" : ""));
          for (let S of k) r.append(tn(e, t, S, u, restart));
        }
      }
      g ? r.append(D()) : m || r.append(a("div", {
        class: "empty",
        style: {
          padding: "40px 10px"
        }
      }, a("h2", {}, "No streams"), b && u.some(y => y.streams.length) ? "None of these play right away. Turn off \u201COnly streams that play now\u201D to see them all." : "Your addons didn't find any streams for this."));
      let f = u.flatMap(y => y.streams).filter(ce);
      o.disabled = !f.length, o.onclick = () => {
        let y = Le(f);
        y && (q(), L.open({
          meta: e,
          video: t,
          stream: y,
          candidates: f, offset:restart?0:undefined
        }));
      };
    };
  i.onchange = () => {
    T.onlyWorking = i.checked, p();
  };
  let g = !0;
  if (n) {
    u.push(...n), g = !1, p();
    return;
  }
  p(), Tt(e, s, b => {
    u.push(b), l.isConnected && p();
  }).then(() => {
    g = !1, l.isConnected && p();
  });
}
function tn(e, t, n, s, restart=false) {
  let r = Ve(n),
    i = !!n.url,
    o = je(n),
    l = [r.res, r.hdr, r.codec, r.audio, r.container].filter(Boolean);
  return a("button", {
    class: "stream" + (i ? "" : " disabled"),
    onclick: () => {
      n.url ? (q(), L.open({
        meta: e,
        video: t,
        stream: n,
        offset:restart?0:undefined, candidates: s.flatMap(d => d.streams).filter(ce)
      })) : n.externalUrl || n.ytId ? window.open(n.externalUrl || `https://www.youtube.com/watch?v=${n.ytId}`, "_blank", "noopener") : K("This is a torrent link. Watcher on the web plays debrid links only.");
    }
  }, a("span", {
    class: "name"
  }, st(n)), a("span", {
    class: "size"
  }, r.size || ""), a("span", {
    class: "badges"
  }, l.map(d => a("span", {
    class: "badge"
  }, d)), o ? a("span", {
    class: "badge warn"
  }, "Not downloaded yet") : null, i && !o && !r.browserOk ? a("span", {
    class: "badge warn"
  }, "May not play in browser") : null, n.url && X.isBad(n.url) ? a("span", {
    class: "badge warn"
  }, "Failed recently") : null, !n.url && n.infoHash ? a("span", {
    class: "badge warn"
  }, "Torrent only") : null), Me(n) ? a("span", {
    class: "desc"
  }, Me(n)) : null);
}
function q() {
  document.querySelectorAll(".drawer, .scrim").forEach(e => e.remove()), document.body.style.overflow = "";
}
var L = {
  current: null,
  open({
    meta: e,
    video: t,
    stream: n,
    candidates: s = [],
    attempt = null, offset, fromStart: fs, launch = null
  }) {
    $e();
    this.current && this.close({
      silent: !0,
      switchingSource: this.current.videoId === (t?.id || le(e)) && this.current.meta.id === e.id,
      keepHistory: !0
    });
    let r = t ? t.id : le(e),
      i = t ? nt(e, t.id) : null,
      o = Ze(e),
      l = offset ?? (pref("resume",true) ? Ct(e.id, r, !fs) || 0 : 0),
      d = a("video", {
        controls: !0,
        autoplay: !0,
        playsinline: !0,
        preload: "auto"
      });
    d.src = n.url;
    let u = a("div", {
        class: "panel",
        hidden: !0
      }),
      p = a("div", {
        class: "alert",
        hidden: !0
      }),
      g = i ? a("button", {
        class: "btn white next-up",
        hidden: !0,
        onclick: () => this.playNext()
      }, F("next"), `Next: ${H(i)}`) : null,
      b = a("div", {
        class: "center-msg"
      }, "Loading\u2026"),
      m = t ? `${H(t)}${t.title ? " \xB7 " + t.title : ""}` : [e.releaseInfo, Ve(n).res].filter(Boolean).join(" \xB7 "),
      f = a("div", {
        class: "chrome"
      }, a("button", {
        class: "icon-btn",
        "aria-label": "Back",
        html: B.back,
        onclick: () => this.close()
      }), a("div", {
        class: "titles"
      }, a("b", {}, e.name), a("span", {}, m)), a("button", {
        class: "icon-btn",
        "aria-label": "Subtitles",
        title: "Subtitles",
        html: B.cc,
        onclick: v => {
          v.stopPropagation(), this.toggleSubs();
        }
      }), a("button", {
        class: "icon-btn",
        "aria-label": "More options",
        title: "More",
        html: B.more,
        onclick: v => {
          v.stopPropagation(), this.toggleMore();
        }
      })),
      y = !t && e.type === "movie" && e.id.startsWith("tt"),
      k = y ? a("button", {
        class: "btn white next-up",
        hidden: !0,
        onclick: () => {
          h.wantsPost = !0, this.close();
        }
      }, a("span", {
        html: B.list,
        style: {
          display: "contents"
        }
      }), "More Like This") : null,
      S = a("div", {
        class: "player"
      }, d, b, f, u, p, g, k);
    q(), document.body.append(S), document.body.style.overflow = "hidden", history.state?.player || history.pushState({
      player: !0
    }, "");
    let h = this.current = {
      meta: e,
      video: t,
      stream: n,
      candidates: s, attempt, offset:l, launch,
      videoId: r,
      next: i,
      seed: o,
      root: S,
      v: d,
      panel: u,
      alertBox: p,
      nextBtn: g,
      moreBtn: k,
      status: b,
      isMovie: y,
      similar: y ? qe(e).catch(() => []) : null,
      wantsPost: !1,
      acct: te() ? {
        key: te(),
        id: c.activeId
      } : null,
      lastPos: null,
      watchedMs: 0,
      lastSync: Date.now(),
      started: !1,
      subs: null,
      subsLoading: null,
      tracks: [],
      audioChecked: !1,
      failed: !1
    };
    d.addEventListener("loadedmetadata", () => {
      l > 1 && l < (d.duration || 1 / 0) - 5 && (d.currentTime = l), h.started = !0, b.textContent = "", this.loadSubs(!0);
    }), d.addEventListener("waiting", () => {
      b.textContent = h.started ? "" : "Loading\u2026";
    }), d.addEventListener("playing", () => {
      b.textContent = "";
    }), d.addEventListener("error", () => {
      this.current === h && !h.closing && this.failed("This stream won't play in your browser", "The file's format isn't supported here, or the link stopped working.");
    }), d.addEventListener("ended", () => {
      this.current === h && (i && allowNext() ? this.playNext() : y && (h.wantsPost = !0, this.close()));
    }), d.addEventListener("click", () => {
      u.hidden || (u.hidden = !0);
    }), h.timer = setInterval(() => this.tick(), 1e3), this.idle(), S.addEventListener("mousemove", () => this.idle()), S.addEventListener("click", v => {
      u.contains(v.target) || (u.hidden = !0), this.idle();
    }), h.keys = v => this.key(v), document.addEventListener("keydown", h.keys), this.mediaSession(), d.play().catch(err=>{
      if(this.current===h && err.name==="NotAllowedError"){
        const go=a("button",{class:"btn white tap-start",onclick:()=>d.play().then(()=>go.remove()).catch(()=>K("Use the video controls to start playback."))},"Tap to play");
        S.append(go);
        d.addEventListener("playing",()=>go.remove(),{once:true});
      }
    });
  },
  idle() {
    let e = this.current;
    e && (e.root.classList.remove("idle"), clearTimeout(e.idleTimer), e.idleTimer = setTimeout(() => {
      !e.v.paused && e.panel.hidden && e.root.classList.add("idle");
    }, 3e3));
  },
  tick() {
    let e = this.current;
    if (!e) return;
    if (!e.started) {
      // Nothing has played for 20 seconds after opening (not paused by the viewer, not seeking).
      const v = e.v;
      e.startTicks = !e.failed && !e.closing && !v.paused && !v.seeking ? (e.startTicks || 0) + 1 : 0;
      if (e.startTicks >= 20) { e.startTicks = 0; this.failed("This stream didn't start", "Nothing played for 20 seconds. Try another stream.", !1, !0); }
      return;
    }
    let t = e.v,
      n = t.currentTime,
      s = !t.paused && !t.ended;
    // Playing but not moving for 20 seconds (not paused, not seeking): try a backup at this spot.
    e.stallTicks = s && !t.seeking && e.lastPos != null && n === e.lastPos ? (e.stallTicks || 0) + 1 : 0;
    if (e.stallTicks >= 20 && !e.failed) {
      e.stallTicks = 0;
      this.failed("This stream stopped loading", "It hasn't moved for 20 seconds. Try another stream.", !1, !0);
      return;
    }
    // It started moving again after a startup or loading stall: keep it, and drop the switch.
    if (e.failedTemp && s && !t.seeking && e.lastPos != null && n > e.lastPos) this.recovered(e);
    // Sound came back after a no-sound warning: keep it, and drop the switch and the warning.
    if (e.alertKind === "sound" && soundState(t) === !0) this.recovered(e);
    if(e.nextBtn && t.duration>0){
      const left=Math.ceil(t.duration-n);
      e.nextBtn.textContent=allowNext() && left<=5 ? "Next episode in "+left+"s" : "Next · "+H(e.next);
    }
    s && e.lastPos != null && n > e.lastPos && n - e.lastPos < 3 && (e.watchedMs += (n - e.lastPos) * 1e3), e.lastPos = n, e.nextBtn && (e.nextBtn.hidden = !(t.duration && t.duration - n < 60)), e.moreBtn && (e.moreBtn.hidden = !vt(n, t.duration)), Date.now() - e.lastSync > 6e4 && this.sync(!1), !e.videoChecked && s && n - (e.firstPos ??= n) > 5 && (e.videoChecked = !0, (t.videoWidth === 0 || t.getVideoPlaybackQuality?.().totalVideoFrames === 0 || "webkitDecodedFrameCount" in t && t.webkitDecodedFrameCount === 0) && (e.audioChecked = !0, this.failed("No picture in this browser", "This file's video format can't play in a browser. Try another stream, or open it in a player app."))), !e.audioChecked && s && n - (e.firstPos ??= n) > 6 && (e.audioChecked = !0, soundState(t) === !1 && this.failed("No sound in this browser", "This file's audio (usually Dolby or DTS) can't play in a browser. Try another stream, or open it in a player app.", !e.candidates?.some(x => x.url !== e.stream.url && !X.isBad(x.url))));
  },
  sync(e) {
    let t = this.current;
    if (!t || !t.started) return;
    t.lastSync = Date.now();
    let n = t.v.currentTime,
      s = t.v.duration || 0,
      // Closing in the first few seconds clears the resume point in Stremio too, the same rule as the apps
      // and as this browser's own copy (under 5 seconds is the start).
      reset = !!e && n < A.restart;
    !isLive(t.meta) && (n > 0 || t.watchedMs > 0 || reset) && (zt(t.seed, {
      videoId: t.videoId,
      resetToStart: reset,
      positionMs: Math.round(n * 1e3),
      durationMs: Number.isFinite(s) ? Math.round(s * 1e3) : 0,
      watchedMs: Math.round(t.watchedMs),
      closing: e,
      nextVideoId: t.next?.id || null
    }, t.acct), t.watchedMs = 0);
  },
  close({
    silent: e = !1,
    switchingSource = false,
    keepHistory: t = !1,
    after: n = null
  } = {}) {
    let s = this.current;
    if (!s) return;
    s.closing = !0;
    if (!switchingSource || s.watchedMs > 0) this.sync(!switchingSource);
    let r = s.v.currentTime,
      i = s.v.duration || 0,
      o = i > 0 && r > i * A.credits;
    if (!switchingSource && s.started && !isLive(s.meta) && ownsSession(s.acct?.id,s.acct?.key) && ze.set(s.videoId, o || r < A.restart ? null : r, s.acct ? s.acct.id : void 0), !e && s.isMovie && (s.wantsPost || vt(r, i))) {
      let l = n;
      n = () => {
        l?.(), nn(s.meta, s.similar);
      };
    }
    clearInterval(s.timer), clearTimeout(s.idleTimer), document.removeEventListener("keydown", s.keys), s.v.pause(), s.v.removeAttribute("src"), s.v.load(), s.tracks.forEach(l => URL.revokeObjectURL(l)), document.fullscreenElement && document.exitFullscreen().catch(() => {}), s.root.remove(), document.body.style.overflow = "", this.current = null, "mediaSession" in navigator && (navigator.mediaSession.metadata = null), !t && history.state?.player ? (this.pendingRender = !e, this.afterClose = n, history.back()) : (e || M(), n?.());
  },
  playNext() {
    let e = this.current;
    if (!e?.next || e.acct?.id!==c.activeId || e.acct?.key!==te()) return;
    let {
      meta: t,
      next: n
    } = e;
    this.close({
      silent: !0,
      keepHistory: !0
    }), ue(t, n, !0);
  },
  // A stall or missing sound cleared by itself: keep this stream and remove only its warning.
  recovered(s) {
    const kind = s.alertKind;
    s.pendingRetry = s.markOnReplace = !1;
    if (s.failedTemp) s.failed = s.failedTemp = !1;
    if (kind === "stall" || kind === "sound") { s.alertKind = null; s.alertBox.hidden = !0; }
  },
  // A backup arrived after this playback failed with nothing to switch to.
  retryPending() {
    const s = this.current;
    if (!s || !s.pendingRetry || s.closing) return;
    // Check once more right before switching: it may be playing fine again by now.
    if (s.v.seeking) return;
    if (s.alertKind === "stall" && (s.v.currentTime || 0) > (s.failPos ?? 0) + 0.25) { this.recovered(s); return; }
    if (s.alertKind === "sound" && soundState(s.v) === !0) { this.recovered(s); return; }
    if (s.attempt === null || s.attempt >= 2 || !pref("recover", true) || s.acct?.id !== c.activeId || s.acct.key !== te()) { s.pendingRetry = !1; return; }
    const r = s.candidates.filter(l => l.url !== s.stream.url && !X.isBad(l.url)), i = Le(r);
    if (!i) return;
    s.pendingRetry = !1;
    // Hidden for a week only now that it's actually replaced (stalls and silence can be temporary).
    if (s.markOnReplace) X.mark(s.stream.url);
    const position = s.v.currentTime || s.lastPos || s.offset || 0;
    this.open({meta: s.meta, video: s.video, stream: i, candidates: r, attempt: s.attempt + 1, offset: position, launch: s.launch});
    K("Trying another stream…");
  },
  // n: a soft problem (no sound) the viewer can choose to keep watching through.
  // temporary: a startup or loading stall, which can clear by itself.
  failed(e, t, n = !1, temporary = !1) {
    let s = this.current;
    if (!s || s.failed && !n) return;
    // A hard error hides the stream for a week right away; stalls and silence only when replaced.
    n || (s.failed = !0, s.failedTemp = temporary, temporary || X.mark(s.stream.url)), s.status.textContent = "";
    s.markOnReplace = n || temporary;
    s.alertKind = n ? "sound" : temporary ? "stall" : "error";
    // Where it stood when it stalled, so any forward movement afterwards counts as recovery.
    if (temporary) { s.failPos = s.v.currentTime || 0; if (s.lastPos == null) s.lastPos = s.failPos; }
    let r = s.candidates.filter(l => l.url !== s.stream.url && !X.isBad(l.url)),
      i = Le(r),
      o = s.alertBox;
    const automatic = s.attempt!==null && s.attempt<2 && pref("recover",true) &&
       s.acct?.id===c.activeId && s.acct.key===te();
    if(automatic && !n && i){
      if (s.markOnReplace) X.mark(s.stream.url);
      const position=s.v.currentTime || s.lastPos || s.offset || 0;
      this.open({meta:s.meta,video:s.video,stream:i,candidates:r,attempt:s.attempt+1,offset:position,launch:s.launch});
      K("Trying another stream…");
      return;
    }
    // No backup yet (or only a sound problem): slower providers may still answer for this
    // playback, and the first one to arrive takes over (see ue and retryPending).
    s.pendingRetry = automatic && (!i || n);
    if (n && i && automatic) { this.retryPending(); return; }
    o.hidden = !1, o.replaceChildren(a("h3", {}, e), a("p", {}, t), a("div", {
      class: "row-btns"
    }, i ? a("button", {
      class: "btn white small",
      onclick: () => {
        n && X.mark(s.stream.url), L.open({
          meta: s.meta,
          video: s.video,
          stream: i,
          candidates: r, offset:s.v.currentTime || s.lastPos || s.offset || 0
        });
      }
    }, "Try the next best stream") : null, a("button", {
      class: "btn small",
      onclick: () => {
        let {
          meta: l,
          video: d
        } = s;
        this.close({
          after: () => me(l, d)
        });
      }
    }, "Choose another stream"), wt(s.stream.url, s.meta.name), n ? a("button", {
      class: "btn small",
      onclick: () => {
        o.hidden = !0;
        s.pendingRetry = !1;
      }
    }, "Keep watching") : null));
  },
  async loadSubs(e) {
    let t = this.current;
    return !t || t.subsLoading ? t?.subsLoading : (t.subsLoading = (async () => {
      let n = await U.subtitles(c.addons, t.meta.type, t.videoId, t.stream.filename, t.stream.videoSize),
        s = {};
      if (this.current !== t || t.closing) return;
      if (t.subs = n.filter(r => (s[r.lang] = (s[r.lang] || 0) + 1, s[r.lang] <= 3)), e && T.subLang) {
        let r = t.subs.find(i => i.lang === T.subLang);
        r && this.useSub(r, !1);
      }
    })(), t.subsLoading);
  },
  async useSub(e, t = !0) {
    let n = this.current;
    if (n) {
      for (let s of n.v.textTracks) s.mode = "disabled";
      if (n.v.querySelectorAll("track").forEach(s => s.remove()), n.activeSub = e?.id || null, t && (T.subLang = e ? e.lang : ""), !!e) try {
        let s = await ut(e.url);
        if (this.current !== n || n.activeSub !== e.id || n.closing) { URL.revokeObjectURL(s); return; }
        n.tracks.push(s);
        let r = a("track", {
          kind: "subtitles",
          src: s,
          srclang: e.lang.slice(0, 2),
          label: de(e.lang),
          default: !0
        });
        n.v.append(r), r.track.mode = "showing";
      } catch {
        K("Couldn't load those subtitles. Try another.");
      }
    }
  },
  async toggleSubs() {
    let e = this.current;
    if (!e) return;
    if (!e.panel.hidden && e.panel.dataset.kind === "subs") {
      e.panel.hidden = !0;
      return;
    }
    if (e.panel.dataset.kind = "subs", e.panel.hidden = !1, e.panel.replaceChildren(a("h3", {}, "Subtitles"), D()), await this.loadSubs(!1), this.current !== e) return;
    let t = {};
    e.subs.forEach(r => (t[r.lang] ||= []).push(r));
    let n = T.subLang,
      s = Object.keys(t).sort((r, i) => r === n ? -1 : i === n ? 1 : de(r).localeCompare(de(i)));
    pt(e.panel, a("h3", {}, "Subtitles"), a("button", {
      class: e.activeSub ? "" : "on",
      onclick: () => {
        this.useSub(null), e.panel.hidden = !0;
      }
    }, "Off"), s.length ? s.flatMap(r => t[r].map((i, o) => a("button", {
      class: e.activeSub === i.id ? "on" : "",
      onclick: () => {
        this.useSub(i), e.panel.hidden = !0;
      }
    }, `${de(r)}${t[r].length > 1 ? " " + (o + 1) : ""}`))) : a("p", {
      style: {
        padding: "4px 10px",
        color: "var(--muted)",
        fontSize: "14px"
      }
    }, "Your addons didn't find subtitles. Add OpenSubtitles in Profile to get them."));
  },
  toggleMore() {
    let e = this.current;
    if (!e) return;
    if (!e.panel.hidden && e.panel.dataset.kind === "more") {
      e.panel.hidden = !0;
      return;
    }
    e.panel.dataset.kind = "more", e.panel.hidden = !1;
    let t = [.5,.75,1,1.25,1.5,2];
    pt(e.panel, a("h3", {}, "Speed"), t.map(n => a("button", {
      class: e.v.playbackRate === n ? "on" : "",
      onclick: () => {
        e.v.playbackRate = n, e.panel.hidden = !0;
      }
    }, n === 1 ? "Normal" : n + "\xD7")), a("h3", {}, "Player"),a("button",{onclick:()=>lockPlayer(e)},"Lock controls"),
    document.pictureInPictureEnabled && e.v.requestPictureInPicture ? a("button",{onclick:()=>e.v.requestPictureInPicture().catch(()=>K("Picture in Picture unavailable."))},"Picture in Picture"):null,
    a("button", {
      onclick: () => {
        let {
          meta: n,
          video: s
        } = e;
        this.close({
          after: () => me(n, s)
        });
      }
    }, "Choose another stream"), wt(e.stream.url, e.meta.name, !0));
  },
  key(e) {
    let t = this.current;
    if(t?.locked && e.key!=="Escape")return;
    if (!t || e.target.matches("input, select, textarea")) return;
    let n = t.v,
      s = T.skip,
      r = e.key;
    if (r === " " || r === "k") e.preventDefault(), n.paused ? n.play() : n.pause();else if (r === "ArrowRight" || r === "l") e.preventDefault(), n.currentTime = Math.min(n.duration || 1 / 0, n.currentTime + s);else if (r === "ArrowLeft" || r === "j") e.preventDefault(), n.currentTime = Math.max(0, n.currentTime - s);else if (r === "ArrowUp") e.preventDefault(), n.volume = Math.min(1, n.volume + .1);else if (r === "ArrowDown") e.preventDefault(), n.volume = Math.max(0, n.volume - .1);else if (r === "m") n.muted = !n.muted;else if (r === "f") document.fullscreenElement ? document.exitFullscreen() : t.root.requestFullscreen?.();else if (r === "c") this.toggleSubs();else if (r === "Escape" && !document.fullscreenElement) this.close();else return;
    this.idle();
  },
  mediaSession() {
    if (!("mediaSession" in navigator)) return;
    let e = this.current,
      t = navigator.mediaSession;
    try {
      t.metadata = new MediaMetadata({
        title: e.video ? `${H(e.video)} \xB7 ${e.video.title || e.meta.name}` : e.meta.name,
        artist: e.video ? e.meta.name : "Watcher",
        artwork: e.meta.poster ? [{
          src: e.meta.poster,
          sizes: "342x513"
        }] : []
      });
      let n = e.v,
        s = T.skip;
      t.setActionHandler("play", () => n.play()), t.setActionHandler("pause", () => n.pause()), t.setActionHandler("seekbackward", () => {
        n.currentTime = Math.max(0, n.currentTime - s);
      }), t.setActionHandler("seekforward", () => {
        n.currentTime += s;
      }), t.setActionHandler("seekto", r => {
        r.seekTime != null && (n.currentTime = r.seekTime);
      }), t.setActionHandler("nexttrack", e.next ? () => this.playNext() : null);
    } catch {}
  }
};
window.addEventListener("popstate", () => {
  if (L.current) return L.close({
    keepHistory: !0
  });
  if (L.pendingRender || L.afterClose) {
    let e = L.afterClose;
    L.pendingRender && M(), L.pendingRender = !1, L.afterClose = null, e?.();
  }
});
window.addEventListener("beforeunload", () => {
  L.current && L.sync(!0);
});
function vt(e, t) {
  return !(t > 300) || !Number.isFinite(e) ? !1 : t - e <= Math.max(90, Math.min(360, t * .05));
}
function nn(e, t) {
  $e();
  let n = a("div", {}, D()),
    s = ie(e),
    r = () => $e(),
    i = a("div", {
      class: "postplay",
      role: "dialog",
      "aria-label": "More Like This"
    }, s ? a("div", {
      class: "postplay-art"
    }, a("img", {
      src: s,
      alt: ""
    })) : null, a("div", {
      class: "postplay-head"
    }, a("div", {}, a("h1", {}, "More Like This"), a("p", {}, `Because you watched ${e.name}`)), a("button", {
      class: "icon-btn",
      "aria-label": "Close",
      html: B.close,
      onclick: r
    })), n, a("div", {
      class: "postplay-foot"
    }, a("button", {
      class: "btn",
      onclick: r
    }, "Back to Browse")));
  document.body.append(i), document.body.style.overflow = "hidden", Promise.resolve(t).then(o => {
    if (!i.isConnected) return;
    let l = (o || []).filter(d => !c.byId.get(d.id)?.isWatched);
    n.replaceChildren(l.length ? a("div", {
      class: "strip"
    }, l.map(d => E(d, {
      caption: d.releaseInfo || null
    }))) : a("p", {
      class: "empty",
      style: {
        padding: "20px var(--gutter)"
      }
    }, "Nothing similar found right now."));
  });
}
function $e() {
  let e = document.querySelector(".postplay");
  e && (e.remove(), document.body.style.overflow = "");
}
function wt(e, t, n = !1) {
  let s = n ? "" : "btn small",
    r = [],
    lk = (h, x) => a("a", {
      class: s,
      href: h,
      style: n ? {
        display: "flex",
        padding: "9px 10px",
        textDecoration: "none",
        fontSize: "14px",
        borderRadius: "8px"
      } : null
    }, x);
  if (J.ios) return r.push(lk("vlc-x-callback://x-callback-url/stream?url=" + encodeURIComponent(e), "Open in VLC"), lk("infuse://x-callback-url/play?url=" + encodeURIComponent(e), "Open in Infuse"), a("button", {
    class: s,
    onclick: () => navigator.clipboard.writeText(e).then(() => K("Link copied"))
  }, "Copy link")), r;
  if (J.android) return r.push(lk("intent:" + e + "#Intent;package=org.videolan.vlc;type=video/*;S.title=" + encodeURIComponent(t) + ";end", "Open in VLC"), lk("intent:" + e + "#Intent;action=android.intent.action.VIEW;type=video/*;end", "Open in another app"), a("button", {
    class: s,
    onclick: () => navigator.clipboard.writeText(e).then(() => K("Link copied"))
  }, "Copy link")), r;
  return J.mac && r.push(a("a", {
    class: s,
    href: "iina://weblink?url=" + encodeURIComponent(e),
    style: n ? {
      display: "flex",
      padding: "9px 10px",
      textDecoration: "none",
      fontSize: "14px",
      borderRadius: "8px"
    } : null
  }, "Open in IINA")), r.push(a("button", {
    class: s,
    onclick: () => {
      let i = new Blob([`#EXTM3U
#EXTINF:-1,${t}
${e}
`], {
          type: "audio/x-mpegurl"
        }),
        o = a("a", {
          href: URL.createObjectURL(i),
          download: `${t.replace(/[^\w\- ]+/g, "").trim() || "stream"}.m3u`
        });
      document.body.append(o), o.click(), o.remove(), K("Saved a playlist file. Open it with VLC.");
    }
  }, "Open in VLC (.m3u)")), r.push(a("button", {
    class: s,
    onclick: () => navigator.clipboard.writeText(e).then(() => K("Link copied"))
  }, "Copy link")), r;
}
// Profile: who's watching, a few playback choices, addons, and everything else under Advanced.
function sn(e) {
  let t = N(),
    n = a("div", {
      class: "page"
    }, a("h1", {}, "Profile"));
  e.append(n);
  let i = (o, l, d, u) => {
      let p = a("input", {
        type: "checkbox",
        class: "switch",
        checked: d() ? !0 : null,
        onchange: g => u(g.target.checked)
      });
      return a("label", {
        class: "toggle"
      }, a("span", {}, o, l ? a("small", {}, l) : null), p);
    };
  const row = {style: {display: "flex", gap: "10px", flexWrap: "wrap"}};
  n.append(a("div", {
    class: "settings"
  }, a("section", {class: "profile-card"}, ge(t.avatar, 64), a("div", {},
      a("h2", {}, t.name),
      a("p", {}, (t.service === "watcher" ? "Watcher account" : "Stremio account") + (t.email ? ` \u00b7 ${t.email}` : "")),
      a("div", row, a("button", {
        class: "btn small",
        onclick: () => { c.choosing = !0, c.managing = !1, M(); }
      }, "Switch profile"), a("button", {
        class: "btn small",
        onclick: () => {
          confirm(`Sign ${t.name} out and remove the profile from this browser?`) && (Ge(t.id), location.hash = "#/", M());
        }
      }, "Sign out")))),
  a("section", {}, a("h2", {}, "Playback"),
    choice("Video quality","quality",[["auto","Auto"],["2160","4K"],["1080","1080p"],["720","720p"]]),
    i("Autoplay next episode","",()=>pref("next",true),v=>setPref("next",v))),
  addonSection(t),
  a("details", {class: "advanced"}, a("summary", {}, "Advanced"), a("section", {},
    choice("Opening a movie","mode",[["instant","Instant Play"],["details","Show Details First"],["manual","Choose Stream Manually"]]),
    i("Resume where I left off","",()=>pref("resume",true),v=>setPref("resume",v)),
    i("Try another stream on failure","Up to two alternatives on Instant Play.",()=>pref("recover",true),v=>setPref("recover",v)),
    i("Remember last profile","On this browser",()=>w.get("rememberProfile",false),v=>w.set("rememberProfile",v)),
    i("Sync progress", "Continue Watching and watched marks update on all your devices.", () => T.syncProgress, o => { T.syncProgress = o; }),
    i("Only show streams that play now", "Hides debrid results that still need downloading and links that failed in the last week.", () => T.onlyWorking, o => { T.onlyWorking = o; }),
    a("p", {}, a("a", {href: "#/discover"}, "Browse all catalogs"), " \u00b7 ", a("a", {href: "#/shelf/history"}, "Watch history")),
    a("p", {style: {margin: "14px 0 0"}}, "Keyboard: Space to pause, \u2190 \u2192 to skip 10 seconds, F for full screen, C for subtitles, Esc to leave."),
    t.service === "watcher" ? a("button", {
      class: "btn small",
      onclick: async ev => {
        if (!confirm("Permanently delete this Watcher account? Its My List, Continue Watching, progress and addons are removed on every device. This can't be undone.")) return;
        ev.target.disabled = !0;
        try { await $.deleteAccount(t.authKey); Ge(t.id); location.hash = "#/"; M(); }
        catch (err) { ev.target.disabled = !1; K("Couldn't delete the account: " + err.message); }
      }
    }, "Delete Watcher account") : null)),
  a("section", {class: "about"}, a("img", {src: "tmdb-logo.svg", alt: "TMDB", style: {height: "14px", margin: "0 0 8px"}}),
    a("p", {style: {margin: 0, fontSize: "13px"}}, "Recommendations use TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB. To stop seeing a recommended title, press the \u00d7 on its poster."))));
}
function an() {
  let e = a("div", {
      class: "gate"
    }),
    t = a("div", {
      class: "gate-inner"
    });
  e.append(t);
  let n = () => {
    t.replaceChildren(a("h1", {}, c.managing ? "Edit profiles" : "Who's watching?"), a("div", {
      class: "profiles"
    }, c.profiles.map(s => a("button", {
      class: "profile",
      onclick: () => c.managing ? t.replaceChildren(kt(s)) : It(s)
    }, ge(s.avatar, 120), s.name, c.managing ? a("span", {
      class: "edit-mark"
    }, "Edit") : null)), c.profiles.length < 8 ? a("button", {
      class: "profile",
      onclick: () => t.replaceChildren(kt(null))
    }, a("span", {
      class: "tile add",
      style: {
        "--size": "120px"
      }
    }, "+"), "Add profile") : null), a("button", {
      class: "btn",
      onclick: () => {
        c.managing = !c.managing, n();
      }
    }, c.managing ? "Done" : "Edit profiles"));
  };
  return n(), e;
}
function kt(e) {
  let t = e ? e.avatar : c.profiles.length + 1,
    n = a("input", {
      class: "input",
      value: e?.name || "",
      placeholder: "Name",
      maxlength: 20
    }),
    s = a("div", {
      class: "avatars"
    }),
    r = () => s.replaceChildren(...ee.map((o, l) => a("button", {
      type: "button",
      class: l === t % ee.length ? "on" : "",
      "aria-label": "Avatar " + (l + 1),
      onclick: () => {
        t = l, r();
      }
    }, ge(l, 52))));
  r();
  let i = a("form", {
    class: "form",
    onsubmit: o => {
      o.preventDefault();
      let l = n.value.trim();
      if (e) {
        l && (e.name = l), e.avatar = t, ne(), c.managing = !0, M();
        return;
      }
      let d = {
        id: St(),
        name: l || `Profile ${c.profiles.length + 1}`,
        avatar: t
      };
      c.profiles.push(d), c.activeId = d.id, ne(), ye(), c.choosing = !1, M();
    }
  }, a("label", {}, "Name", n), a("label", {}, "Avatar", s), a("p", {
    class: "hint"
  }, e ? "" : "Each profile signs in to its own Stremio account, so libraries and Continue Watching stay separate."), a("div", {
    style: {
      display: "flex",
      gap: "10px",
      flexWrap: "wrap"
    }
  }, a("button", {
    class: "btn primary",
    type: "submit"
  }, e ? "Save" : "Next: sign in"), a("button", {
    class: "btn",
    type: "button",
    onclick: () => M()
  }, "Cancel"), e ? a("button", {
    class: "btn",
    type: "button",
    style: {
      marginLeft: "auto",
      color: "var(--danger)"
    },
    onclick: () => {
      confirm(`Remove ${e.name} from this browser? Their Stremio account isn't affected.`) && (Ge(e.id), c.choosing = c.profiles.length > 0, c.managing = c.profiles.length > 0, M());
    }
  }, "Remove") : null));
  return a("div", {}, a("h1", {}, e ? "Edit profile" : "Add profile"), i);
}
function xt() {
  let e = N(),
    tk = {
      p: e?.id ?? null,
      n: (c.se ||= {})[e?.id ?? ""] || 0
    },
    t = a("div", {
      class: "gate"
    }),
    n = a("div", {
      class: "gate-inner"
    });
  t.append(n);
  // A Watcher account is all anyone needs; Stremio sign-in stays for people who have one.
  let mode = e?.service === "watcher" || !e?.email ? (e?.email ? "signin" : "create") : "stremio";
  let s = null,
    r = () => {
      clearInterval(s), s = null;
    },
    i = () => {
      r();
      const go = next => { mode = next; i(); };
      let l = a("input", {
          class: "input",
          type: "email",
          autocomplete: "username",
          required: !0,
          value: e?.email || ""
        }),
        d = a("input", {
          class: "input",
          type: "password",
          autocomplete: mode === "create" ? "new-password" : "current-password",
          minlength: mode === "create" ? 8 : null,
          placeholder: mode === "create" ? "At least 8 characters" : "",
          required: !0
        }),
        u = a("p", {
          class: "error",
          hidden: !0
        }),
        label = mode === "create" ? "Create account" : "Sign in",
        p = a("button", {
          class: "btn primary",
          type: "submit"
        }, label);
      n.replaceChildren(e ? ge(e.avatar, 84) : a("img", {
        src: "icon.svg",
        alt: "",
        style: {
          width: "64px",
          margin: "0 auto 18px"
        }
      }), a("h1", {
        style: {
          marginTop: "18px"
        }
      }, mode === "create" ? (e ? `Create a Watcher account for ${e.name}` : "Create your Watcher account")
         : mode === "signin" ? (e ? `Sign in to Watcher for ${e.name}` : "Sign in to Watcher")
         : e ? `Sign in to Stremio for ${e.name}` : "Sign in with Stremio"), a("form", {
        class: "form",
        onsubmit: async g => {
          g.preventDefault(), u.hidden = !0, p.disabled = !0, p.textContent = mode === "create" ? "Creating account\u2026" : "Signing in\u2026";
          try {
            const account = mode === "stremio" ? await $.login(l.value.trim(), d.value)
              : await $.watcherAccount(l.value.trim(), d.value, mode === "create");
            await ft(account, tk);
          } catch (b) {
            u.textContent = b.message === "Wrong passphrase" ? "That password isn't right." : b.message, u.hidden = !1, p.disabled = !1, p.textContent = label;
          }
        }
      }, c.error ? a("p", {
        class: "error"
      }, c.error) : null, a("label", {}, "Email", l), a("label", {}, "Password", d), u, a("div", {
        style: {
          display: "flex",
          gap: "10px",
          alignItems: "center",
          flexWrap: "wrap"
        }
      }, p, mode === "stremio" ? a("button", {
        class: "link-btn",
        type: "button",
        onclick: o
      }, "Sign in with a code instead") : null), a("p", {
        class: "hint"
      }, mode === "create" ? "Just an email and a password \u2014 no Stremio account needed. My List, Continue Watching and your progress follow you to every device."
        : mode === "signin" ? "Use the same Watcher account as on your iPhone, iPad or Apple TV."
        : "Use the same account as Stremio and Watcher on your iPhone. Your library, addons and progress come with it."),
      a("p", {class: "hint"},
        mode === "create" ? a("button", {class: "link-btn", type: "button", onclick: () => go("signin")}, "Already have a Watcher account? Sign in")
          : a("button", {class: "link-btn", type: "button", onclick: () => go("create")}, mode === "signin" ? "New to Watcher? Create an account" : "Use a Watcher account instead"),
        mode !== "stremio" ? a("button", {class: "link-btn", type: "button", onclick: () => go("stremio")}, "Have a Stremio account? Sign in with Stremio") : null), c.profiles.some(g => g.authKey && g.id !== e?.id) ? a("button", {
        class: "link-btn",
        type: "button",
        onclick: () => {
          r(), e && !e.authKey && !e.email && Ge(e.id), c.choosing = !0, c.managing = !1, M();
        }
      }, "Back to profiles") : null)), setTimeout(() => (l.value ? d : l).focus());
    },
    o = async () => {
      n.replaceChildren(a("h1", {}, "Sign in with a code"), D());
      try {
        let {
            code: l,
            link: d
          } = await $.createLinkCode(),
          u = d || `https://www.stremio.com/link?code=${l}`;
        n.replaceChildren(a("h1", {}, "Sign in with a code"), a("div", {
          class: "form"
        }, a("div", {
          class: "code-box"
        }, l), a("p", {
          class: "hint"
        }, "Open the link below, sign in to Stremio there if asked, and approve this code. This page continues on its own."), a("a", {
          class: "btn primary",
          href: u,
          target: "_blank",
          rel: "noopener"
        }, "Open stremio.com/link"), a("button", {
          class: "link-btn",
          type: "button",
          onclick: i
        }, "Use email and password instead"))), s = setInterval(async () => {
          if (!t.isConnected) return r();
          let p = await $.readLinkCode(l);
          !p || !s || (r(), await ft({
            authKey: p,
            email: await $.userEmail(p)
          }, tk));
        }, 3e3);
      } catch (l) {
        n.replaceChildren(a("h1", {}, "Couldn't get a code"), a("p", {
          class: "hint"
        }, l.message), a("button", {
          class: "btn",
          onclick: i
        }, "Use email and password"));
      }
    };
  return i(), t;
}
// Whether the browser is decoding sound: true, false, or null when it can't tell. Detection
// and recovery read the same signal (Safari/Chrome byte count, Firefox mozHasAudio).
function soundState(v) {
  if (v && "webkitAudioDecodedByteCount" in v && typeof v.webkitAudioDecodedByteCount === "number") return v.webkitAudioDecodedByteCount > 0;
  if (v && typeof v.mozHasAudio === "boolean") return v.mozHasAudio;
  return null;
}
// Addons. Watcher accounts keep theirs on Watcher's server and manage them here;
// Stremio accounts manage theirs in Stremio.
function addonSection(profile) {
  const watcher = profile?.service === "watcher";
  const box = a("section", {}, a("h2", {}, "Addons"));
  const list = a("div", {class: "addon-list"});
  const render = () => list.replaceChildren(...(c.addons.length ? c.addons.map(d => a("div", {class: "addon-row"},
    a("span", {}, a("strong", {}, d.manifest.name), d.manifest.version ? a("small", {}, " v" + d.manifest.version) : null),
    watcher && d.manifest.id !== "com.linvo.cinemeta" ? a("button", {class: "btn small", onclick: ev => {
      ev.target.disabled = !0;
      changeAddons({profile: c.activeId, key: te()}, list => list.filter(x => x.transportUrl !== d.transportUrl || x.flags?.protected), render);
    }}, "Remove") : null)) : [a("p", {class: "hint"}, "No addons yet.")]));
  render();
  box.append(list);
  if (!watcher) {
    box.append(a("p", {class: "hint"}, "Install or remove addons in any Stremio app or at web.stremio.com."));
    return box;
  }
  const input = a("input", {class: "input", type: "url", placeholder: "https://\u2026/manifest.json", autocomplete: "off"});
  const add = a("button", {class: "btn small", type: "submit"}, "Add addon");
  box.append(a("form", {class: "addon-add", onsubmit: async ev => {
    ev.preventDefault();
    // The account this was asked for, fixed before anything is awaited.
    const owner = {profile: c.activeId, key: te()};
    let link = input.value.trim();
    if (!link) return;
    if (/^stremio:\/\//i.test(link)) link = "https://" + link.slice(10);
    if (!/^https?:\/\//i.test(link)) link = "https://" + link;
    if (!/manifest\.json$/.test(link)) link = link.replace(/\/?$/, "/manifest.json");
    add.disabled = !0;
    try {
      if (!/^https:\/\//i.test(link)) throw new Error("Addon links must start with https://");
      const manifest = await P(link);
      if (!manifest || typeof manifest.id !== "string" || typeof manifest.name !== "string" || !Array.isArray(manifest.resources))
        throw new Error("That link isn't a Stremio-style addon (no valid manifest.json).");
      if (!sameAccount(owner)) throw new Error("You switched profiles, so the addon wasn't added. Try again.");
      await changeAddons(owner, list => [...list.filter(x => x.transportUrl !== link),
        {transportUrl: link, transportName: "", manifest, flags: {official: !1, protected: !1}}], render);
      input.value = "";
    } catch (err) {
      K(err.message || "Couldn't add that addon.");
    }
    add.disabled = !1;
  }}, input, add), a("p", {class: "hint"}, "Paste an addon's install link (it ends in manifest.json) to add movies, shows or streams. Addons follow your Watcher account to every device."));
  return box;
}
const sameAccount = owner => owner.profile === c.activeId && owner.key === te();
// Changes the addons of the account that asked (owner = {profile, key}, captured before any
// await). Stops if another profile or account became active before the write.
async function changeAddons(owner, edit, done) {
  const {key, profile} = owner;
  if (!isWatcherKey(key) || !sameAccount(owner)) return;
  try {
    const current = await $.addons(key);
    if (!sameAccount(owner)) return;
    const next = edit(current);
    await $.setAddons(key, next);
    // The profile may have signed in to another account meanwhile: its cache belongs to that one now.
    if (ownsSession(profile, key)) w.set(`cache.${profile}.addons`, next);
    if (!sameAccount(owner)) return;
    c.addons = De(next);
    done?.();
  } catch (err) {
    if (sameAccount(owner)) { K("Couldn't update addons: " + err.message); done?.(); }
  }
}
// Presentation and playback choices stay with the selected profile on this browser.
let lookupId=0, lookupCancel=null, spotlightTimer=null, chartCache=null;
function cancelLookup(){
  lookupId++;
  lookupCancel?.();
  lookupCancel=null;
}
function pref(key, fallback){return w.get("cinema."+c.activeId,{})[key]??fallback}
function setPref(key,value){
  const name="cinema."+c.activeId;
  w.set(name,{...w.get(name,{}),[key]:value});
}
function qualityOrder(){
  const target=pref("quality","auto");
  if(target==="720")return [720,480,1080,1440,2160];
  if(target==="1080"||target==="auto"&&(navigator.connection?.saveData||navigator.connection?.type==="cellular"))
    return [1080,720,1440,480,2160];
  return [2160,1440,1080,720,480];
}
function allowNext(){return pref("next",true)&&pref("mode","instant")!=="manual"}
function choice(label,key,options){
  const selected=pref(key,options[0][0]);
  return a("label",{class:"choice"},label,a("select",{onchange:event=>setPref(key,event.target.value)},
    options.map(([value,name])=>a("option",{value,selected:value===selected},name))));
}
function lockPlayer(state){
  state.panel.hidden=true;
  state.locked=true;
  state.v.controls=false;
  const lock=a("div",{class:"lock-player"},a("button",{class:"btn small",onclick:()=>{
    state.locked=false; state.v.controls=true; lock.remove(); L.idle()
  }},"Unlock controls"));
  state.root.append(lock);
}
function listButton(item, round){
  const button=a("button",{class:"btn"+(round?" round":""),onclick:()=>label(Nt(item))});
  function label(saved){
    button.replaceChildren(F(saved?"check":"plus"),a("span",{class:"label"},saved?"In My List":"My List"));
    button.setAttribute("aria-label",saved?"Remove from My List":"Add to My List");
  }
  label(c.byId.get(item.id)?.isInLibrary);
  return button;
}
function spotlight(host,items,active){
  clearInterval(spotlightTimer);
  let current=0, paused=false;
  const box=a("div",{class:"spotlight"});
  function render(){
    const hero=Kt(items[current]);
    if(items.length>1){
      hero.querySelector(".hero-copy").append(a("div",{class:"dots",role:"tablist","aria-label":"Featured titles"},
        items.map((item,index)=>a("button",{class:"dot"+(index===current?" on":""),role:"tab","aria-selected":index===current?"true":"false",
          "aria-label":"Feature "+(index+1)+" of "+items.length+", "+item.name,onclick:()=>{current=index;render()}}))));
    }
    box.replaceChildren(hero);
  }
  // Swipe sideways on a phone to move between featured titles.
  let swipeFrom=null;
  box.addEventListener("pointerdown",event=>{if(event.pointerType==="touch")swipeFrom=[event.clientX,event.clientY]});
  box.addEventListener("pointerup",event=>{
    if(!swipeFrom||items.length<2)return;
    const dx=event.clientX-swipeFrom[0], dy=event.clientY-swipeFrom[1]; swipeFrom=null;
    if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.5){current=(current+(dx<0?1:-1)+items.length)%items.length;render()}
  });
  box.addEventListener("pointercancel",()=>{swipeFrom=null});
  host.replaceChildren(box);render();
  if(items.length>1 && window.matchMedia && !window.matchMedia("(prefers-reduced-motion: reduce)").matches){
    spotlightTimer=setInterval(()=>{
      if(!active() || !box.isConnected){clearInterval(spotlightTimer);return}
      if(paused || L.current || lookupCancel || document.hidden || box.matches(":hover,:focus-within"))return;
      current=(current+1)%items.length;render();
    },12000);
  }
}
/** Explore: Movies, TV Shows and Sports, each over artwork from your own catalogs once they load. */
function exploreTiles(){
  const tile=(kind,label,href)=>a("a",{class:"explore-tile",href,"data-kind":kind},a("span",{},label));
  const tiles=[tile("movie","Movies","#/discover?type=movie"),tile("series","TV Shows","#/discover?type=series"),
    ...(sportsCatalogs().length?[tile("sports","Sports","#/shelf/sports")]:[])];
  const el=a("section",{class:"row explore"},a("div",{class:"row-head"},a("h2",{},"Explore")),a("div",{class:"explore-tiles"},tiles));
  return {el,art(kind,url){
    const t=tiles.find(x=>x.dataset.kind===kind);
    if(t&&url&&!t.dataset.art){t.dataset.art="1";t.style.backgroundImage=`url("${String(url).replace(/"/g,"%22")}")`}
  }};
}
/** "Live now", a stopped game's status, or its start time ("4:30 PM" today). */
// Same rules as the apps: an explicit stop status wins, a future start is never "live",
// and a game whose start passed without a live flag shows nothing rather than a guess.
const offStatuses=["postponed","canceled","cancelled","suspended","abandoned","delayed","final","finished","ended","completed","ft","full time","full-time","aet"];
function eventStatus(item){
  const raw=String(item.status||"").trim(), status=raw.toLowerCase();
  const stamp=item.startTime;
  let when=stamp?new Date(/^\d{10}$|^\d{13}$/.test(String(stamp))?Number(String(stamp).length===10?stamp*1000:stamp):stamp):null;
  if(when&&isNaN(when))when=null;
  const playing=["live","in progress","in_progress","inprogress"].includes(status);
  if(offStatuses.includes(status))return raw.replace(/\b\w/g,ch=>ch.toUpperCase());
  const upcoming=!!when&&when>new Date();
  if(!upcoming&&(item.liveFlag??playing)&&(!status||playing))return "Live now";
  if(!when)return null;
  const today=when.toDateString()===new Date().toDateString();
  return when.toLocaleString([],today?{hour:"numeric",minute:"2-digit"}:{weekday:"short",hour:"numeric",minute:"2-digit"});
}
function quickLinks(){
  return a("nav",{class:"shortcuts","aria-label":"Browse collections"},
    [...(sportsCatalogs().length ? [["Live Sports","shelf/sports"]] : []),["Movies","discover?type=movie"],["TV Shows","discover?type=series"],
     ["New Releases","shelf/new"],["Top 10","shelf/top"],["Family","shelf/family"],["Anime","shelf/anime"]]
     .map(([title,path])=>a("a",{href:"#/"+path},title)));
}
async function loadCharts(){
  const day=new Date().toISOString().slice(0,10);
  if(!chartCache||chartCache.day!==day){
    const rows=Promise.all(["movie","tv"].map(async kind=>{
      const data=await W.get("/trending/"+kind+"/day",{language:"en-US"});
      const items=await Promise.all(Ls(data?.results).slice(0,10).map(async (raw,index)=>{
        if(!raw?.id || raw.adult)return null;
        const id=await W.imdbId(kind,raw.id);
        return id?{...W.toMeta({...raw,media_type:kind},id),rank:index+1}:null;
      }));
      return {title:"Top 10 "+(kind==="movie"?"Movies":"Shows")+" · TMDB Today",items:items.filter(Boolean)};
    })).catch(()=>{chartCache=null;return []});
    chartCache={day,rows};
  }
  const rows=await chartCache.rows;
  const dismissed=new Set(Nl().map(x=>x.split("|")[0]));
  return rows.map(r=>({...r,items:r.items.filter(v=>!dismissed.has(v.id))})).filter(r=>r.items.length);
}
// Favorites were folded into My List. likes() still reads what an older version saved on this
// browser so mergeLikes() can move it; likeButton stays only for older test hooks.
function likes(){const v=w.get("liked."+c.activeId,[]);return Array.isArray(v)?v:[]}
// The saved list doubles as the "still to add" list: a title leaves it only once the server has it
// in My List (or the viewer removed it from My List on purpose), so a failed save retries next refresh.
function dropLike(profile,id){
  const v=w.get("liked."+profile,null);
  if(!Array.isArray(v))return;
  const rest=v.filter(x=>x?.id!==id);
  w.set("liked."+profile,rest.length?rest:null);
}
const importingLikes=new Set();
function mergeLikes(){
  const profile=c.activeId,saved=w.get("liked."+profile,null);
  if(!te()||!Array.isArray(saved)||!saved.length)return;
  for(const item of [...saved].reverse()){
    if(!item||typeof item.id!=="string"||!item.id)continue;
    const tag=profile+"|"+item.id;
    if(importingLikes.has(tag))continue;
    importingLikes.add(tag);
    const t=Ze(item),before=c.byId.get(t.id)?.raw;
    if(!c.byId.get(t.id)?.isInLibrary)pe(A.setInLibrary(before||_e(t),!0));
    Ye(async(key,prof)=>{
      try{
        // Only the server's own copy counts as confirmation (the screen may show an unsaved add).
        const server=(await $.library(key,[t.id]))[0];
        if(!ownsSession(prof,key))return;
        if(server&&Ne(server)?.isInLibrary){pe(server,prof);dropLike(prof,t.id);return}
        const row=A.setInLibrary(server||_e(t),!0);
        await $.putLibrary(key,[row]);
        if(!ownsSession(prof,key))return;
        Cf.add(row._id+"|"+row._mtime);pe(row,prof);dropLike(prof,t.id);
      }finally{importingLikes.delete(tag)}
    },null,()=>{if(c.activeId===profile)pe(before||_e(t),profile)},t.id);
  }
}
function likeButton(item){
  const btn=a("button",{class:"btn small",onclick:()=>{
    const all=likes(),remaining=all.filter(x=>x.id!==item.id);
    if(all.length===remaining.length){
      remaining.unshift(Ze(item));
      w.set(Nk(),Nl().filter(x=>!x.startsWith(item.id+"|")));
    }
    w.set("liked."+c.activeId,remaining.slice(0,300));render();
  }});
  function render(){btn.textContent=likes().some(x=>x.id===item.id)?"♥ Favorited":"♡ Favorite"}
  render();return btn;
}
// Live Sports: every sports list from your addons, refreshed every minute while the page is open.
async function sportsPage(host,active){
  // Rows bring their own side padding, so they sit flush with the page edges like on Home.
  const content=a("div",{style:{margin:"0 calc(-1 * var(--gutter))"}},D());
  host.append(a("div",{class:"page"},a("h1",{},"Live Sports"),content));
  const catalogs=sportsCatalogs();
  async function load(){
    const rows=(await Promise.all(catalogs.map(async x=>({...x,items:await U.catalog(x.addon,x.catalog).catch(()=>[])})))).filter(x=>x.items.length);
    if(!active()||!content.isConnected)return false;
    content.replaceChildren(...(rows.length?rows.map(x=>O(x.catalog.name||x.addon.manifest.name,x.items.map(v=>E(v)),{
      seeAll:`#/catalog?addon=${encodeURIComponent(x.addon.transportUrl)}&type=${encodeURIComponent(x.catalog.type)}&id=${encodeURIComponent(x.catalog.id)}`})):
      [a("div",{class:"empty"},a("h2",{},"No live sports"),catalogs.length?"Nothing is listed right now. Check back closer to game time.":"None of your addons list sports. Add a sports addon in Profile.")]));
    return true;
  }
  if(!await load())return;
  const timer=setInterval(async()=>{if(!active()||!content.isConnected||!await load())clearInterval(timer)},60000);
}
async function collectionPage(host,key,active){
  if(key==="sports")return sportsPage(host,active);
  const title={likes:"Favorites",history:"Watch History",new:"New Releases",family:"Family",anime:"Anime",top:"Top 10"}[key]||"Explore";
  const content=a("div",{},D());
  host.append(a("div",{class:"page"},a("h1",{},title),quickLinks(),content));
  let items=[];
  if(key==="top"){
    const rows=await loadCharts();
    if(!active())return;
    if(rows.length){content.replaceChildren(...rows.map(r=>O(r.title,r.items.map(v=>a("div",{class:"ranked"},a("span",{class:"rank"},String(v.rank)),E(v))))));return}
  }else if(key==="likes"){location.hash="#/list";return}
  else if(key==="history")items=c.library.filter(x=>x.isWatched||x.timeOffset>1000).sort((x,y)=>y.sortDate-x.sortDate).map(Z);
  else items=(await Promise.all(["movie","series"].map(type=>Ae(type,key==="new"?"year":"top",key==="new"?undefined:title)))).flat();
  if(active())content.replaceChildren(items.length?a("div",{class:"grid"},items.map(v=>E(v))):a("p",{class:"empty"},key==="likes"?"Select the heart on a title to save it here.":"No titles available right now."));
}
function cardMenu(item,wrap,dismiss,label,continuing){
  if(document.querySelector(".title-menu"))return;
  const dialog=a("dialog",{class:"title-menu","aria-label":item.name});
  const entry=c.byId.get(item.id);
  const action=(name,run)=>a("button",{class:"btn",onclick:()=>{dialog.close();run()}},name);
  const route=param=>{location.hash=fe(item,param)};
  dialog.append(a("h2",{},item.name),action(continuing?"Resume":item.type==="series"?"View Episodes":"Play Now",
    ()=>item.type==="movie"?ue(item,null):route(continuing?"auto":null)),
    action("More Info",()=>route(null)),listButton(item));
  // Less common choices stay one tap away.
  const extra=[];
  if(continuing&&entry){
    extra.push(action("Start Over",()=>item.type==="movie"?ue(item,null,true,true):route("restart")),
      action("Mark as Watched",()=>markWatched(entry)));
  }
  extra.push(action("Choose Stream",()=>item.type==="movie"?me(item,null):route("streams")));
  if(dismiss)extra.push(action(label||"Remove from Continue Watching",()=>dismiss({target:wrap,preventDefault(){}})));
  dialog.append(a("details",{class:"more-options"},a("summary",{class:"btn"},"More options"),...extra));
  dialog.append(action("Close",()=>{}));
  dialog.addEventListener("close",()=>dialog.remove());
  document.body.append(dialog);dialog.showModal();
}
function markWatched(entry){
  Ye(async(key,profile)=>{
    const raw=await Je(key,Ze(Z(entry)),profile);
    if((raw.state?.video_id||entry.id)!==(entry.videoId||entry.id))throw Error("Episode changed");
    const item=A.dismiss(raw);
    Object.assign(item.state,{flaggedWatched:1,timesWatched:Math.max(1,Number(item.state.timesWatched)||0),lastWatched:item._mtime});
    await $.putLibrary(key,[item]);
    if(profile!==c.activeId||key!==te())return;
    Cf.add(item._id+"|"+item._mtime); pe(item,profile);
    ze.set(entry.videoId||entry.id,null,profile); refreshView(); K("Marked as watched");
  },null,()=>K("Couldn’t mark as watched. Refresh and try again."),entry.id);
}
function titleActions(item){
  return a("div",{class:"title-tools"},
    item.trailer?a("a",{class:"btn small",target:"_blank",rel:"noopener noreferrer",href:"https://www.youtube.com/watch?v="+item.trailer},"Watch Trailer"):null,
    item.cast?.length?a("p",{class:"cast-line"},"Cast · "+item.cast.slice(0,6).join(", ")):null);
}
document.addEventListener("keydown",event=>{if(event.key==="Escape" && lookupCancel)cancelLookup()});

ye();
M();
te() && !c.choosing && he().parts.length && se();
document.addEventListener("visibilitychange", () => {
  if(document.hidden)cancelLookup();
  document.visibilityState === "visible" && te() && Date.now() - c.lastRefresh > 12e4 && se();
});
