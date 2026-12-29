import { useState, useMemo, useRef, useEffect, useCallback, createContext, useContext } from "react";
import {
  Search, X, Youtube, Clock, Swords, Shield, Flame, Zap, Info,
  Star, Send, ChevronLeft, ChevronRight, Newspaper, Library,
  Bookmark, BookmarkCheck, Trophy, Sparkles, Bell, Rss, ArrowRight,
  TrendingUp, Calendar, Home, Grid3X3, CheckCircle2, Circle, Settings, Check,
  Lock, Award, ArrowLeft
} from "lucide-react";
import { GAMES, QUESTS, ACHIEVEMENTS, type Quest, type Achievement } from "../generated/data";
import { useUserState, achievementMet, canFinishGame, FINISH_MIN_SHARE, backupJson, mergeBackup, type UserState } from "./userState";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./components/ui/dialog";
import { Switch } from "./components/ui/switch";
import { isTabLive, IS_STAGING, LIVE_TABS } from "../config/promotion";
import { answerQuestion, type ChatContext } from "./chatEngine";
import { loadQuestDetails, useQuestDetails } from "./questDetails";
import { searchQuests } from "./search";

// ─── Data ─────────────────────────────────────────────────────────────────────
// GAMES / QUESTS come from the live quest dataset (see scripts/gen-data.mjs).

import { NEWS } from "../news";

type Tab = "home"|"browse"|"news"|"saved"|"progress"|"settings";
type DiffFilter = "All"|"Low"|"Medium"|"High";
type TypeFilter = "All"|"main"|"side"|"optional";
type LenFilter  = "All"|"short"|"medium"|"long";
// Walkthrough filter — mirrors the live site's All / Video / No video options.
type VideoFilter = "All"|"Video Only"|"No Video";
type SortOption = "default"|"difficulty"|"length"|"game"|"title"|"type"|"chapter";
// Filters a shortcut can pre-apply when jumping to the Library tab.
type QuestFilters = { game?:string; type?:TypeFilter; diff?:DiffFilter; len?:LenFilter; video?:VideoFilter; notStarted?:boolean; missable?:boolean; chapter?:string };

const DIFF_RANK: Record<Quest["difficulty"],number> = { Low:0, Medium:1, High:2 };
const LEN_RANK:  Record<Quest["length"],number>      = { short:0, medium:1, long:2 };
// F4 — Main → Side → Optional.
const TYPE_RANK: Record<Quest["type"],number>        = { main:0, side:1, optional:2 };
// Position of a quest's chapter within its game's chapter list (unknown last).
const chapterIndex = (q:Quest) => {
  const i = GAMES[q.game]?.chapters.findIndex(c=>c.id===q.chapterId) ?? -1;
  return i < 0 ? Number.MAX_SAFE_INTEGER : i;
};
// Tab / game page named in the URL, if valid (unknown values fall back).
// A link carrying Library filters but no tab (shared before Home went live, or
// built by hand) opens the Library rather than the default landing tab.
const LIBRARY_PARAMS = ["game","type","diff","len","video","notStarted","missable","cat","chapter","region","q"];
const tabFromUrl = ():Tab => {
  const sp = new URLSearchParams(window.location.search);
  const t = sp.get("tab") as Tab;
  if(LIVE_TABS.includes(t)) return t;
  if(isTabLive("browse") && LIBRARY_PARAMS.some(k=>sp.has(k))) return "browse";
  return LIVE_TABS[0] ?? "home";
};
const gamePageFromUrl = ():string|null => { const g = new URLSearchParams(window.location.search).get("page"); return g && GAMES[g] ? g : null; };
const questFromUrl = ():number|null => { const id = Number(new URLSearchParams(window.location.search).get("quest")); return QUESTS.some(q=>q.id===id) ? id : null; };
interface ChatMsg { role:"user"|"assistant"; content:string; quest?:Quest; }

// ─── Shared helpers ───────────────────────────────────────────────────────────

function Pill({ children, className="", style }: { children:React.ReactNode; className?:string; style?:React.CSSProperties }) {
  return <span style={style} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[10px] font-medium border ${className}`}>{children}</span>;
}
const DIFF_COLORS = {
  Low:    { bg:"#123a1e", text:"#5cd98a" },
  Medium: { bg:"#3a2a0d", text:"#e0a44a" },
  High:   { bg:"#3a1414", text:"#e77" },
};
function DifficultyChip({ level }: { level:"Low"|"Medium"|"High" }) {
  const ic = { Low:<Shield size={8}/>, Medium:<Flame size={8}/>, High:<Zap size={8}/> };
  const c = DIFF_COLORS[level];
  return <Pill className="border-transparent" style={{ backgroundColor:c.bg, color:c.text }}>{ic[level]} {level}</Pill>;
}
// Status line + border tint for a quest card/detail, keyed on completion / missable.
function questStatus(quest:Quest, completed:boolean){
  if(completed) return { label:"✓ COMPLETED", color:"#6bbf8a", border:"#24382c" };
  if(quest.missable) return { label:`⚠ MISSABLE${quest.missableWindow?` — ${quest.missableWindow.toUpperCase()}`:""}`, color:"#e0a94b", border:"#3a2a18" };
  return { label:"NOT STARTED", color:"#8b8998", border:"var(--border)" };
}
// Neutral metadata chip used on quest cards + detail badges.
function MetaChip({ children, color, bg }:{ children:React.ReactNode; color?:string; bg?:string }){
  return <span className="text-[11px] leading-none px-2 py-[3px] rounded-md font-medium whitespace-nowrap" style={{ background:bg??"#1a1a24", color:color??"#a7a5b6" }}>{children}</span>;
}
const CARD_DIFF = {
  High:   { bg:"#2a1615", color:"#e08774", icon:"🔥" },
  Medium: { bg:"#241f0e", color:"#e0bf6d", icon:"◆" },
  Low:    { bg:"#12251a", color:"#6bbf8a", icon:"◆" },
};
function DiffChip({ level }: { level:"Low"|"Medium"|"High" }) {
  const d = CARD_DIFF[level];
  return <MetaChip bg={d.bg} color={d.color}>{d.icon} {level}</MetaChip>;
}
// ── F1 · Quest-type badge (Main gold / Side teal / Optional slate outline) ────
const TYPE_BADGE = {
  main:     { bg:"#241c0d", fg:"#e6b45a", glyph:"◆", label:"Main",     outline:false },
  side:     { bg:"#0f2422", fg:"#6cc7c3", glyph:"❖", label:"Side",     outline:false },
  optional: { bg:"transparent", fg:"#b7b6bf", glyph:"○", label:"Optional", outline:true },
} as const;
function QuestTypeBadge({ type }: { type:Quest["type"] }) {
  const t = TYPE_BADGE[type];
  return (
    <span className="inline-flex items-center gap-1 text-[11px] leading-none px-2 py-[3px] rounded-md font-semibold whitespace-nowrap"
      style={{ background:t.bg, color:t.fg, border:t.outline?"1px solid #2a2b33":"none" }}>
      <span aria-hidden>{t.glyph}</span> {t.label}
    </span>
  );
}
// Resolve the chapter a quest belongs to (F3 model) for the F1 act/chapter tag.
function chapterOf(quest:Quest){ return quest.chapterId ? GAMES[quest.game]?.chapters.find(c=>c.id===quest.chapterId) : undefined; }
// Each game names its own divisions — Realms, Districts, Planets, Acts… Use the
// game's term wherever we label a chapter so it reads natively to its players.
const chapterTerm = (game:string, p=false) => (p ? GAMES[game]?.chapterTermPlural : GAMES[game]?.chapterTerm) ?? (p?"Chapters":"Chapter");
// Outline act/chapter tag, named with the game's own term: `⌖ Archstone: Latria`,
// `⌖ Realm: Vanaheim`. Numbered groups already carry the term ("Chapter 1"), so
// those render bare rather than "Chapter: Chapter 1".
function chapterLabel(quest:Quest){
  const ch = chapterOf(quest);
  if(!ch) return undefined;
  const term = chapterTerm(quest.game);
  return ch.name.toLowerCase().startsWith(term.toLowerCase()) ? ch.name : `${term}: ${ch.name}`;
}
function ActTag({ quest }: { quest:Quest }) {
  const label = chapterLabel(quest);
  if(!label) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] leading-none px-2 py-[3px] rounded-md whitespace-nowrap" style={{ border:"1px solid #262730", color:"#8a8a92" }}>
      <span aria-hidden>⌖</span> {label}
    </span>
  );
}
// F12 — human date for completion/activity timestamps.
function fmtDate(iso?:string){ return iso ? new Date(iso).toLocaleDateString(undefined,{ month:"short", day:"numeric", year:"numeric" }) : ""; }

// F7 — count-up animation for a changing number (the points total on gain).
function useCountUp(value:number, ms=650){
  const [display,setDisplay]=useState(value);
  const prev=useRef(value);
  useEffect(()=>{
    const from=prev.current, to=value; prev.current=value;
    if(from===to){ setDisplay(to); return; }
    let raf=0; const start=performance.now();
    const tick=(now:number)=>{ const t=Math.min(1,(now-start)/ms); setDisplay(Math.round(from+(to-from)*(1-Math.pow(1-t,3)))); if(t<1) raf=requestAnimationFrame(tick); };
    raf=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(raf);
  },[value,ms]);
  return display;
}

// F7 — gamification stats strip: points (count-up) / quests / streak / achievements.
function StatsStrip({ points, questsDone, streak, achievements }:{ points:number; questsDone:number; streak:number; achievements:string }){
  const pts = useCountUp(points);
  const tiles = [
    { label:"Points",       value:pts.toLocaleString(), color:"#e6b45a" },
    { label:"Quests done",  value:String(questsDone),   color:"#6bbf8a" },
    { label:"Day streak",   value:streak>0?`🔥 ${streak}`:"0", color:streak>0?"#e08774":"#5b5d68" },
    { label:"Achievements", value:achievements,          color:"#c5933a" },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      {tiles.map(t=>(
        <div key={t.label} className="rounded-xl border border-border bg-card px-4 py-3">
          <div className="text-2xl font-bold tabular-nums" style={{ fontFamily:"'Spectral',serif", color:t.color }}>{t.value}</div>
          <div className="text-[10px] font-bold uppercase tracking-normal sm:tracking-widest text-muted-foreground mt-0.5">{t.label}</div>
        </div>
      ))}
    </div>
  );
}

// The site has no server, so reports open a pre-filled issue on the project's
// public GitHub page.
function ReportLink({ quest, className="" }:{ quest?:Quest; className?:string }){
  const params = new URLSearchParams(quest
    ? { title:`Mistake in "${quest.title}" (${quest.game})`, body:`Quest: https://kbarbu12.github.io/newapp/?quest=${quest.id}\n\nWhat's wrong, and what should it say?\n\n` }
    : { title:"Feedback: ", body:"What went wrong, or what would you like to see?\n\n" });
  return (
    <a href={`https://github.com/kbarbu12/newapp/issues/new?${params}`} target="_blank" rel="noopener noreferrer" className={`text-xs hover:underline ${className}`}>
      {quest ? "Report a mistake in this quest" : "Send feedback"} <span aria-hidden>↗</span>
    </a>
  );
}

function SectionEyebrow({ children, icon }: { children:React.ReactNode; icon?:React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
      {icon}<span>{children}</span>
    </div>
  );
}
function ProgressRing({ pct, size=36 }: { pct:number; size?:number }) {
  const stroke = 3.5;
  const r = (size-stroke)/2;
  const c = 2*Math.PI*r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke}/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--primary)" strokeWidth={stroke}
        strokeDasharray={c} strokeDashoffset={c*(1-pct/100)} strokeLinecap="round"
        transform={`rotate(-90 ${size/2} ${size/2})`}/>
    </svg>
  );
}
function LenDots({ length }: { length:"short"|"medium"|"long" }) {
  const n = { short:1, medium:2, long:3 };
  return <span className="flex items-center gap-0.5">{[0,1,2].map(i=><span key={i} className={`w-1.5 h-1.5 rounded-full ${i<n[length]?"bg-primary":"bg-muted-foreground/25"}`}/>)}</span>;
}

const NEWS_TAG = { "new-quest":"New Quests", update:"Improved", "new-game":"New Game" };
const NEWS_STYLE = {
  "new-quest":"text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  update:     "text-amber-400  bg-amber-500/10  border-amber-500/20",
  "new-game": "text-sky-400    bg-sky-500/10    border-sky-500/20",
};
const NEWS_ICON = { "new-quest":<Rss size={11}/>, update:<Bell size={11}/>, "new-game":<Sparkles size={11}/> };

// ── Weekly picks for Home ─────────────────────────────────────────────────────
// Seven a week, each from a different game: the first is Quest of the Week, the
// rest are Featured Quests. Worked out from the date, so every visitor sees the
// same picks and they change each Monday. Only proper quests with a full
// walkthrough qualify, not collectibles, main story or endings (spoilers).
function weeklyPicks():Quest[] {
  const now = new Date();
  const days = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())/864e5;
  const week = Math.floor((days+3)/7); // day 0 (Jan 1, 1970) was a Thursday
  const pools = Object.keys(GAMES)
    .map(g=>QUESTS.filter(q=>q.game===g && q.type==="side" && q.length!=="short" && (q.steps??0)>=4 && !/ending/i.test(q.title)))
    .filter(p=>p.length>=10); // too few to rotate
  return Array.from({ length:Math.min(7,pools.length) },(_,i)=>{
    const n = week*7+i, pool = pools[n%pools.length];
    // Step through each game's pool by a prime so repeats are far apart.
    return pool[(Math.floor(n/pools.length)*31)%pool.length];
  });
}

// A cover image request that fails or is
// aborted during a cold first load leaves the <img> blank until a manual refresh.
// Retry a failed cover a few times (cache-busted) so it self-heals in place.
function retryCover(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  const tries = Number(img.dataset.retry ?? 0);
  if (tries >= 3) return;
  img.dataset.retry = String(tries + 1);
  const base = img.src.split("?")[0];
  window.setTimeout(() => { img.src = `${base}?r=${tries + 1}`; }, 500 * (tries + 1));
}

// ─── YouTube embed (lite: thumbnail facade until played) ──────────────────────

function getYouTubeId(url:string):string|null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? m[1] : null;
}
// Playlist-only links (youtube.com/playlist?list=…) have no single video id;
// they embed as a "videoseries" and have no thumbnail to show.
function getYouTubeList(url:string):string|null {
  const m = url.match(/youtube\.com\/playlist\?(?:.*&)?list=([\w-]+)/);
  return m ? m[1] : null;
}

function YouTubeEmbed({ url, autoplay }: { url:string; autoplay:boolean }) {
  const id = getYouTubeId(url);
  const list = id ? null : getYouTubeList(url);
  const [playing, setPlaying] = useState(autoplay);
  if (!id && !list) return null;
  // Base embed URL, ready for more query params to be appended.
  const src = id ? `https://www.youtube-nocookie.com/embed/${id}?` : `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&`;
  return (
    <div className="relative aspect-video rounded-lg overflow-hidden bg-black">
      {playing ? (
        <iframe
          src={`${src}autoplay=1&mute=${autoplay?1:0}`}
          title="Quest walkthrough video" className="absolute inset-0 w-full h-full" frameBorder={0}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen/>
      ) : (
        <button onClick={()=>setPlaying(true)} aria-label="Play walkthrough video" className="absolute inset-0 w-full h-full group">
          {id && <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" className="w-full h-full object-cover"/>}
          <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-red-600 flex items-center justify-center"><Youtube size={22} className="text-white"/></div>
          </div>
        </button>
      )}
    </div>
  );
}

// ─── QuestDetail ──────────────────────────────────────────────────────────────

function QuestDetail({ quest, onClose, onSave, saved, onComplete, completed, completedAt, completedSteps=[], onToggleStep, hideSpoilers=false, autoplayVideo=false, upNext=[], onOpenQuest, onOpenGame }: { quest:Quest; onClose:()=>void; onSave:(id:number)=>void; saved:boolean; onComplete?:(id:number)=>void; completed:boolean; completedAt?:string; completedSteps?:number[]; onToggleStep?:(stepIdx:number)=>void; hideSpoilers?:boolean; autoplayVideo?:boolean; upNext?:Quest[]; onOpenQuest:(id:number)=>void; onOpenGame:(game:string)=>void }) {
  const meta = GAMES[quest.game];
  const col  = meta?.accent ?? "#c5933a";
  // Steps/tip/reward arrive with the lazily loaded quest details.
  const detailsStatus = useQuestDetails();
  const hasGuide = !!quest.walkthrough?.length;
  const [revealed, setRevealed] = useState(!hideSpoilers);
  const status = questStatus(quest, completed);
  // Chapter, location and region often hold the same place ("Kephallonia" ×3);
  // show each value once, keeping the game's own chapter term first.
  const chapter = chapterOf(quest);
  const same = (a?:string, b?:string) => !!a && !!b && a.trim().toLowerCase()===b.trim().toLowerCase();
  const showLocation = !!quest.location && !same(quest.location, chapter?.name);
  const showRegion = !!quest.region && !same(quest.region, quest.location) && !(chapter &&
    (same(chapterTerm(quest.game), "Region") || chapter.name.toLowerCase().includes(quest.region.trim().toLowerCase())));
  const [next, ...related] = upNext;
  // Mobile-only back/save buttons floating over the video or cover.
  const floatingButtons = (
    <div className="sm:hidden absolute top-3 left-3 right-3 flex items-center justify-between z-10">
      <button onClick={onClose} aria-label="Back" className="w-8 h-8 rounded-full bg-black/50 backdrop-blur text-white flex items-center justify-center">
        <ChevronLeft size={16}/>
      </button>
      <button onClick={()=>onSave(quest.id)} aria-label={saved?"Remove from saved quests":"Save quest"} className="w-8 h-8 rounded-full bg-black/50 backdrop-blur text-white flex items-center justify-center">
        {saved ? <BookmarkCheck size={15} className="text-primary"/> : <Bookmark size={15}/>}
      </button>
    </div>
  );
  return (
    <div className="overflow-y-auto overflow-x-hidden relative">
      {/* Phones stack video → quest → sidebar. From md up the video heads the
          sidebar instead, so the steps start on the first screen. */}
      <div className="grid md:grid-cols-[minmax(0,1fr)_20rem] md:grid-rows-[auto_1fr] md:gap-x-6 md:p-6">
        <div className="min-w-0 sm:px-6 sm:pt-5 md:p-0 md:col-start-2 md:row-start-1">
          {quest.video ? (<>
            {/* pr-10 keeps the label clear of the absolute close button. */}
            <div className="hidden sm:flex items-center gap-2 pr-10 mb-3">
              <span className="w-[22px] h-[22px] rounded-[5px] bg-red-600 inline-flex items-center justify-center text-white"><Youtube size={13}/></span>
              <span className="text-xs font-bold tracking-[0.16em] uppercase text-text-hi">Watch Walkthrough</span>
            </div>
            <div className="relative">
              <YouTubeEmbed url={quest.video} autoplay={autoplayVideo}/>
              {floatingButtons}
            </div>
            <div className="px-4 sm:px-0 mt-2 flex flex-col gap-1">
              <a href={quest.video} target="_blank" rel="noopener noreferrer" aria-label="Watch on YouTube (opens in a new tab)" className="self-start inline-flex items-center gap-1.5 text-xs text-red-400 hover:underline">
                <Youtube size={14}/> Watch on YouTube <span aria-hidden="true">↗</span>
              </a>
              <span className="hidden sm:block text-[11px] text-muted-foreground">Video by its respective creator — not affiliated with RPG Quest Guide.</span>
            </div>
          </>) : (
            /* Cover banner (quests without a video) */
            <div className="relative h-40 overflow-hidden sm:rounded-lg">
              {meta?.cover && (<>
                <img src={meta.cover} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110"/>
                <img src={meta.cover} alt={quest.game} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-full w-auto"/>
              </>)}
              <div className="absolute inset-0" style={{background:"linear-gradient(to top,var(--card),transparent 70%)"}}/>
              {floatingButtons}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="min-w-0 p-4 sm:px-6 md:p-0 md:col-start-1 md:row-start-1 md:row-span-2">
          <DialogHeader className="space-y-1 text-left">
            <span className="text-[10px] font-semibold tracking-wider uppercase" style={{ color:col }}>{quest.game}</span>
            <DialogTitle className="text-xl leading-snug" style={{ fontFamily:"'Spectral',serif" }}>{quest.title}</DialogTitle>
          </DialogHeader>

          {/* Status / type / difficulty / video badges */}
          <div className="flex items-center gap-1.5 flex-wrap mt-2">
            <span className="text-[11px] font-bold leading-none px-2 py-[3px] rounded-md" style={{ color:status.color, background:status.color+"1a" }}>{status.label}</span>
            <QuestTypeBadge type={quest.type}/>
            <ActTag quest={quest}/>
            <DiffChip level={quest.difficulty}/>
            {quest.video ? <MetaChip>▶ Video</MetaChip> : <MetaChip color="#6f6d7d">No video</MetaChip>}
          </div>
          {completed && completedAt && (
            <div className="mt-2 text-[11px]" style={{ color:"#8a8a92" }}>
              <span aria-hidden style={{ color:"#c5933a" }}>✓</span> Completed {fmtDate(completedAt)}
            </div>
          )}

          {/* Type, chapter and difficulty are already in the badges above. */}
          <p className="mt-3 text-xs text-muted-foreground">
            <span className="capitalize">{quest.length}</span> length{showLocation && <> · {quest.location}</>}{showRegion && <> · {quest.region}</>}
          </p>

          <h3 className="sr-only">Quest Summary</h3>
          <p className="mt-3 text-xs text-foreground leading-relaxed">{quest.summary}</p>

          {quest.aiTip && (
            <div className="mt-4 rounded-lg border p-3" style={{ backgroundColor:"var(--tip-bg)", borderColor:"var(--tip-border)" }}>
              <div className="text-[10px] font-bold uppercase tracking-widest text-primary mb-1">Tip</div>
              <p className="text-xs text-muted-foreground leading-relaxed">{quest.aiTip}</p>
            </div>
          )}

          {detailsStatus!=="ready" && !!quest.steps && (
            <p className="mt-5 text-xs text-muted-foreground" role="status">
              {detailsStatus==="failed" ? "Couldn't load the walkthrough steps — check your connection and reopen this quest." : "Loading walkthrough…"}
            </p>
          )}
          {hasGuide && (
            <div className="mt-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground" style={{ fontFamily:"'Spectral',serif" }}>Step-by-Step Walkthrough</h3>
                <button onClick={()=>setRevealed(r=>!r)} className="text-[10px] text-muted-foreground hover:text-primary transition-colors">
                  {revealed ? "Hide spoilers" : "Show spoilers"}
                </button>
              </div>
              <ol className="flex flex-col gap-2.5 list-none">
                {quest.walkthrough!.map((s,i)=>{
                  const done = completedSteps.includes(i);
                  return (
                    <li key={i} className="flex gap-2.5 text-xs text-muted-foreground leading-relaxed">
                      <button onClick={()=>onToggleStep?.(i)} aria-label={done?"Mark step incomplete":"Mark step complete"} className={`shrink-0 w-5 h-5 rounded flex items-center justify-center mt-0.5 transition-colors ${done?"bg-emerald-500/15 text-emerald-400":"bg-primary/15 text-primary hover:bg-primary/25"}`}>
                        {done ? <CheckCircle2 size={12}/> : <span className="text-[10px] font-bold">{i+1}</span>}
                      </button>
                      <span className={done?"line-through text-muted-foreground/50":""} style={!revealed?{ filter:"blur(4px)", userSelect:"none" }:undefined}>{s}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {quest.reward && (
            <p className="text-xs text-muted-foreground mt-4"><span className="text-foreground font-semibold">Reward: </span>{quest.reward}</p>
          )}
        </div>

        {/* Sidebar */}
        <aside className="flex flex-col gap-3 min-w-0 px-4 sm:px-6 pb-24 sm:pb-6 md:p-0 md:pt-5 md:col-start-2 md:row-start-2">
          <div className="rounded-lg border border-border bg-[var(--card-2)] p-4 hidden sm:flex flex-col gap-2">
            <h4 className="text-xs font-semibold uppercase tracking-widest text-foreground mb-1">Mark Progress</h4>
            {onComplete && (
              <button onClick={()=>onComplete(quest.id)} className="flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold px-3 py-2.5 transition-colors" style={completed ? { background:"#6bbf8a26", color:"#6bbf8a", border:"1px solid #6bbf8a4d" } : { background:"#6bbf8a", color:"#0c1710" }}>
                {completed ? <CheckCircle2 size={13}/> : <Circle size={13}/>} {completed?"Marked done":"Mark done"}
              </button>
            )}
            <button onClick={()=>onSave(quest.id)} className={`flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold px-3 py-2 border transition-colors ${saved?"bg-primary/15 text-primary border-primary/30":"border-border text-muted-foreground hover:text-foreground hover:border-white/20"}`}>
              {saved ? <BookmarkCheck size={13}/> : <Bookmark size={13}/>} {saved?"Saved":"Save"}
            </button>
          </div>
          {next && (
            <div className="rounded-lg border border-border bg-[var(--card-2)] p-4 flex flex-col gap-1">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-foreground mb-1">Next Quest</h4>
              <button onClick={()=>onOpenQuest(next.id)} className="flex items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2.5 text-left text-sm font-semibold text-foreground hover:border-primary transition-colors" style={{ fontFamily:"'Spectral',serif" }}>
                <span className="min-w-0">{next.title}</span> <ArrowRight size={14} className="text-primary shrink-0"/>
              </button>
              {related.length>0 && <h4 className="text-xs font-semibold uppercase tracking-widest text-foreground mt-3">Related Quests</h4>}
              {related.map(q=>(
                <button key={q.id} onClick={()=>onOpenQuest(q.id)} className="py-1.5 text-left text-xs text-muted-foreground hover:text-primary transition-colors">{q.title}</button>
              ))}
            </div>
          )}
          <button onClick={()=>onOpenGame(quest.game)} className="flex items-center gap-1.5 self-start py-1.5 text-left text-xs font-semibold text-primary hover:underline">
            All {quest.game} quests <ArrowRight size={12} className="shrink-0"/>
          </button>
          <div className="text-xs text-muted-foreground">
            <ReportLink quest={quest} className="inline-block py-1 text-foreground"/>
            <span className="block">Opens GitHub. You need a free account to post, and reports are public.</span>
          </div>
        </aside>
      </div>

      {/* Mobile sticky action bar */}
      {onComplete && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-10 border-t border-border bg-card/95 backdrop-blur flex items-center gap-2 p-3" style={{ paddingBottom:"calc(0.75rem + env(safe-area-inset-bottom))" }}>
          <button onClick={()=>onComplete(quest.id)} className="flex-1 flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold px-3 py-2.5" style={completed ? { background:"#6bbf8a26", color:"#6bbf8a", border:"1px solid #6bbf8a4d" } : { background:"#6bbf8a", color:"#0c1710" }}>
            {completed ? <CheckCircle2 size={13}/> : <Circle size={13}/>} {completed?"Marked done":"Mark done"}
          </button>
          {next && (
            <button onClick={()=>onOpenQuest(next.id)} aria-label={`Next quest: ${next.title}`} className="flex items-center justify-center gap-1.5 rounded-lg border border-border text-xs font-semibold text-foreground px-4 py-2.5">
              Next <ArrowRight size={13}/>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Quests to offer after this one: unfinished ones from the same chapter/area,
// starting after it in list order and wrapping round, then from the rest of the
// game. The first is "next", the others "related".
function questsAfter(quest:Quest, completedIds:Set<number>){
  const inGame = QUESTS.filter(q=>q.game===quest.game);
  const i = inGame.indexOf(quest);
  const open = [...inGame.slice(i+1), ...inGame.slice(0,i)].filter(q=>!completedIds.has(q.id));
  const near = open.filter(q=>q.chapterId===quest.chapterId);
  return [...near, ...open.filter(q=>q.chapterId!==quest.chapterId)].slice(0,4);
}

// ─── QuestCard ────────────────────────────────────────────────────────────────

// Opens a quest's detail dialog, which lives once at the App level rather than
// inside each card — so it stays open even when its card leaves the list (e.g.
// marking it done under "Not started", or unsaving it on the Saved tab). The
// trigger element is where focus returns when the dialog closes.
const OpenQuestContext = createContext<(id:number, trigger?:HTMLElement|null)=>void>(()=>{});

function QuestCard({ quest, saved, onSave, completed=false, completedAt, onComplete, onOpen }: { quest:Quest; saved:boolean; onSave:(id:number)=>void; completed?:boolean; completedAt?:string; onComplete?:(id:number)=>void; onOpen?:(id:number)=>void; variant?:"grid"|"row"; showGameLabel?:boolean }) {
  const meta = GAMES[quest.game];
  const col  = meta?.accent ?? "#c5933a";
  const openQuest = useContext(OpenQuestContext);
  // Radix returns focus to its own DialogTrigger on close, but this card
  // isn't one — it's a whole clickable article. Hand the title button to the
  // dialog so focus lands back on it (not <body>) once the modal closes.
  const triggerRef = useRef<HTMLButtonElement>(null);
  const status = questStatus(quest, completed);

  return (
    <article
      onClick={()=>{openQuest(quest.id, triggerRef.current);onOpen?.(quest.id);}}
      className="group flex items-center gap-3 sm:gap-3.5 bg-card border rounded-xl p-3 sm:p-[15px] cursor-pointer transition-all duration-200 hover:-translate-y-0.5"
      style={{ borderColor: status.border }}
      onMouseEnter={e=>{const el=e.currentTarget;el.style.boxShadow=`0 10px 28px rgba(0,0,0,.45),0 0 0 1px ${col}22`;}}
      onMouseLeave={e=>{const el=e.currentTarget;el.style.boxShadow="";}}
    >
      {/* thumbnail badge */}
      <div className="relative flex items-end justify-center overflow-hidden rounded-md sm:rounded-lg flex-shrink-0 w-[42px] h-[56px] sm:w-[52px] sm:h-[70px]" style={{ backgroundColor:"#1a1a24" }}>
        {meta?.cover
          ? <img src={meta.cover} alt={quest.game} loading="lazy" decoding="async" onError={retryCover} className="absolute inset-0 w-full h-full object-cover object-top"/>
          : <span className="pb-1 text-[9px] font-semibold text-muted-foreground">{meta?.abbr}</span>}
      </div>

      {/* content column */}
      <div className="flex-1 min-w-0">
        <div className="text-[10.5px] sm:text-[11px] font-bold mb-1 leading-snug" style={{ color:status.color }}>{status.label}</div>
        {/* The title is the card's keyboard/screen-reader entry point: Enter or
            Space clicks it, and the click bubbles to the article's handler. */}
        <button ref={triggerRef} type="button" aria-haspopup="dialog" className="block w-full text-left font-semibold leading-tight mb-1.5 sm:mb-2 text-[14px] sm:text-base text-foreground group-hover:text-primary transition-colors truncate rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary" style={{ fontFamily:"'Spectral',serif" }}>{quest.title}</button>
        <div className="flex items-center gap-1.5 flex-wrap">
          <QuestTypeBadge type={quest.type}/>
          <ActTag quest={quest}/>
          <DiffChip level={quest.difficulty}/>
          {quest.video ? <MetaChip>▶ Video</MetaChip> : <MetaChip color="#6f6d7d">No video</MetaChip>}
          <span className="hidden sm:inline-flex">
            {quest.steps
              ? <MetaChip>☰ {quest.steps} steps</MetaChip>
              : <MetaChip>⏱ {quest.length[0].toUpperCase()+quest.length.slice(1)}</MetaChip>}
          </span>
          <span className="inline-flex items-center text-[11px] leading-none px-2 py-[3px] rounded-md font-bold" style={{ background:"#241c0d", color:"#e6b45a" }}>+{quest.points}</span>
          {completed && completedAt && <span className="text-[11px]" style={{ color:"#8a8a92" }}>Completed {fmtDate(completedAt)}</span>}
        </div>
      </div>

      {/* trailing actions */}
      <div className="flex flex-col items-center sm:gap-2 flex-shrink-0 -my-2 -mr-2 sm:m-0">
        {onComplete && (
          <button
            onClick={e=>{e.stopPropagation();onComplete(quest.id);}}
            aria-label={completed?"Mark quest incomplete":"Mark quest complete"}
            className="p-2 sm:p-0"
          >
            <span className="w-6 h-6 sm:w-[26px] sm:h-[26px] rounded-full flex items-center justify-center transition-colors"
              style={completed ? { background:"#6bbf8a", color:"#0c1710" } : { border:"1.5px solid #35353f" }}>
              {completed && <Check size={13}/>}
            </span>
          </button>
        )}
        <button onClick={e=>{e.stopPropagation();onSave(quest.id);}} aria-label={saved?"Remove from saved quests":"Save quest"} className="p-3 sm:p-0 text-muted-foreground/50 hover:text-primary transition-colors">
          {saved ? <BookmarkCheck size={14} className="text-primary"/> : <Bookmark size={14}/>}
        </button>
      </div>
    </article>
  );
}

// ─── GameGallery (with arrows) ────────────────────────────────────────────────

function GameGallery({ selectedGame, onSelect, completedIds }: { selectedGame:string; onSelect:(g:string)=>void; completedIds:Set<number> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [canL, setCanL] = useState(false);
  const [canR, setCanR] = useState(true);
  const questCount = useMemo(()=>{ const m:Record<string,number>={};QUESTS.forEach(q=>{m[q.game]=(m[q.game]||0)+1;});return m; },[]);
  const completedCount = useMemo(()=>{ const m:Record<string,number>={};QUESTS.forEach(q=>{if(completedIds.has(q.id))m[q.game]=(m[q.game]||0)+1;});return m; },[completedIds]);
  const check = useCallback(()=>{ const el=ref.current;if(!el)return;setCanL(el.scrollLeft>8);setCanR(el.scrollLeft+el.clientWidth<el.scrollWidth-8); },[]);
  useEffect(()=>{ const el=ref.current;if(!el)return;check();el.addEventListener("scroll",check,{passive:true});window.addEventListener("resize",check);return()=>{el.removeEventListener("scroll",check);window.removeEventListener("resize",check);}; },[check]);
  const scroll=(dir:"left"|"right")=>{ ref.current?.scrollBy({left:dir==="right"?340:-340,behavior:"smooth"}); };
  return (
    <div className="flex items-center gap-2">
      <button onClick={()=>scroll("left")} disabled={!canL} aria-label="Scroll left"
        className={`flex-shrink-0 w-8 h-8 rounded-full border flex items-center justify-center transition-all duration-200 ${canL?"border-border bg-secondary text-foreground hover:border-primary/50 hover:text-primary":"border-border/30 bg-secondary/30 text-muted-foreground/30 cursor-default"}`}>
        <ChevronLeft size={15}/>
      </button>
      <div ref={ref} className="flex gap-3 overflow-x-auto flex-1" style={{scrollbarWidth:"none"} as React.CSSProperties}>
        {Object.entries(GAMES).map(([name,meta])=>{
          const sel=selectedGame===name;
          return (
            <button key={name} onClick={()=>onSelect(selectedGame===name?"All":name)} aria-label={name} title={name}
              className={`relative flex-shrink-0 w-36 sm:w-28 rounded-lg overflow-hidden border transition-all duration-200 ${sel?"border-primary scale-105 shadow-xl":"border-border hover:border-white/20 hover:scale-[1.03]"}`}>
              {/* Image carries the aspect ratio in normal flow (not absolute) so
                  Safari sizes it on first paint; overlays layer over it. */}
              <img src={meta.cover} alt={name} onError={retryCover} loading="lazy" decoding="async" className="block w-full object-cover" style={{aspectRatio:"2/3"}}/>
              <div className="absolute inset-0" style={{background:"linear-gradient(to top,rgba(0,0,0,.92) 40%,rgba(0,0,0,.15))"}}/>
              {sel&&<div className="absolute inset-0 opacity-25" style={{background:meta.gradient}}/>}
              {sel&&<div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full" style={{backgroundColor:meta.accent}}/>}
              <div className="absolute bottom-0 inset-x-0 p-2 text-left">
                <div className="text-[11px] sm:text-[9px] font-bold tracking-widest uppercase" style={{color:sel?meta.accent:"#9ca3af"}}>{meta.abbr}</div>
                <div className="text-[10px] sm:text-[8px] text-white/50">
                  {(completedCount[name]||0)>0
                    ? <span style={{color:meta.accent}}>{completedCount[name]}/{questCount[name]||0}</span>
                    : <>{questCount[name]||0} quests</>}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <button onClick={()=>scroll("right")} disabled={!canR} aria-label="Scroll right"
        className={`flex-shrink-0 w-8 h-8 rounded-full border flex items-center justify-center transition-all duration-200 ${canR?"border-border bg-secondary text-foreground hover:border-primary/50 hover:text-primary":"border-border/30 bg-secondary/30 text-muted-foreground/30 cursor-default"}`}>
        <ChevronRight size={15}/>
      </button>
    </div>
  );
}

// ─── Home Tab ─────────────────────────────────────────────────────────────────

function HomeTab({ onGoTo, savedIds, onSave, points, questsDone, streak, achievementsLabel }: { onGoTo:(tab:Tab,filters?:QuestFilters)=>void; savedIds:Set<number>; onSave:(id:number)=>void; points:number; questsDone:number; streak:number; achievementsLabel:string }) {
  const [questOfWeek, ...featuredQuests] = useMemo(weeklyPicks,[]);
  const openQuest = useContext(OpenQuestContext);
  const latestNews = NEWS.slice(0, 3);
  useQuestDetails(); // re-render once the featured quest's reward has loaded

  return (
    <div className="flex flex-col">

      {/* ── Hero ── */}
      <section className="relative overflow-hidden" style={{minHeight:420}}>
        {/* Cycling background: stack of 3 covers */}
        <div className="absolute inset-0">
          {["Elden Ring","Baldur's Gate 3","God of War Ragnarök"].map((g,i)=>(
            <div key={g} className="absolute inset-0" style={{
              backgroundImage:`url('${GAMES[g].cover}')`,
              backgroundSize:"cover", backgroundPosition:"center",
              opacity: i===0?0.18:i===1?0.10:0.08,
              transform:`scale(${1+i*0.05})`,
            }}/>
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/60 to-background"/>
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-background/40"/>

        <div className="relative max-w-7xl mx-auto px-6 pt-20 pb-16 flex flex-col gap-6">
          <div className="flex items-center gap-2 text-primary text-[11px] font-bold tracking-widest uppercase">
            <Star size={9}/> Fan-made RPG Quest Database
          </div>

          <h1 className="text-5xl md:text-6xl font-bold leading-[1.05] max-w-2xl" style={{fontFamily:"'Spectral',serif"}}>
            Every Quest.<br/>
            <span className="text-primary">Every Path.</span><br/>
            One Guide.
          </h1>

          <p className="text-muted-foreground text-base max-w-lg leading-relaxed">
            Browse, filter, and master side quests and walkthroughs across {Object.keys(GAMES).length} RPGs. {QUESTS.length.toLocaleString()} quests documented with AI tips, video links, and difficulty ratings.
          </p>

          {/* CTA buttons */}
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={()=>onGoTo("browse")}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:bg-primary/85 transition-colors"
              style={{fontFamily:"'Spectral',serif"}}
            >
              <Library size={15}/> Browse Library
            </button>
            <button
              onClick={()=>onGoTo("news")}
              className="flex items-center gap-2 px-5 py-2.5 bg-secondary border border-border text-foreground rounded-lg font-medium text-sm hover:border-white/20 transition-colors"
            >
              <Newspaper size={15}/> Latest Updates
            </button>
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-8 flex-wrap pt-2 border-t border-border/50">
            {[
              { label:"Quests",          value:QUESTS.length.toLocaleString()},
              { label:"Games",           value:Object.keys(GAMES).length },
              { label:"With Video",      value:QUESTS.filter(q=>q.video).length.toLocaleString() },
              { label:"High Difficulty", value:QUESTS.filter(q=>q.difficulty==="High").length.toLocaleString() },
            ].map(({label,value})=>(
              <div key={label} className="flex flex-col">
                <span className="text-2xl font-bold text-primary" style={{fontFamily:"'Spectral',serif"}}>{value}</span>
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 w-full flex flex-col gap-12 py-10">

        {/* ── Your progress (F7) ── */}
        <section>
          <div className="mb-4"><SectionEyebrow icon={<Trophy size={14} className="text-primary"/>}>Your progress</SectionEyebrow></div>
          <StatsStrip points={points} questsDone={questsDone} streak={streak} achievements={achievementsLabel}/>
        </section>

        {/* ── Quest of the Week ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <SectionEyebrow icon={<Star size={14} className="text-primary"/>}>Quest of the Week</SectionEyebrow>
            <button onClick={()=>onGoTo("browse")} className="text-[10px] text-primary hover:underline flex items-center gap-1">View all <ArrowRight size={9}/></button>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-border bg-card min-h-52">
            {/* Cover art on right side */}
            <img
              src={GAMES[questOfWeek.game].cover}
              alt={questOfWeek.game}
              className="absolute right-0 top-0 bottom-0 h-full object-cover"
              style={{width:"40%", maskImage:"linear-gradient(to left,rgba(0,0,0,.7) 0%,transparent 100%)", WebkitMaskImage:"linear-gradient(to left,rgba(0,0,0,.7) 0%,transparent 100%)"}}
            />
            <div className="absolute inset-0" style={{background:"linear-gradient(to right,#0e0e16 50%,transparent 100%)"}}/>

            <div className="relative p-7 flex flex-col gap-3 max-w-lg">
              <div className="flex items-center gap-2">
                <Pill className="text-primary bg-primary/10 border-primary/20"><Star size={9}/> Featured Quest</Pill>
                <span className="text-[9px] text-muted-foreground" style={{color:GAMES[questOfWeek.game].accent}}>{questOfWeek.game}</span>
              </div>
              <h2 className="text-2xl font-bold text-foreground" style={{fontFamily:"'Spectral',serif"}}>{questOfWeek.title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{questOfWeek.summary}</p>
              {questOfWeek.reward && (
                <p className="text-xs text-muted-foreground"><span className="text-foreground font-medium">Reward:</span> {questOfWeek.reward}</p>
              )}
              <div className="flex items-center flex-wrap gap-2 mt-1">
                <DifficultyChip level={questOfWeek.difficulty}/>
                <QuestTypeBadge type={questOfWeek.type}/>
                <ActTag quest={questOfWeek}/>
                <LenDots length={questOfWeek.length}/>
                <span className="text-[9px] text-muted-foreground capitalize">{questOfWeek.length}</span>
                {questOfWeek.video && (
                  <span className="flex items-center gap-1 text-[9px] text-red-400/70 ml-2"><Youtube size={9}/> Video available</span>
                )}
              </div>
              <button onClick={e=>openQuest(questOfWeek.id,e.currentTarget)} aria-haspopup="dialog" className="self-start mt-1 flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:bg-primary/85 transition-colors" style={{fontFamily:"'Spectral',serif"}}>
                Open quest <ArrowRight size={14}/>
              </button>
            </div>
          </div>
        </section>

        {/* ── Latest News ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <SectionEyebrow icon={<Newspaper size={14} className="text-primary"/>}>Latest Updates</SectionEyebrow>
            <button onClick={()=>onGoTo("news")} className="text-[10px] text-primary hover:underline flex items-center gap-1">See all <ArrowRight size={9}/></button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {latestNews.map(item=>{
              const gm = item.game?GAMES[item.game]:null;
              return (
                <div key={item.title} className="flex flex-col bg-card border border-border rounded-lg overflow-hidden">
                  {gm && (
                    <div className="relative h-24 overflow-hidden bg-muted">
                      <img src={gm.cover} alt={item.game} loading="lazy" decoding="async" className="w-full h-full object-cover object-top"/>
                      <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent"/>
                      <div className="absolute bottom-2 left-3">
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[9px] font-medium border ${NEWS_STYLE[item.type]}`}>
                          {NEWS_ICON[item.type]} {NEWS_TAG[item.type]}
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="p-4 flex flex-col gap-1.5 flex-1">
                    {!gm && (
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[9px] font-medium border w-fit ${NEWS_STYLE[item.type]}`}>
                        {NEWS_ICON[item.type]} {NEWS_TAG[item.type]}
                      </span>
                    )}
                    <h3 className="text-sm font-semibold text-foreground leading-snug" style={{fontFamily:"'Spectral',serif"}}>{item.title}</h3>
                    <p className="text-[11px] text-muted-foreground leading-relaxed flex-1">{item.body}</p>
                    <span className="text-[9px] text-muted-foreground/60 flex items-center gap-1 mt-1"><Calendar size={8}/>{item.date}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Games in the Database ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <SectionEyebrow icon={<Grid3X3 size={14} className="text-primary"/>}>Games in the Database</SectionEyebrow>
            <button onClick={()=>onGoTo("browse")} className="text-[10px] text-primary hover:underline flex items-center gap-1">Browse library <ArrowRight size={9}/></button>
          </div>

          <div className="grid gap-3" style={{gridTemplateColumns:"repeat(auto-fill,minmax(7rem,1fr))"}}>
            {Object.entries(GAMES).map(([name,meta])=>{
              const count = QUESTS.filter(q=>q.game===name).length;
              return (
                <button
                  key={name}
                  onClick={()=>onGoTo("browse",{game:name})}
                  className="group relative rounded-lg overflow-hidden border border-border hover:border-white/25 hover:scale-[1.04] transition-all duration-200 shadow-sm"
                  aria-label={name}
                >
                  <img src={meta.cover} alt={name} onError={retryCover} loading="lazy" decoding="async" className="block w-full object-cover transition-transform duration-300 group-hover:scale-105" style={{aspectRatio:"2/3"}}/>
                  <div className="absolute inset-0" style={{background:"linear-gradient(to top,rgba(0,0,0,.9) 35%,rgba(0,0,0,.2) 100%)"}}/>
                  <div className="absolute bottom-0 inset-x-0 p-2.5">
                    <div className="text-[9px] font-bold tracking-widest uppercase group-hover:text-white transition-colors" style={{color:meta.accent}}>{meta.abbr}</div>
                    <div className="text-[8px] text-white/50">{count} quest{count!==1?"s":""}</div>
                  </div>
                  {/* Hover accent glow */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200" style={{boxShadow:`inset 0 0 0 1px ${meta.accent}33`}}/>
                </button>
              );
            })}
          </div>
        </section>

        {/* ── Featured Quests ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <SectionEyebrow icon={<TrendingUp size={14} className="text-primary"/>}>Featured Quests</SectionEyebrow>
            <button onClick={()=>onGoTo("browse")} className="text-[10px] text-primary hover:underline flex items-center gap-1">All quests <ArrowRight size={9}/></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {featuredQuests.map(q=><QuestCard key={q.id} quest={q} saved={savedIds.has(q.id)} onSave={onSave} variant="grid"/>)}
          </div>
        </section>

        {/* ── Quick shortcuts ── */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label:"High Difficulty",  icon:<Zap size={14}/>,      color:"text-red-400",    cb:()=>onGoTo("browse",{diff:"High"}) },
            { label:"With Video",       icon:<Youtube size={14}/>,   color:"text-red-400",    cb:()=>onGoTo("browse",{video:"Video Only"}) },
            { label:"Short Quests",     icon:<Clock size={14}/>,     color:"text-emerald-400",cb:()=>onGoTo("browse",{len:"short"}) },
            { label:"Main Quests Only", icon:<Star size={14}/>,      color:"text-primary",    cb:()=>onGoTo("browse",{type:"main"}) },
          ].map(s=>(
            <button key={s.label} onClick={s.cb}
              className="flex items-center gap-2.5 p-4 bg-card border border-border rounded-lg hover:border-white/15 hover:bg-secondary transition-all duration-150 text-left group">
              <span className={s.color}>{s.icon}</span>
              <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">{s.label}</span>
              <ArrowRight size={11} className="ml-auto text-muted-foreground/30 group-hover:text-primary transition-colors"/>
            </button>
          ))}
        </section>

      </div>
    </div>
  );
}

// ─── News Tab ─────────────────────────────────────────────────────────────────

function NewsTab() {
  // The newest update leads as the featured card; the filter narrows the rest.
  const [filter,setFilter] = useState("All");
  const tags = ["All", ...new Set(NEWS.map(n=>NEWS_TAG[n.type]))];
  const featured = NEWS[0];
  const rest     = NEWS.slice(1).filter(n=>filter==="All"||NEWS_TAG[n.type]===filter);
  return (
    <div className="flex flex-col gap-8">
      {featured && (
        <div className="relative rounded-xl overflow-hidden border border-primary/20 bg-card">
          {featured.game&&GAMES[featured.game]&&<>
            <img src={GAMES[featured.game].cover} alt="" className="absolute inset-0 w-full h-full object-cover opacity-10"/>
            <div className="absolute inset-0 bg-gradient-to-r from-card via-card/90 to-transparent"/>
          </>}
          <div className="relative p-6 flex flex-col gap-3 md:max-w-xl">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[10px] font-medium border ${NEWS_STYLE[featured.type]}`}>{NEWS_ICON[featured.type]} {NEWS_TAG[featured.type]}</span>
              <span className="text-[10px] text-muted-foreground flex items-center gap-1"><Calendar size={9}/> {featured.date}</span>
            </div>
            <h2 className="text-xl font-bold text-foreground leading-snug" style={{fontFamily:"'Spectral',serif"}}>{featured.title}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{featured.body}</p>
            {featured.game&&<span className="text-xs" style={{color:GAMES[featured.game]?.accent}}>{featured.game}</span>}
          </div>
        </div>
      )}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Filter:</span>
        {tags.map(f=>(
          <button key={f} onClick={()=>setFilter(f)} aria-pressed={filter===f} className={`px-2.5 py-1 rounded text-xs border transition-colors ${filter===f?"bg-primary/15 text-primary border-primary/30":"border-border text-muted-foreground hover:text-foreground hover:border-white/20"}`}>{f}</button>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {rest.map(item=>{
          const gm=item.game?GAMES[item.game]:null;
          return (
            <div key={item.title} className="flex gap-4 bg-card border border-border rounded-lg p-4">
              <div className="flex-shrink-0 w-12 h-16 rounded overflow-hidden bg-muted">
                {gm?<img src={gm.cover} alt={item.game} loading="lazy" decoding="async" className="w-full h-full object-cover"/>:<div className="w-full h-full flex items-center justify-center"><Newspaper size={16} className="text-muted-foreground/40"/></div>}
              </div>
              <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[9px] font-medium border ${NEWS_STYLE[item.type]}`}>{NEWS_ICON[item.type]} {NEWS_TAG[item.type]}</span>
                  {gm&&<span className="text-[9px] truncate" style={{color:gm.accent}}>{item.game}</span>}
                  <span className="text-[9px] text-muted-foreground ml-auto flex items-center gap-1 shrink-0"><Calendar size={8}/> {item.date}</span>
                </div>
                <h3 className="text-sm font-semibold text-foreground" style={{fontFamily:"'Spectral',serif"}}>{item.title}</h3>
                <p className="text-[11px] text-muted-foreground leading-relaxed">{item.body}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Saved Tab ────────────────────────────────────────────────────────────────

// A compact game card used across the Library's Playing/Finished/Saved shelves.
function LibraryGameCard({ game, onOpen, footer, onToggleSaved, saved }:{ game:string; onOpen:()=>void; footer:React.ReactNode; onToggleSaved?:()=>void; saved?:boolean }){
  const meta = GAMES[game];
  return (
    <div className="relative group">
      <button onClick={onOpen} className="w-full text-left rounded-xl overflow-hidden border border-border hover:border-white/20 transition-colors">
        <div className="relative h-28">
          {meta?.cover && <img src={meta.cover} alt={game} onError={retryCover} className="absolute inset-0 w-full h-full object-cover object-center"/>}
          <div className="absolute inset-0" style={{ background:"linear-gradient(to top,var(--card) 12%,rgba(0,0,0,.15))" }}/>
        </div>
        <div className="p-3">
          <div className="text-sm font-semibold text-foreground truncate" style={{ fontFamily:"'Spectral',serif" }}>{game}</div>
          <div className="mt-1.5">{footer}</div>
        </div>
      </button>
      {onToggleSaved && (
        <button onClick={onToggleSaved} aria-label={saved?"Remove saved game":"Save game"} className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 backdrop-blur flex items-center justify-center">
          {saved ? <BookmarkCheck size={14} style={{ color:"#e6b45a" }}/> : <Bookmark size={14} className="text-white"/>}
        </button>
      )}
    </div>
  );
}

// F5 multi-select chip group.
function FilterChips({ label, options, selected, onToggle, colorFor }:{ label:string; options:string[]; selected:Set<string>; onToggle:(v:string)=>void; colorFor?:(v:string)=>{bg:string;fg:string}|undefined }){
  if(options.length<2) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</span>
      <div className="flex gap-1.5 flex-wrap">
        {options.map(o=>{
          const on = selected.has(o);
          const c = on ? colorFor?.(o) : undefined;
          return (
            <button key={o} onClick={()=>onToggle(o)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${on&&!c?"bg-primary/20 text-primary border-primary/40":!on?"bg-[#141520] text-[#9a99a2] border-border hover:text-foreground":""}`}
              style={c?{ background:c.bg, color:c.fg, borderColor:"transparent" }:undefined}>
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

type LibSub = "saved"|"playing"|"finished"|"wishlist";
function LibraryView(props:{
  savedIds:Set<number>; onSave:(id:number)=>void; completedIds:Set<number>; completedAt:Record<number,string>;
  onComplete:(id:number)=>void; onGoToLibrary:()=>void;
  savedGames:string[]; onToggleSavedGame:(g:string)=>void; games:Record<string,{startedAt?:string;finishedAt?:string}>;
  onOpenGame:(g:string)=>void; wishlist:string[]; wishlistDates:Record<string,string>;
  onToggleWishlist:(g:string)=>void; onMoveWishlist:(g:string,d:-1|1)=>void; onSetWishlistDate:(g:string,d:string)=>void;
}){
  const { savedIds, onSave, completedIds, completedAt, onComplete, onGoToLibrary,
    savedGames, onToggleSavedGame, games, onOpenGame, wishlist, wishlistDates, onToggleWishlist, onMoveWishlist, onSetWishlistDate } = props;
  const [sub,setSub] = useState<LibSub>("saved");
  const savedQuests = QUESTS.filter(q=>savedIds.has(q.id));
  const allGames = Object.keys(GAMES);
  const playing = allGames.filter(g=>!games[g]?.finishedAt && QUESTS.some(q=>q.game===g && completedIds.has(q.id)));
  const finished = allGames.filter(g=>games[g]?.finishedAt);

  // F5 filters (Saved tab)
  const [fGames,setFGames]=useState<Set<string>>(new Set());
  const [fTypes,setFTypes]=useState<Set<string>>(new Set());
  const [fStatus,setFStatus]=useState<Set<string>>(new Set());
  const toggleIn=(s:Set<string>,set:(x:Set<string>)=>void,v:string)=>{ const n=new Set(s); n.has(v)?n.delete(v):n.add(v); set(n); };
  const savedFiltered = savedQuests.filter(q=>{
    if(fGames.size && !fGames.has(q.game)) return false;
    if(fTypes.size && !fTypes.has(q.type)) return false;
    if(fStatus.size){ const st=completedIds.has(q.id)?"Completed":"Not started"; if(!fStatus.has(st)) return false; }
    return true;
  });
  const gameOpts=[...new Set(savedQuests.map(q=>q.game))].sort();
  const typeOpts=(["main","side","optional"] as const).filter(t=>savedQuests.some(q=>q.type===t));
  const anyFilter = fGames.size||fTypes.size||fStatus.size;

  const tabs:{id:LibSub;label:string;n:number}[]=[
    { id:"saved", label:"Saved", n:savedQuests.length+savedGames.length },
    { id:"playing", label:"Playing", n:playing.length },
    { id:"finished", label:"Finished", n:finished.length },
    { id:"wishlist", label:"Wishlist", n:wishlist.length },
  ];
  const gameProgFooter=(g:string)=>{ const p=gameProgress(g,completedIds); return (
    <div>
      <div className="flex items-center justify-between text-[10px] mb-1"><span className="text-muted-foreground">{p.done}/{p.total}</span><span style={{color:"#6bbf8a"}}>{p.pct}%</span></div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{background:"#1c1d24"}}><div className="h-full rounded-full" style={{width:`${p.pct}%`,background:"linear-gradient(90deg,#c5933a,#e6b45a)"}}/></div>
    </div>
  ); };
  const playSpan=(g:string)=>{
    const done=QUESTS.filter(q=>q.game===g&&completedAt[q.id]).map(q=>completedAt[q.id]).sort();
    const start=games[g]?.startedAt ?? done[0];
    const fin=games[g]?.finishedAt;
    return <span className="text-[11px]" style={{color:"#8a8a92"}}>{start?fmtDate(start):"—"} – <span style={{color:"#6bbf8a"}}>{fin?fmtDate(fin):"—"}</span></span>;
  };
  const wishlistPool = allGames.filter(g=>!wishlist.includes(g)).sort();

  const emptyState=(icon:React.ReactNode,text:string,hint:string)=>(
    <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
      {icon}<p className="text-muted-foreground text-sm font-medium">{text}</p>
      <p className="text-xs text-muted-foreground/60 max-w-xs">{hint}</p>
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Sub-tab bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] border-b border-border">
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>setSub(t.id)} className={`shrink-0 px-3.5 py-2 text-sm font-medium rounded-t-lg border-b-2 -mb-px transition-colors ${sub===t.id?"border-primary text-primary":"border-transparent text-muted-foreground hover:text-foreground"}`} style={sub===t.id?{fontFamily:"'Spectral',serif"}:undefined}>
            {t.label} <span className="text-muted-foreground">{t.n}</span>
          </button>
        ))}
      </div>

      {/* ── Saved ── */}
      {sub==="saved" && (
        savedQuests.length===0 && savedGames.length===0
          ? emptyState(<Bookmark size={30} className="text-muted-foreground/20"/>,"Nothing saved yet.","Bookmark a quest, or save a game from its card, to collect them here.")
          : (
            <div className="flex flex-col gap-6">
              {savedGames.length>0 && (
                <div className="flex flex-col gap-2">
                  <SectionEyebrow icon={<Bookmark size={13} className="text-primary"/>}>Saved games</SectionEyebrow>
                  <div className="grid gap-3" style={{gridTemplateColumns:"repeat(auto-fill,minmax(9rem,1fr))"}}>
                    {savedGames.map(g=><LibraryGameCard key={g} game={g} onOpen={()=>onOpenGame(g)} onToggleSaved={()=>onToggleSavedGame(g)} saved footer={gameProgFooter(g)}/>)}
                  </div>
                </div>
              )}
              {savedQuests.length>0 && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <SectionEyebrow icon={<BookmarkCheck size={13} className="text-primary"/>}>Saved quests</SectionEyebrow>
                    <span className="text-xs text-muted-foreground">{savedFiltered.length} of {savedQuests.length} match</span>
                  </div>
                  <div className="flex flex-col gap-3 rounded-xl border border-border bg-card/50 p-3">
                    <FilterChips label="Game" options={gameOpts} selected={fGames} onToggle={v=>toggleIn(fGames,setFGames,v)}/>
                    <FilterChips label="Type" options={typeOpts as unknown as string[]} selected={fTypes} onToggle={v=>toggleIn(fTypes,setFTypes,v)} colorFor={v=>{const t=TYPE_BADGE[v as Quest["type"]];return t?{bg:t.fg,fg:"#0c1710"}:undefined;}}/>
                    <FilterChips label="Status" options={["Not started","Completed"]} selected={fStatus} onToggle={v=>toggleIn(fStatus,setFStatus,v)} colorFor={v=>v==="Completed"?{bg:"#6bbf8a",fg:"#0c1710"}:{bg:"#5b5d68",fg:"#0c1710"}}/>
                    {anyFilter>0 && <button onClick={()=>{setFGames(new Set());setFTypes(new Set());setFStatus(new Set());}} className="self-start text-[11px] text-muted-foreground hover:text-primary">↺ Clear filters</button>}
                  </div>
                  <div className="flex flex-col gap-2">
                    {savedFiltered.map(q=><QuestCard key={q.id} quest={q} saved onSave={onSave} completed={completedIds.has(q.id)} completedAt={completedAt[q.id]} onComplete={onComplete} variant="row"/>)}
                    {savedFiltered.length===0 && <p className="text-xs text-muted-foreground py-6 text-center">No saved quests match these filters.</p>}
                  </div>
                </div>
              )}
            </div>
          )
      )}

      {/* ── Playing ── */}
      {sub==="playing" && (
        playing.length===0
          ? emptyState(<TrendingUp size={30} className="text-muted-foreground/20"/>,"No games in progress.","Complete a quest in any game and it shows up here with your progress.")
          : <div className="grid gap-3" style={{gridTemplateColumns:"repeat(auto-fill,minmax(9rem,1fr))"}}>
              {playing.map(g=><LibraryGameCard key={g} game={g} onOpen={()=>onOpenGame(g)} footer={gameProgFooter(g)}/>)}
            </div>
      )}

      {/* ── Finished ── */}
      {sub==="finished" && (
        finished.length===0
          ? emptyState(<Trophy size={30} className="text-muted-foreground/20"/>,"No finished games yet.","Open a game page and mark it finished to add it here with your play span.")
          : <div className="grid gap-3" style={{gridTemplateColumns:"repeat(auto-fill,minmax(9rem,1fr))"}}>
              {finished.map(g=>(
                <LibraryGameCard key={g} game={g} onOpen={()=>onOpenGame(g)} footer={<div className="flex items-center gap-1.5"><span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{background:"#6bbf8a",color:"#0c1710"}}>✓ FINISHED</span></div>}/>
              ))}
            </div>
      )}
      {sub==="finished" && finished.length>0 && (
        <div className="flex flex-col gap-1.5">
          {finished.map(g=><div key={g} className="flex items-center justify-between text-xs px-1"><span className="text-foreground truncate">{g}</span>{playSpan(g)}</div>)}
        </div>
      )}

      {/* ── Wishlist (F10) ── */}
      {sub==="wishlist" && (
        <div className="flex flex-col gap-3">
          {wishlist.length===0
            ? emptyState(<Star size={30} className="text-muted-foreground/20"/>,"Your Plan to Play list is empty.","Add a game below, then use ▲ ▼ to set your priority.")
            : <ol className="flex flex-col gap-2 list-none">
                {wishlist.map((g,i)=>(
                  <li key={g} className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-2.5">
                    <div className="flex flex-col shrink-0">
                      <button onClick={()=>onMoveWishlist(g,-1)} disabled={i===0} aria-label="Move up" className="text-muted-foreground hover:text-primary disabled:opacity-25 leading-none">▲</button>
                      <button onClick={()=>onMoveWishlist(g,1)} disabled={i===wishlist.length-1} aria-label="Move down" className="text-muted-foreground hover:text-primary disabled:opacity-25 leading-none">▼</button>
                    </div>
                    <span className="text-[11px] font-bold w-5 text-center" style={{color:"#e6b45a"}}>{i+1}</span>
                    <button onClick={()=>onOpenGame(g)} className="flex-1 min-w-0 text-left">
                      <span className="text-sm font-semibold text-foreground truncate block" style={{fontFamily:"'Spectral',serif"}}>{g}</span>
                    </button>
                    <input type="date" value={wishlistDates[g]??""} onChange={e=>onSetWishlistDate(g,e.target.value)} aria-label={`Target date for ${g}`} className="bg-secondary border border-border rounded-lg px-2 py-1 text-[11px] text-foreground outline-none focus:border-primary/50"/>
                    <button onClick={()=>onToggleWishlist(g)} aria-label={`Remove ${g}`} className="text-muted-foreground hover:text-destructive shrink-0"><X size={15}/></button>
                  </li>
                ))}
              </ol>}
          <div className="flex items-center gap-2">
            <select value="" aria-label="Add a game to Plan to Play" onChange={e=>{ if(e.target.value) onToggleWishlist(e.target.value); }} className="bg-secondary border border-border rounded-lg px-2.5 py-2 text-xs text-foreground outline-none focus:border-primary/50">
              <option value="">＋ Add a game to Plan to Play…</option>
              {wishlistPool.map(g=><option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        </div>
      )}

      {savedQuests.length===0 && sub==="saved" && savedGames.length===0 && (
        <button onClick={onGoToLibrary} className="self-center mt-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/85 transition-colors">Browse quests →</button>
      )}
    </div>
  );
}

// ─── Progress Tab ─────────────────────────────────────────────────────────────

// F7 — explains how quest points are graded. Responsive: the two breakdown
// cards stack on mobile and sit side-by-side on wider (web) screens.
function PointsGuide() {
  const typeRows = [
    { label:"Main quest", val:"100 pts" },
    { label:"Side quest", val:"50 pts" },
    { label:"Optional",   val:"25 pts" },
  ];
  const diffRows = [
    { label:"Low",    val:"×1" },
    { label:"Medium", val:"×1.5" },
    { label:"High",   val:"×2" },
  ];
  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5 flex flex-col gap-4">
      <SectionEyebrow icon={<Sparkles size={14} className="text-primary"/>}>How points work</SectionEyebrow>
      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
        Every quest you mark done adds points. A quest's value is its <span className="text-foreground font-medium">base</span> (set by quest type) multiplied by its <span className="text-foreground font-medium">difficulty</span>, rounded to the nearest 5.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-lg border border-border bg-[var(--card-2)] p-3">
          <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Base by quest type</div>
          <div className="flex flex-col gap-1.5">
            {typeRows.map(r=>(
              <div key={r.label} className="flex items-center justify-between text-xs">
                <span className="text-foreground">{r.label}</span>
                <span className="font-bold tabular-nums" style={{color:"#e6b45a"}}>{r.val}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-[var(--card-2)] p-3">
          <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Difficulty multiplier</div>
          <div className="flex flex-col gap-1.5">
            {diffRows.map(r=>(
              <div key={r.label} className="flex items-center justify-between text-xs">
                <span className="text-foreground">{r.label}</span>
                <span className="font-bold tabular-nums text-emerald-400">{r.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2 text-xs">
        <div className="flex items-start gap-2">
          <span className="inline-flex items-center px-2 py-[3px] rounded-md font-bold text-[11px] shrink-0" style={{background:"#241c0d",color:"#e6b45a"}}>+25</span>
          <span className="text-muted-foreground">Bonus for a <span className="text-foreground font-medium">missable</span> quest — for not letting it slip by.</span>
        </div>
        <div className="flex items-start gap-2">
          <span className="inline-flex items-center px-2 py-[3px] rounded-md font-bold text-[11px] shrink-0" style={{background:"#0f2318",color:"#6bbf8a"}}>+500</span>
          <span className="text-muted-foreground">Bonus each time you <span className="text-foreground font-medium">mark a game finished</span> — available once at least half its quests are done.</span>
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground/80 border-t border-[var(--hairline)] pt-3 leading-relaxed">
        Example: a High-difficulty main quest = 100 × 2 = <span className="text-foreground font-semibold">200 pts</span>. A missable Medium side quest = 50 × 1.5 + 25 = <span className="text-foreground font-semibold">100 pts</span>.
      </p>
    </div>
  );
}

function ProgressTab({ completedIds, onGoTo, points, streak, achievementsLabel }: { completedIds:Set<number>; onGoTo:(tab:Tab,filters?:QuestFilters)=>void; points:number; streak:number; achievementsLabel:string }) {
  const rows = useMemo(()=>Object.keys(GAMES).map(game=>{
    const quests = QUESTS.filter(q=>q.game===game);
    const done = quests.filter(q=>completedIds.has(q.id)).length;
    return { game, done, total:quests.length, pct: quests.length ? Math.round((done/quests.length)*100) : 0 };
  }).sort((a,b)=>b.pct-a.pct),[completedIds]);

  const totalDone = [...completedIds].length;

  return (
    <div className="flex flex-col gap-6">
      <StatsStrip points={points} questsDone={totalDone} streak={streak} achievements={achievementsLabel}/>
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{totalDone} of {QUESTS.length} quests completed</span>
      </div>
      <PointsGuide/>
      <div className="flex flex-col gap-2">
        {rows.map(r=>{
          const meta = GAMES[r.game];
          return (
            <button key={r.game} onClick={()=>onGoTo("browse",{game:r.game})}
              className="flex items-center gap-3 bg-card border border-border rounded-lg p-3 text-left hover:border-white/15 transition-colors">
              <div className="w-[42px] h-[56px] rounded-md overflow-hidden shrink-0 flex items-end justify-center" style={{backgroundColor:"#1a1a24"}}>
                {meta?.cover ? <img src={meta.cover} alt="" className="w-full h-full object-cover object-top"/> : <span className="pb-1 text-[9px] font-semibold text-muted-foreground">{meta?.abbr}</span>}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground truncate" style={{fontFamily:"'Spectral',serif"}}>{r.game}</span>
                  <span className="text-[11px] text-emerald-400 font-semibold shrink-0 tabular-nums">{r.pct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--card-2)] mt-1.5 overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-400" style={{width:`${r.pct}%`}}/>
                </div>
                <span className="text-[10px] text-muted-foreground mt-1 block">{r.done} of {r.total} complete</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Settings Tab ─────────────────────────────────────────────────────────────

function SettingsRow({ label, hint, children }: { label:string; hint?:React.ReactNode; children:React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <div className="text-sm text-foreground font-medium">{label}</div>
        {hint && <div className="text-xs text-muted-foreground mt-0.5">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SettingsSection({ title, children }: { title:string; children:React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-1">{title}</span>
      <div className="rounded-lg border border-border bg-card px-4 divide-y divide-[var(--hairline)]">{children}</div>
    </div>
  );
}

function SettingsTab({
  hideSpoilers, setHideSpoilers, autoplayVideo, setAutoplayVideo,
  defaultDifficulty, setDefaultDifficulty, onResetProgress,
  canInstall, onInstall, theme, setTheme, offlineState, onDownloadOffline, userState, setUserState,
}: {
  hideSpoilers:boolean; setHideSpoilers:(v:boolean)=>void;
  autoplayVideo:boolean; setAutoplayVideo:(v:boolean)=>void;
  defaultDifficulty:DiffFilter; setDefaultDifficulty:(v:DiffFilter)=>void;
  onResetProgress:()=>void;
  canInstall:boolean; onInstall:()=>void;
  theme:"dark"|"light"; setTheme:(v:"dark"|"light")=>void;
  offlineState:"idle"|"saving"|"saved"; onDownloadOffline:()=>void;
  userState:UserState; setUserState:(s:UserState)=>void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [backupMsg,setBackupMsg] = useState("");
  const downloadBackup = ()=>{
    const url = URL.createObjectURL(new Blob([backupJson(userState)], { type:"application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = `rpg-quest-guide-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url), 10_000);
  };
  const restoreBackup = async (file?:File)=>{
    if(!file) return;
    try {
      const next = mergeBackup(userState, await file.text());
      const added = Object.keys(next.completed).length - Object.keys(userState.completed).length;
      setUserState(next);
      setBackupMsg(`✓ Backup restored: ${added} completed quest${added!==1?"s":""} added.`);
    } catch { setBackupMsg("That file isn't an RPG Quest Guide backup. Nothing was changed."); }
  };
  return (
    <div className="flex flex-col gap-6 max-w-lg">
      <SettingsSection title="Reading">
        <SettingsRow label="Hide spoilers by default" hint="Blur walkthrough steps until you choose to reveal them.">
          <Switch checked={hideSpoilers} onCheckedChange={setHideSpoilers} aria-label="Hide spoilers by default"/>
        </SettingsRow>
        <SettingsRow label="Autoplay walkthrough video" hint="Start playing the embedded video as soon as a quest opens.">
          <Switch checked={autoplayVideo} onCheckedChange={setAutoplayVideo} aria-label="Autoplay walkthrough video"/>
        </SettingsRow>
        <SettingsRow label="Default difficulty filter" hint="Applied each time you open the Library; you can still pick a different filter.">
          <select value={defaultDifficulty} aria-label="Default difficulty filter" onChange={e=>setDefaultDifficulty(e.target.value as DiffFilter)} className="bg-secondary border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary/50 transition-colors">
            {(["All","Low","Medium","High"] as DiffFilter[]).map(d=><option key={d} value={d}>{d}</option>)}
          </select>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Appearance">
        <SettingsRow label="Theme" hint="Switch between the dark and light palette.">
          <div role="group" aria-label="Theme" className="flex rounded-lg border border-border overflow-hidden">
            {(["dark","light"] as const).map(t=>(
              <button key={t} onClick={()=>setTheme(t)} aria-pressed={theme===t}
                className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors ${theme===t?"bg-primary text-primary-foreground":"bg-secondary text-muted-foreground hover:text-foreground"}`}>{t}</button>
            ))}
          </div>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Offline & data">
        {canInstall && (
          <SettingsRow label="Install app" hint="Add RPG Quest Guide to your home screen for quick, full-screen access.">
            <button onClick={onInstall} className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/85 transition-colors">Install</button>
          </SettingsRow>
        )}
        <SettingsRow label="Download for offline" hint="Save the app and all quest data on this device so it opens without a connection.">
          <button onClick={onDownloadOffline} disabled={offlineState!=="idle"}
            className="px-3 py-1.5 rounded-lg bg-secondary border border-border text-xs font-medium text-foreground hover:border-primary/50 transition-colors disabled:opacity-70">
            {offlineState==="saving" ? "Saving…" : offlineState==="saved" ? "✓ Saved" : "Download"}
          </button>
        </SettingsRow>
        <SettingsRow label="Back up progress" hint="Your progress is only stored in this browser. Save a copy to keep it safe or move it to another device.">
          <button onClick={downloadBackup} className="px-3 py-1.5 rounded-lg bg-secondary border border-border text-xs font-medium text-foreground hover:border-primary/50 transition-colors">Save file</button>
        </SettingsRow>
        <SettingsRow label="Restore progress" hint={<>Adds a backup file to the progress on this device. Nothing here is removed.<span role="status" className="block text-foreground">{backupMsg}</span></>}>
          <input ref={fileRef} type="file" accept=".json,application/json" aria-label="Backup file" className="hidden" onChange={e=>{ restoreBackup(e.target.files?.[0]); e.target.value=""; }}/>
          <button onClick={()=>fileRef.current?.click()} className="px-3 py-1.5 rounded-lg bg-secondary border border-border text-xs font-medium text-foreground hover:border-primary/50 transition-colors whitespace-nowrap">Choose file</button>
        </SettingsRow>
        <SettingsRow label="Reset all progress" hint="Clears every completed quest and step checklist on this device. This can't be undone.">
          <button onClick={()=>{ if(confirm("Reset all quest and step progress? This can't be undone.")) onResetProgress(); }} className="px-3 py-1.5 rounded-lg border border-destructive/40 text-destructive text-xs font-medium hover:bg-destructive/10 transition-colors">Reset</button>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Feedback">
        <SettingsRow label="Report a problem or share an idea" hint="Opens GitHub. You need a free account to post, and reports are public. To report a quest, use the link on its page.">
          <ReportLink className="inline-block px-3 py-1.5 rounded-lg bg-secondary border border-border font-medium text-foreground whitespace-nowrap"/>
        </SettingsRow>
      </SettingsSection>
    </div>
  );
}

// ─── Filters Popover ──────────────────────────────────────────────────────────

function FiltersPopover({ activeFilters, onReset, resultCount, children }: { activeFilters:number; onReset:()=>void; resultCount:number; children:React.ReactNode }) {
  const [open,setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!open) return;
    const onClick = (e:MouseEvent) => { if(ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e:KeyboardEvent) => { if(e.key==="Escape") setOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return ()=>{ document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  },[open]);
  const resetBtn = (
    <button onClick={onReset} className="text-[10px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 self-start sm:self-end">
      ↺ Reset{activeFilters>0&&<span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary text-primary-foreground text-[9px] font-bold ml-1">{activeFilters}</span>}
    </button>
  );
  return (
    <div ref={ref} className="relative">
      <button onClick={()=>setOpen(o=>!o)} className="flex items-center gap-1.5 bg-secondary border border-border rounded-lg px-3 py-2.5 text-xs text-foreground hover:border-white/20 transition-colors">
        Filters
        {activeFilters>0 && <span className="inline-flex items-center justify-center min-w-[17px] h-[17px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">{activeFilters}</span>}
      </button>
      {open && (
        <>
          {/* Mobile: bottom sheet with grabber + sticky apply button */}
          <div className="sm:hidden fixed inset-0 z-40 bg-black/50" onClick={()=>setOpen(false)}/>
          <div className="sm:hidden fixed bottom-0 inset-x-0 z-50 rounded-t-2xl border-t border-border bg-card flex flex-col max-h-[80vh]">
            <div className="flex justify-center pt-2.5 pb-1"><div className="w-9 h-1 rounded-full bg-white/15"/></div>
            <div className="px-4 pb-3 flex flex-col gap-3 overflow-y-auto">
              {children}
              {resetBtn}
            </div>
            <div className="p-3 border-t border-border" style={{paddingBottom:"calc(0.75rem + env(safe-area-inset-bottom))"}}>
              <button onClick={()=>setOpen(false)} className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
                Show {resultCount} quest{resultCount!==1?"s":""}
              </button>
            </div>
          </div>

          {/* Desktop: dropdown popover */}
          <div className="hidden sm:flex absolute z-30 top-full mt-2 left-0 w-[calc(100vw-3rem)] max-w-sm rounded-lg border border-border bg-card p-4 flex-col gap-3 shadow-xl">
            {children}
            {resetBtn}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Chat Widget ──────────────────────────────────────────────────────────────

// Example prompts shown in the "what can I ask?" help panel — clicking one sends it.
const CHAT_EXAMPLES=[
  "How do I finish Ranni's questline?",
  "Show me hard Elden Ring quests",
  "How many Witcher 3 quests are there?",
  "Recommend some short Cyberpunk quests",
];

// F11 — first-visit welcome sheet: what the site does, plus Add to Home Screen
// where the browser supports it.
function WelcomeSheet({ onDismiss, onBrowse, canInstall, onInstall }:{ onDismiss:()=>void; onBrowse:()=>void; canInstall:boolean; onInstall:()=>void }){
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onDismiss}/>
      <div className="relative w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl border border-border bg-card p-5 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0" style={{ background:"#241c0d", color:"#e6b45a" }} aria-hidden>⚔</div>
          <div>
            <h2 className="text-lg font-bold text-text-hi" style={{ fontFamily:"'Spectral',serif" }}>Welcome, adventurer</h2>
            <p className="text-xs text-muted-foreground">Find a quest, follow its steps and tick it off. Your progress stays in this browser, and you can back it up in Settings.</p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button onClick={onBrowse} className="w-full py-2.5 rounded-lg text-sm font-semibold bg-primary text-primary-foreground" style={{ fontFamily:"'Spectral',serif" }}>
            Browse quests
          </button>
          {canInstall && (
            <button onClick={()=>{ onInstall(); onDismiss(); }} className="w-full py-2.5 rounded-lg text-sm font-medium border border-border text-foreground">
              Add to Home Screen
            </button>
          )}
          <button onClick={onDismiss} className="w-full py-2 text-xs text-muted-foreground">Not now</button>
        </div>
      </div>
    </div>
  );
}

function ChatWidget({ onOpenQuest }:{ onOpenQuest:(id:number)=>void }) {
  const [open,setOpen]=useState(false);
  const [showHelp,setShowHelp]=useState(false);
  const [input,setInput]=useState("");
  const [msgs,setMsgs]=useState<ChatMsg[]>([{role:"assistant",content:"Greetings, adventurer. Ask me anything about quests, strategies, or walkthroughs."}]);
  const bottomRef=useRef<HTMLDivElement>(null);
  // Conversational context (last quest/game) so follow-ups like "what's its
  // reward?" resolve against what was just discussed. Held in a ref — it drives
  // the next reply, not rendering, so it shouldn't trigger a re-render.
  const ctxRef=useRef<ChatContext>({});
  useEffect(()=>{if(open&&!showHelp)bottomRef.current?.scrollIntoView({behavior:"smooth"});},[msgs,open,showHelp]);
  // Answers draw on tips/rewards/steps, so make sure the quest details are in.
  const send=async(text?:string)=>{ const q=(text??input).trim(); if(!q)return; await loadQuestDetails().catch(()=>{}); const reply=answerQuestion(q,ctxRef.current); ctxRef.current=reply.context; setMsgs(p=>[...p,{role:"user",content:q},{role:"assistant",content:reply.content,quest:reply.quest}]); setInput(""); setShowHelp(false); };
  // A quest detail opens as a full-screen sheet on mobile; Radix scroll-locks
  // the body while any modal is open. Hide the chat button on mobile then so it
  // doesn't sit over the detail.
  const [modalOpen,setModalOpen]=useState(false);
  useEffect(()=>{
    const check=()=>setModalOpen(document.body.hasAttribute("data-scroll-locked"));
    check();
    const obs=new MutationObserver(check);
    obs.observe(document.body,{attributes:true,attributeFilter:["data-scroll-locked"]});
    return ()=>obs.disconnect();
  },[]);
  return (
    /* Phones: the button sits in the header, so it never covers the page, and
       the chat opens below it. From sm up it floats bottom-right. */
    <div className={`fixed right-4 sm:right-6 z-40 flex-col-reverse sm:flex-col items-end gap-3 top-2 sm:top-auto sm:bottom-6 ${modalOpen?"hidden sm:flex":"flex"}`}>
      {open&&(
        <div className="w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-border bg-card flex flex-col overflow-hidden" style={{maxHeight:"min(440px, calc(100dvh - 9rem))",boxShadow:"0 0 0 1px rgba(197,147,58,.15),0 24px 48px rgba(0,0,0,.75)"}}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-secondary">
            <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-primary animate-pulse"/><span className="text-sm font-semibold" style={{fontFamily:"'Spectral',serif"}}>Quest Assistant</span></div>
            <div className="flex items-center gap-1">
              <button onClick={()=>setShowHelp(h=>!h)} aria-label="What can I ask?" aria-pressed={showHelp} className={`transition-colors ${showHelp?"text-primary":"text-muted-foreground hover:text-foreground"}`}><Info size={15}/></button>
              <button onClick={()=>setOpen(false)} aria-label="Close chat" className="text-muted-foreground hover:text-foreground"><X size={16}/></button>
            </div>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col gap-3" style={{scrollbarWidth:"none"}}>
            {showHelp ? (
              <div className="text-xs leading-relaxed text-muted-foreground">
                <p className="text-foreground font-medium mb-2">What I can help with</p>
                <ul className="flex flex-col gap-1.5 mb-3">
                  <li>• <span className="text-foreground">Look up a quest</span> — get its summary, tip, reward and walkthrough video</li>
                  <li>• <span className="text-foreground">Browse by game &amp; difficulty</span> — e.g. hard or short quests in a game</li>
                  <li>• <span className="text-foreground">Ask for counts</span> — how many quests a game has</li>
                </ul>
                <p className="mb-2">Try one:</p>
                <div className="flex flex-wrap gap-1.5">
                  {CHAT_EXAMPLES.map(ex=>(
                    <button key={ex} onClick={()=>send(ex)} className="rounded-full border border-border bg-background px-2.5 py-1 text-[11px] text-foreground hover:border-primary/50 hover:text-primary transition-colors">{ex}</button>
                  ))}
                </div>
                <p className="mt-3 text-[10px]">Answers come from this site's quest library — it's not open-ended chat.</p>
              </div>
            ) : (
              <>
                {msgs.map((m,i)=>(
                  <div key={i} className={`flex ${m.role==="user"?"justify-end":"justify-start"}`}>
                    <div className="max-w-[85%] px-3 py-2 text-xs leading-relaxed whitespace-pre-line flex flex-col gap-2" style={m.role==="user" ? { background:"#241c0d", color:"#f3ede1", borderRadius:"11px 11px 3px 11px" } : { background:"#16171d", color:"#cbc9c3", borderRadius:"11px 11px 11px 3px" }}>
                      <span>{m.content}</span>
                      {m.quest&&(
                        <button onClick={()=>{ onOpenQuest(m.quest!.id); setOpen(false); }} className="self-start inline-flex items-center gap-1 font-semibold rounded-md px-2 py-1" style={{ background:"#241c0d", color:"#e6b45a" }}>
                          Open quest <span aria-hidden>↗</span>
                        </button>
                      )}
                      {m.quest?.video&&(
                        <a href={m.quest.video} target="_blank" rel="noreferrer" className="self-start inline-flex items-center gap-1 font-medium text-red-400 hover:underline">
                          <Youtube size={13}/> Watch walkthrough
                        </a>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={bottomRef}/>
              </>
            )}
          </div>
          <div className="border-t border-border p-3 flex gap-2">
            <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Ask about a quest…" className="flex-1 min-w-0 bg-secondary border border-border rounded-lg px-3 py-2 text-base sm:text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/50 transition-colors"/>
            <button onClick={()=>send()} aria-label="Send message" className="bg-primary hover:bg-primary/80 text-primary-foreground rounded-lg px-3 py-2 transition-colors"><Send size={14}/></button>
          </div>
        </div>
      )}
      <button onClick={()=>setOpen(!open)} aria-label={open?"Close quest assistant chat":"Open quest assistant chat"} className="w-10 h-10 sm:w-[54px] sm:h-[54px] rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105" style={{ background:"#c5933a", color:"#171208", boxShadow:"0 8px 24px rgba(197,147,58,.4)" }}>
        {open?<X size={22}/>:<span className="text-2xl leading-none" aria-hidden>✦</span>}
      </button>
    </div>
  );
}

// ─── Mobile Tab Bar ───────────────────────────────────────────────────────────

function MobileTabBar({ tabs, tab, setTab }: { tabs:{id:Tab;icon:React.ReactNode;label:string;badge?:number}[]; tab:Tab; setTab:(t:Tab)=>void }) {
  return (
    <nav className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur-md flex items-stretch" style={{ paddingBottom:"env(safe-area-inset-bottom)" }}>
      {tabs.map(t=>(
        <button key={t.id} onClick={()=>setTab(t.id)} className={`relative flex-1 flex flex-col items-center justify-center gap-1 py-3.5 text-[11px] font-medium transition-colors ${tab===t.id?"text-primary":"text-muted-foreground"}`}>
          <span className="[&>svg]:w-[18px] [&>svg]:h-[18px]">{t.icon}</span>
          <span>{t.label}</span>
          {t.badge!==undefined&&(
            <span className="absolute top-1 right-[22%] min-w-[18px] h-[18px] px-0.5 rounded-full bg-primary text-primary-foreground text-[8px] font-bold flex items-center justify-center border-2 border-background">
              {t.badge}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}

// ─── Quest grid with auto-load sentinel ──────────────────────────────────────

function QuestGrid({ filtered, visibleCount, setVisibleCount, savedIds, toggleSave, completedIds, completedAt, toggleComplete, selectedGame }: {
  filtered: Quest[]; visibleCount: number; setVisibleCount: React.Dispatch<React.SetStateAction<number>>;
  savedIds: Set<number>; toggleSave: (id:number)=>void; completedIds: Set<number>; completedAt: Record<number,string>; toggleComplete: (id:number)=>void; selectedGame: string;
}) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  // The sentinel unmounts whenever every result fits in one batch (e.g. a
  // narrow search) and remounts as a new element when the list widens again,
  // so re-attach the observer each time it reappears.
  const hasMore = visibleCount<filtered.length;
  useEffect(()=>{
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(entries=>{ if(entries[0].isIntersecting) setVisibleCount(v=>v+36); },{rootMargin:"200px"});
    obs.observe(el);
    return ()=>obs.disconnect();
  },[setVisibleCount,hasMore]);
  return (
    <>
      <div className="flex flex-col gap-3">
        {filtered.slice(0,visibleCount).map(q=><QuestCard key={q.id} quest={q} saved={savedIds.has(q.id)} onSave={toggleSave} completed={completedIds.has(q.id)} completedAt={completedAt[q.id]} onComplete={toggleComplete} showGameLabel={selectedGame==="All"}/>)}
      </div>
      {hasMore && <div ref={sentinelRef} className="h-8"/>}
    </>
  );
}

// ─── Game page (F2 achievements · F3 chapters · overview · quests) ────────────

// Progress numbers for one game, reused by the header, overview and chapters.
function gameProgress(game:string, completedIds:Set<number>){
  const quests = QUESTS.filter(q=>q.game===game);
  const done = quests.filter(q=>completedIds.has(q.id)).length;
  const pct = quests.length ? Math.round((done/quests.length)*100) : 0;
  const achs = ACHIEVEMENTS[game] ?? [];
  const earned = achs.filter(a=>achievementMet(a,game,completedIds)).length;
  return { quests, done, total:quests.length, pct, achs, earned };
}

// F3 — per-chapter progress with numbered nodes + an overall rollup header.
function ChaptersPanel({ game, completedIds }:{ game:string; completedIds:Set<number> }){
  const meta = GAMES[game];
  const rows = (meta?.chapters ?? []).map(c=>{
    const done = c.questIds.filter(id=>completedIds.has(id)).length;
    const pct = c.questIds.length ? Math.round((done/c.questIds.length)*100) : 0;
    return { ...c, done, total:c.questIds.length, pct };
  });
  const totalDone = rows.reduce((s,r)=>s+r.done,0);
  const totalQ = rows.reduce((s,r)=>s+r.total,0);
  const overall = totalQ ? Math.round((totalDone/totalQ)*100) : 0;
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Overall progress</span>
          <span className="text-sm font-bold" style={{ color:"#e6b45a" }}>{overall}%</span>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ background:"#1c1d24" }}>
          <div className="h-full rounded-full" style={{ width:`${overall}%`, background:"linear-gradient(90deg,#c5933a,#e6b45a)" }}/>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {rows.map((r,i)=>{
          const state = r.pct>=100 ? "done" : r.done>0 ? "active" : "locked";
          const node = state==="done" ? { background:"#6bbf8a", color:"#0c1710" }
            : state==="active" ? { background:"#241c0d", color:"#e6b45a" }
            : { background:"#16171d", color:"#5b5d68", border:"1px solid #262730" };
          return (
            <div key={r.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
              <div className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold" style={node}>
                {state==="done" ? <Check size={15}/> : i+1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-sm font-semibold text-foreground truncate" style={{ fontFamily:"'Spectral',serif" }}>{r.name}</span>
                  <span className="text-[11px] shrink-0 tabular-nums" style={{ color:r.pct>=100?"#6bbf8a":"#8a8a92" }}>{r.done}/{r.total}</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background:"#1c1d24" }}>
                  <div className="h-full rounded-full" style={{ width:`${r.pct}%`, background:"linear-gradient(90deg,#c5933a,#e6b45a)" }}/>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// F2 — achievement rows, locked (dim + lock) vs unlocked (gold ring + Earned date).
function AchievementsPanel({ game, completedIds, achievementsAt }:{ game:string; completedIds:Set<number>; achievementsAt:Record<string,string> }){
  const list = ACHIEVEMENTS[game] ?? [];
  return (
    <div className="flex flex-col gap-2">
      {list.map(a=>{
        const unlocked = achievementMet(a,game,completedIds);
        return (
          <div key={a.id} className="flex items-center gap-3 rounded-xl border bg-card p-3" style={{ opacity:unlocked?1:0.5, borderColor:unlocked?"#c5933a":"var(--border)" }}>
            <div className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center" style={unlocked ? { background:"radial-gradient(circle at 30% 30%,#3a2c0f,#171208)", color:"#e6b45a" } : { background:"#16171d", border:"1px solid #262730", color:"#5b5d68" }}>
              {unlocked ? <Star size={16} fill="#e6b45a"/> : <Lock size={14}/>}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-foreground truncate" style={{ fontFamily:"'Spectral',serif" }}>{a.name}</div>
              <div className="text-[11px] text-muted-foreground truncate">{a.desc}</div>
            </div>
            <div className="shrink-0 text-[10px] font-semibold text-right">
              {unlocked
                ? <span style={{ color:"#c5933a" }}>{achievementsAt[a.id]?`Earned ${fmtDate(achievementsAt[a.id])}`:"Earned"}</span>
                : <span style={{ color:"#5b5d68" }}>Locked</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Overview — stat tiles + a reverse-chron activity timeline (F12) for this game.
function GameOverview({ game, completedIds, completedAt, achievementsAt }:{ game:string; completedIds:Set<number>; completedAt:Record<number,string>; achievementsAt:Record<string,string> }){
  const p = gameProgress(game, completedIds);
  const tiles = [
    { label:"Complete", value:`${p.pct}%`, color:"#6bbf8a" },
    { label:"Quests", value:`${p.done}/${p.total}`, color:"#e6b45a" },
    { label:"Achievements", value:`${p.earned}/${p.achs.length}`, color:"#c5933a" },
  ];
  const feed = p.quests
    .filter(q=>completedAt[q.id])
    .map(q=>({ id:q.id, title:q.title, at:completedAt[q.id] }))
    .sort((a,b)=>b.at.localeCompare(a.at))
    .slice(0,12);
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-3 gap-2">
        {tiles.map(t=>(
          <div key={t.label} className="rounded-xl border border-border bg-card px-0.5 py-3 sm:p-3 text-center">
            <div className="text-xl font-bold" style={{ fontFamily:"'Spectral',serif", color:t.color }}>{t.value}</div>
            <div className="text-[10px] font-bold uppercase tracking-normal sm:tracking-widest text-muted-foreground mt-0.5">{t.label}</div>
          </div>
        ))}
      </div>
      <div>
        <SectionEyebrow icon={<Clock size={13} className="text-primary"/>}>Recent activity</SectionEyebrow>
        {feed.length===0
          ? <p className="text-xs text-muted-foreground mt-3">No completed quests yet — mark one done to start your timeline.</p>
          : (
            <ol className="flex flex-col gap-2.5 mt-3 list-none">
              {feed.map(f=>(
                <li key={f.id} className="flex items-center gap-2.5">
                  <span className="shrink-0" style={{ color:"#c5933a" }} aria-hidden>✓</span>
                  <span className="text-xs text-foreground flex-1 min-w-0 truncate">{f.title}</span>
                  <span className="text-[11px] shrink-0" style={{ color:"#8a8a92" }}>{fmtDate(f.at)}</span>
                </li>
              ))}
            </ol>
          )}
      </div>
    </div>
  );
}

type GameTab = "overview"|"chapters"|"achievements"|"quests";
function GamePage({ game, onClose, savedIds, onSave, completedIds, completedAt, onComplete, achievementsAt,
  savedGames, onToggleSavedGame, games, onSetFinished, wishlist, onToggleWishlist }:{
  game:string; onClose:()=>void; savedIds:Set<number>; onSave:(id:number)=>void; completedIds:Set<number>;
  completedAt:Record<number,string>; onComplete:(id:number)=>void; achievementsAt:Record<string,string>;
  savedGames:string[]; onToggleSavedGame:(g:string)=>void; games:Record<string,{startedAt?:string;finishedAt?:string}>;
  onSetFinished:(g:string,v:boolean)=>void; wishlist:string[]; onToggleWishlist:(g:string)=>void;
}){
  const meta = GAMES[game];
  const p = gameProgress(game, completedIds);
  const [gtab, setGtab] = useState<GameTab>("overview");
  const savedGame = savedGames.includes(game);
  const finished = !!games[game]?.finishedAt;
  const canFinish = canFinishGame(game, completedAt);
  const toFinish = Math.ceil(p.total*FINISH_MIN_SHARE) - p.done;
  const finishHint = `Complete ${toFinish} more quest${toFinish===1?"":"s"} to mark it finished (half of ${p.total}).`;
  const wished = wishlist.includes(game);
  const tabs:{id:GameTab;label:React.ReactNode}[] = [
    { id:"overview", label:"Overview" },
    { id:"chapters", label:chapterTerm(game,true) },
    { id:"achievements", label:<>Achievements <span className="text-muted-foreground">{p.earned}/{p.achs.length}</span></> },
    { id:"quests", label:<>Quests <span className="text-muted-foreground">{p.total}</span></> },
  ];
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      {/* Cover header */}
      <div className="relative rounded-2xl overflow-hidden border border-border" style={{ minHeight:150 }}>
        {meta?.cover && <img src={meta.cover} alt="" onError={retryCover} className="absolute inset-0 w-full h-full object-cover object-center opacity-40"/>}
        <div className="absolute inset-0" style={{ background:"linear-gradient(to top,var(--card) 10%,rgba(11,12,16,.4))" }}/>
        <div className="relative p-4 sm:p-5 flex flex-col justify-between h-full gap-4" style={{ minHeight:150 }}>
          <button onClick={onClose} className="self-start inline-flex items-center gap-1.5 text-xs text-foreground/90 bg-black/40 backdrop-blur rounded-lg px-2.5 py-1.5 hover:bg-black/60 transition-colors">
            <ArrowLeft size={13}/> Library
          </button>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest mb-1" style={{ color:meta?.accent ?? "#c5933a" }}>{meta?.abbr}</div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text-hi" style={{ fontFamily:"'Spectral',serif" }}>{game}</h1>
            <div className="flex items-center gap-3 mt-2 text-[11px] text-muted-foreground">
              <span>{p.total} quests</span><span>·</span>
              <span style={{ color:"#6bbf8a" }}>{p.pct}% complete</span><span>·</span>
              <span style={{ color:"#c5933a" }}>{p.earned}/{p.achs.length} achievements</span>
            </div>
            {/* F6 finished ribbon / F9 save / F10 wishlist */}
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              {finished && <span className="text-[11px] font-bold px-2 py-1 rounded" style={{ background:"#6bbf8a", color:"#0c1710" }}>✓ FINISHED</span>}
              <button onClick={()=>onSetFinished(game,!finished)} disabled={!finished&&!canFinish} title={!finished&&!canFinish?finishHint:undefined} className="inline-flex items-center gap-1.5 text-[11px] font-semibold rounded-lg px-2.5 py-1.5 border transition-colors disabled:opacity-50 disabled:cursor-not-allowed" style={finished?{borderColor:"#6bbf8a4d",color:"#6bbf8a"}:{background:"#6bbf8a",color:"#0c1710",borderColor:"transparent"}}>
                <Trophy size={12}/> {finished?"Finished":"Mark finished"}
              </button>
              {!finished && !canFinish && <span className="text-[11px] text-muted-foreground w-full sm:w-auto">{finishHint}</span>}
              <button onClick={()=>onToggleSavedGame(game)} className={`inline-flex items-center gap-1.5 text-[11px] font-semibold rounded-lg px-2.5 py-1.5 border transition-colors ${savedGame?"text-primary border-primary/40 bg-primary/10":"border-border text-muted-foreground hover:text-foreground"}`}>
                {savedGame?<BookmarkCheck size={12}/>:<Bookmark size={12}/>} {savedGame?"Saved":"Save game"}
              </button>
              <button onClick={()=>onToggleWishlist(game)} className={`inline-flex items-center gap-1.5 text-[11px] font-semibold rounded-lg px-2.5 py-1.5 border transition-colors ${wished?"text-primary border-primary/40 bg-primary/10":"border-border text-muted-foreground hover:text-foreground"}`}>
                <Star size={12}/> {wished?"On wishlist":"Plan to play"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] border-b border-border">
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>setGtab(t.id)} className={`shrink-0 px-3.5 py-2 text-sm font-medium rounded-t-lg border-b-2 -mb-px transition-colors ${gtab===t.id?"border-primary text-primary":"border-transparent text-muted-foreground hover:text-foreground"}`} style={gtab===t.id?{fontFamily:"'Spectral',serif"}:undefined}>
            {t.label}
          </button>
        ))}
      </div>

      {gtab==="overview" && <GameOverview game={game} completedIds={completedIds} completedAt={completedAt} achievementsAt={achievementsAt}/>}
      {gtab==="chapters" && <ChaptersPanel game={game} completedIds={completedIds}/>}
      {gtab==="achievements" && <AchievementsPanel game={game} completedIds={completedIds} achievementsAt={achievementsAt}/>}
      {gtab==="quests" && (
        <div className="flex flex-col gap-2">
          {p.quests.map(q=><QuestCard key={q.id} quest={q} saved={savedIds.has(q.id)} onSave={onSave} completed={completedIds.has(q.id)} completedAt={completedAt[q.id]} onComplete={onComplete}/>)}
        </div>
      )}
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  // The tab and any open game page live in the URL (?tab=…&page=…) so a reload
  // stays put and Back/Forward step between them; see the URL sync below.
  const [tab,         setTabState]    = useState<Tab>(tabFromUrl);
  // Filters are shareable via URL query string (survives refresh, can be sent
  // to someone else); the URL takes precedence over the last-used-locally
  // fallback so a returning visitor still lands back where they left off.
  const urlParams = new URLSearchParams(window.location.search);
  // URL and stored values are untrusted (hand-edited links, renamed games), and
  // they're persisted below — so keep only the first one that's a real option,
  // or a single bad link would empty the Library on every later visit.
  const firstValid = <T extends string>(allowed:readonly string[], ...vals:(string|null)[]) =>
    (vals.find(v=>v!=null && allowed.includes(v)) ?? "All") as T;
  const [selectedGame,setSelectedGame]= useState(()=>firstValid<string>(["All",...Object.keys(GAMES)], urlParams.get("game"), localStorage.getItem("lastGame")));
  const [typeFilter,  setTypeFilter]  = useState<TypeFilter>(()=>firstValid<TypeFilter>(["All","main","side","optional"], urlParams.get("type"), localStorage.getItem("lastType")));
  // A chosen default difficulty (Settings) applies on every visit; a link's own
  // difficulty still wins, and with no default the last-used filter is kept.
  const storedDefaultDiff = localStorage.getItem("defaultDifficulty");
  const [diffFilter,  setDiffFilter]  = useState<DiffFilter>(()=>firstValid<DiffFilter>(["All","Low","Medium","High"], urlParams.get("diff"), storedDefaultDiff==="All"?null:storedDefaultDiff, localStorage.getItem("lastDiff")));
  const [lenFilter,   setLenFilter]   = useState<LenFilter>(()=>firstValid<LenFilter>(["All","short","medium","long"], urlParams.get("len"), localStorage.getItem("lastLen")));
  const [videoFilter, setVideoFilter] = useState<VideoFilter>(()=>firstValid<VideoFilter>(["All","Video Only","No Video"], urlParams.get("video"), localStorage.getItem("lastVideo")));
  const [notStartedOnly, setNotStartedOnly] = useState(()=>urlParams.get("notStarted")==="1");
  const [missableOnly,   setMissableOnly]   = useState(()=>urlParams.get("missable")==="1");
  const [catFilter,   setCatFilter]   = useState<string>(()=>urlParams.get("cat") ?? "All");
  // Chapter/act filter — options come from the selected game's own chapters.
  const [chapterFilter,setChapterFilter]= useState<string>(()=>urlParams.get("chapter") ?? "All");
  const [regionFilter,setRegionFilter]= useState<string>(()=>urlParams.get("region") ?? "All");
  const [sort,        setSort]        = useState<SortOption>("default");
  const [search,      setSearch]      = useState(()=>urlParams.get("q") ?? "");
  // All progress (saved/completed/steps/games/points/streak) lives in one
  // persisted store — see userState.ts. Derived Sets keep the child components'
  // existing prop shapes unchanged.
  const {
    savedIds, completedIds, completedAt, completedSteps, achievementsAt,
    savedGames, games, wishlist, wishlistDates, points, streak, welcomeDismissed,
    state: userState, setState: setUserState,
    toggleSave, toggleComplete, toggleStep, resetProgress,
    toggleSavedGame, setGameFinished, toggleWishlist, moveWishlist, setWishlistDate, dismissWelcome,
  } = useUserState();
  // F7 — achievement totals for the stats strip.
  const totalAchievements = useMemo(()=>Object.values(ACHIEVEMENTS).reduce((s,l)=>s+l.length,0),[]);
  const achievementsLabel = `${Object.keys(achievementsAt).length}/${totalAchievements}`;
  // A selected game opens a full game page (overview/chapters/achievements/quests).
  const [openGame, setOpenGameState] = useState<string|null>(gamePageFromUrl);
  // User navigation (vs. a filter tweak or Back/Forward) — the next URL sync
  // pushes a history entry instead of replacing the current one.
  const navPending = useRef(false);
  const setOpenGame = (g:string|null)=>{ if(g!==openGame) navPending.current = true; setOpenGameState(g); };
  // Picking a tab — including the one you're on — also closes an open game page.
  const setTab = (t:Tab)=>{ if(t!==tab||openGame) navPending.current = true; setTabState(t); setOpenGameState(null); };
  useEffect(()=>{
    const onPop = ()=>{ setTabState(tabFromUrl()); setOpenGameState(gamePageFromUrl()); setOpenQuestId(questFromUrl()); closingQuest.current = false; };
    window.addEventListener("popstate", onPop);
    return ()=>window.removeEventListener("popstate", onPop);
  },[]);
  // F8 — a chat answer can deep-link to a quest, opening its detail dialog here.
  // The open quest is in the URL too (?quest=…), so it can be linked to and Back
  // closes it.
  const [openQuestId, setOpenQuestId] = useState<number|null>(questFromUrl);
  const openQuest = openQuestId!=null ? QUESTS.find(q=>q.id===openQuestId) ?? null : null;
  const questTriggerRef = useRef<HTMLElement|null>(null);
  const openQuestDialog = useCallback((id:number, trigger?:HTMLElement|null)=>{ questTriggerRef.current = trigger ?? null; navPending.current = true; setOpenQuestId(id); },[]);
  // Moving to another quest inside the dialog reuses its history entry, so Back
  // and Close still return to the view the first quest was opened from.
  const upNext = useMemo(()=>openQuest ? questsAfter(openQuest, completedIds) : [],[openQuest,completedIds]);
  // Closing a quest opened in the app steps back to the view it was opened from,
  // so Back doesn't reopen it. One opened from a link has no such view: just close.
  const closingQuest = useRef(false);
  const closeQuest = ()=>{
    if(!window.history.state?.questOpened){ setOpenQuestId(null); return; }
    if(closingQuest.current) return;
    closingQuest.current = true;
    window.history.back();
  };
  useEffect(()=>{ document.title = openQuest ? `${openQuest.title} – ${openQuest.game} | RPG Quest Guide` : "RPG Quest Guide"; },[openQuest]);
  // Reading setting: spoilers are blurred by default until revealed per-quest.
  const [hideSpoilers,setHideSpoilers]= useState<boolean>(()=>{
    try { return JSON.parse(localStorage.getItem("hideSpoilers") ?? "true"); }
    catch { return true; }
  });
  const [autoplayVideo,setAutoplayVideo]= useState<boolean>(()=>{
    try { return JSON.parse(localStorage.getItem("autoplayVideo") ?? "false"); }
    catch { return false; }
  });
  const [defaultDifficulty,setDefaultDifficulty]= useState<DiffFilter>(()=>(localStorage.getItem("defaultDifficulty") as DiffFilter) ?? "All");
  // Appearance setting: dark by default; light applies the `light` palette class.
  const [theme,setTheme]= useState<"dark"|"light">(()=>(localStorage.getItem("theme") as "dark"|"light") ?? "dark");

  useEffect(()=>{ localStorage.setItem("hideSpoilers", JSON.stringify(hideSpoilers)); },[hideSpoilers]);
  useEffect(()=>{ localStorage.setItem("autoplayVideo", JSON.stringify(autoplayVideo)); },[autoplayVideo]);
  useEffect(()=>{ localStorage.setItem("defaultDifficulty", defaultDifficulty); },[defaultDifficulty]);
  useEffect(()=>{ localStorage.setItem("theme", theme); document.documentElement.classList.toggle("light", theme==="light"); },[theme]);
  useEffect(()=>{ localStorage.setItem("lastGame",selectedGame); localStorage.setItem("lastType",typeFilter); localStorage.setItem("lastDiff",diffFilter); localStorage.setItem("lastLen",lenFilter); localStorage.setItem("lastVideo",videoFilter); },[selectedGame,typeFilter,diffFilter,lenFilter,videoFilter]);

  // Keep the tab, game page and (on the Library) its filters in the URL query
  // string so a view is shareable and survives a refresh. Navigation pushes a
  // history entry; filter changes replace the current one.
  useEffect(()=>{
    const params = new URLSearchParams();
    if(tab!==LIVE_TABS[0]) params.set("tab",tab);
    if(openGame) params.set("page",openGame);
    if(tab==="browse"){
      if(selectedGame!=="All") params.set("game",selectedGame);
      if(typeFilter!=="All") params.set("type",typeFilter);
      if(diffFilter!=="All") params.set("diff",diffFilter);
      if(lenFilter!=="All") params.set("len",lenFilter);
      if(videoFilter!=="All") params.set("video",videoFilter);
      if(notStartedOnly) params.set("notStarted","1");
      if(missableOnly) params.set("missable","1");
      if(catFilter!=="All") params.set("cat",catFilter);
      if(chapterFilter!=="All") params.set("chapter",chapterFilter);
      if(regionFilter!=="All") params.set("region",regionFilter);
      if(search) params.set("q",search);
    }
    if(openQuestId!=null) params.set("quest",String(openQuestId));
    const qs = params.toString();
    const url = qs?`${window.location.pathname}?${qs}`:window.location.pathname;
    const push = navPending.current; navPending.current = false;
    if(url===window.location.pathname+window.location.search) return;
    if(push) window.history.pushState(openQuestId!=null?{questOpened:true}:null,"",url); else window.history.replaceState(openQuestId!=null?window.history.state:null,"",url);
  },[tab,openGame,openQuestId,selectedGame,typeFilter,diffFilter,lenFilter,videoFilter,notStartedOnly,missableOnly,catFilter,chapterFilter,regionFilter,search]);

  // Custom PWA install prompt: capture the browser's default prompt so it can
  // be triggered from a Settings button instead (the default one is easy to
  // miss/dismiss and can't be re-shown on demand).
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  useEffect(()=>{
    const handler = (e:Event) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener("beforeinstallprompt", handler);
    return ()=>window.removeEventListener("beforeinstallprompt", handler);
  },[]);
  const promptInstall = async () => {
    if(!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  // "Download for offline": tell the service worker to precache the app shell +
  // bundled quest data (the URLs this page has already loaded) so the app opens
  // with no network. Quest data is compiled into the JS bundle, so caching the
  // loaded same-origin resources + the document covers offline use.
  // Fetch the lazily split quest details once the first screen is up, so they
  // are usually in before anyone opens a quest or asks the chat.
  useEffect(()=>{
    const idle = (window as any).requestIdleCallback ?? ((cb:()=>void)=>setTimeout(cb,200));
    idle(()=>{ loadQuestDetails().catch(()=>{}); });
  },[]);
  const [offlineState, setOfflineState] = useState<"idle"|"saving"|"saved">("idle");
  const downloadOffline = async () => {
    const sw = navigator.serviceWorker;
    if(!sw){ alert("Offline caching isn't available in this browser."); return; }
    setOfflineState("saving");
    await loadQuestDetails().catch(()=>{}); // so the details JSON is among the URLs cached below
    const reg = await sw.ready;
    const urls = performance.getEntriesByType("resource")
      .map(e=>(e as PerformanceResourceTiming).name)
      .filter(u=>u.startsWith(window.location.origin));
    urls.push(window.location.href.split("?")[0]);
    const onMsg = (e:MessageEvent)=>{
      if(e.data?.type==="CACHE_URLS_DONE"){ setOfflineState("saved"); sw.removeEventListener("message", onMsg); }
    };
    sw.addEventListener("message", onMsg);
    reg.active?.postMessage({ type:"CACHE_URLS", urls:[...new Set(urls)] });
  };

  // Switching tabs (e.g. a Home shortcut jumping to the Library) should start
  // at the top, not wherever the previous tab was scrolled to.
  useEffect(()=>{ window.scrollTo(0,0); },[tab]);

  // Only promoted tabs are reachable in both prod and staging (staging mirrors
  // prod); a shortcut to an un-promoted tab is a no-op.
  // Navigate to a tab, optionally pre-applying a filter set. When filters are
  // given every filter is reset first so the Library shows exactly that view.
  const goTo=(t:Tab,f?:QuestFilters)=>{
    if(!isTabLive(t))return;
    setTab(t);
    if(f){
      setSelectedGame(f.game ?? "All");
      setTypeFilter(f.type ?? "All");
      setDiffFilter(f.diff ?? "All");
      setLenFilter(f.len ?? "All");
      setVideoFilter(f.video ?? "All");
      setNotStartedOnly(f.notStarted ?? false);
      setMissableOnly(f.missable ?? false);
      setChapterFilter(f.chapter ?? "All");
      setSearch("");
    }
  };

  const searchHits = useMemo(()=>searchQuests(search),[search]);
  const filtered = useMemo(()=>QUESTS.filter(q=>{
    if(selectedGame!=="All"&&q.game!==selectedGame)return false;
    if(typeFilter!=="All"&&q.type!==typeFilter)return false;
    if(diffFilter!=="All"&&q.difficulty!==diffFilter)return false;
    if(lenFilter!=="All"&&q.length!==lenFilter)return false;
    if(videoFilter==="Video Only"&&!q.video)return false;
    if(videoFilter==="No Video"&&q.video)return false;
    if(notStartedOnly&&completedIds.has(q.id))return false;
    if(missableOnly&&!q.missable)return false;
    if(catFilter!=="All"&&q.category!==catFilter)return false;
    if(chapterFilter!=="All"&&q.chapterId!==chapterFilter)return false;
    if(regionFilter!=="All"&&q.region!==regionFilter)return false;
    if(searchHits&&!searchHits.has(q.id))return false;
    return true;
  }).sort((a,b)=>{
    if(sort==="difficulty")return DIFF_RANK[a.difficulty]-DIFF_RANK[b.difficulty];
    if(sort==="length")return LEN_RANK[a.length]-LEN_RANK[b.length];
    if(sort==="game")return a.game.localeCompare(b.game);
    if(sort==="title")return a.title.localeCompare(b.title);
    if(sort==="type")return TYPE_RANK[a.type]-TYPE_RANK[b.type];
    // By chapter/act — follow each game's own chapter order, then group name.
    if(sort==="chapter"){
      if(a.game!==b.game)return a.game.localeCompare(b.game);
      return chapterIndex(a)-chapterIndex(b);
    }
    // default while searching: best match first
    if(searchHits){ const d=searchHits.get(b.id)!-searchHits.get(a.id)!; if(d)return d; }
    // default: group by game when viewing all so the list has clear structure
    if(selectedGame==="All")return a.game.localeCompare(b.game);
    return 0;
  }),[selectedGame,typeFilter,diffFilter,lenFilter,videoFilter,notStartedOnly,missableOnly,catFilter,chapterFilter,regionFilter,completedIds,searchHits,sort]);

  // Category/Region sub-filter options come from the selected game's own data
  // (config lives in the source quest file; here we derive from loaded quests so
  // any game with multiple categories/regions gets the filters for free).
  const subOptions = useMemo(()=>{
    if(selectedGame==="All") return { cats:[] as string[], regions:[] as string[], chapters:[] as {id:string;name:string}[] };
    const g = QUESTS.filter(q=>q.game===selectedGame);
    const cats = [...new Set(g.map(q=>q.category).filter(Boolean) as string[])];
    const regions = [...new Set(g.map(q=>q.region).filter(Boolean) as string[])].sort();
    // Chapters keep the game's own order; only offer ones that have quests here.
    const used = new Set(g.map(q=>q.chapterId));
    const chapters = (GAMES[selectedGame]?.chapters ?? []).filter(c=>used.has(c.id)).map(c=>({id:c.id,name:c.name}));
    return { cats, regions, chapters };
  },[selectedGame]);

  // Only a bounded batch of quest cards is mounted at once — 949 cards in the
  // DOM simultaneously was the main source of the page's bloat. Reset the
  // batch whenever the result set changes so "Load more" starts fresh.
  const BATCH = 36;
  const [visibleCount, setVisibleCount] = useState(BATCH);
  useEffect(()=>{ setVisibleCount(BATCH); },[selectedGame,typeFilter,diffFilter,lenFilter,videoFilter,notStartedOnly,missableOnly,catFilter,chapterFilter,regionFilter,search]);

  // Category/Region are game-specific; clear them when the game changes so a
  // stale value from another game never zeroes out the results. Skip the first
  // run so a shared URL's cat/region survive the initial mount.
  const gameChangeMounted = useRef(false);
  useEffect(()=>{
    if(!gameChangeMounted.current){ gameChangeMounted.current = true; return; }
    setCatFilter("All"); setChapterFilter("All"); setRegionFilter("All");
  },[selectedGame]);

  const activeFilters=[selectedGame!=="All",typeFilter!=="All",diffFilter!=="All",lenFilter!=="All",videoFilter!=="All",notStartedOnly,missableOnly,catFilter!=="All",chapterFilter!=="All",regionFilter!=="All",!!search].filter(Boolean).length;

  const selectedMeta=selectedGame!=="All"?GAMES[selectedGame]:null;
  // The field this game's chapters came from — its generic sub-filter is a
  // duplicate of the chapter filter and is hidden below.
  const chapterSource = selectedMeta?.chapterSource ?? "";

  const pills=<T extends string>(opts:T[],cur:T,set:(v:T)=>void,label:(v:T)=>string=v=>v)=>opts.map(o=>(
    <button key={o} onClick={()=>set(o)} className={`px-2.5 py-1 rounded text-xs border transition-all duration-150 ${cur===o?"bg-primary/15 text-primary border-primary/30 font-medium":"text-muted-foreground border-border hover:text-foreground hover:border-white/15"}`}>{label(o)}</button>
  ));

  // Reset every Library filter to its default — shared by the Filters panel,
  // the empty state, and the removable-chips row's "Clear all".
  const resetFilters = ()=>{
    setSelectedGame("All"); setTypeFilter("All"); setDiffFilter("All"); setLenFilter("All");
    setVideoFilter("All"); setNotStartedOnly(false); setMissableOnly(false);
    setCatFilter("All"); setChapterFilter("All"); setRegionFilter("All"); setSearch("");
  };

  const filterChips = [
    selectedGame!=="All" && { label:selectedGame, tone:"gold", onRemove:()=>setSelectedGame("All") },
    typeFilter!=="All" && { label:`Type: ${TYPE_BADGE[typeFilter].label}`, tone:"gold", onRemove:()=>setTypeFilter("All") },
    diffFilter!=="All" && { label:`Difficulty: ${diffFilter}`, tone:"amber", onRemove:()=>setDiffFilter("All") },
    lenFilter!=="All" && { label:`Length: ${lenFilter}`, tone:"gold", onRemove:()=>setLenFilter("All") },
    videoFilter!=="All" && { label:videoFilter, tone:"purple", onRemove:()=>setVideoFilter("All") },
    notStartedOnly && { label:"Not started", tone:"purple", onRemove:()=>setNotStartedOnly(false) },
    missableOnly && { label:"Missable", tone:"purple", onRemove:()=>setMissableOnly(false) },
    catFilter!=="All" && { label:`Category: ${catFilter}`, tone:"gold", onRemove:()=>setCatFilter("All") },
    chapterFilter!=="All" && { label:`${chapterTerm(selectedGame)}: ${subOptions.chapters.find(c=>c.id===chapterFilter)?.name ?? chapterFilter}`, tone:"gold", onRemove:()=>setChapterFilter("All") },
    regionFilter!=="All" && { label:`Region: ${regionFilter}`, tone:"gold", onRemove:()=>setRegionFilter("All") },
    !!search && { label:`"${search}"`, tone:"gold", onRemove:()=>setSearch("") },
  ].filter(Boolean) as { label:string; tone:"gold"|"amber"|"purple"; onRemove:()=>void }[];

  // Heads the Library on phones, where the game gallery would push it off the
  // first screen; sits beside the filters from sm up.
  const searchBox = (
    <div className="relative">
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/>
      <input value={search} onChange={e=>setSearch(e.target.value)} type="search" name="quest-search" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} placeholder="Search quests, games, descriptions…" className="w-full bg-secondary border border-border rounded-lg pl-9 pr-9 py-2.5 text-base sm:text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/50 transition-colors [&::-webkit-search-cancel-button]:hidden"/>
      {search && <button onClick={()=>setSearch("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"><X size={14}/></button>}
    </div>
  );

  // Removable filter-chip tint by tone: amber = difficulty, purple = boolean.
  const chipTone: Record<string,React.CSSProperties> = {
    gold:   { background:"#211a0e", borderColor:"#4a3d18", color:"#e0bf6d" },
    amber:  { background:"#211d12", borderColor:"#4a3d18", color:"#e0bf6d" },
    purple: { background:"#1a1526", borderColor:"#372a55", color:"#b79dfb" },
  };

  const TABS=[
    {id:"home"  as Tab, icon:<Home size={13}/>,      label:"Home"   },
    {id:"browse"as Tab, icon:<Library size={13}/>,   label:"Library"},
    {id:"news"  as Tab, icon:<Newspaper size={13}/>, label:"News"   },
    {id:"saved" as Tab, icon:<Bookmark size={13}/>,  label:"Saved", badge:savedIds.size||undefined},
    {id:"progress" as Tab, icon:<Trophy size={13}/>, label:"Progress"},
    {id:"settings" as Tab, icon:<Settings size={13}/>, label:"Settings"},
  ].filter(t=>isTabLive(t.id));

  // Nothing promoted yet: show a neutral placeholder rather than a tab the
  // user hasn't approved. (Applies to prod and staging alike.)
  if(TABS.length===0){
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6 text-center" style={{fontFamily:"'Geist',sans-serif"}}>
        <div className="max-w-sm">
          <div className="w-10 h-10 rounded border border-primary/40 bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Swords size={18} className="text-primary"/>
          </div>
          <h1 className="text-lg font-semibold mb-1" style={{fontFamily:"'Spectral',serif"}}>RPG Quest Guide</h1>
          <p className="text-sm text-muted-foreground">The redesign is being rolled out section by section. No sections have gone live here yet.</p>
        </div>
      </div>
    );
  }

  return (
    <OpenQuestContext.Provider value={openQuestDialog}>
    <div className="min-h-screen bg-background text-foreground pb-20 sm:pb-0" style={{fontFamily:"'Geist',sans-serif"}}>

      {/* ── Header ── */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <button onClick={()=>TABS[0]&&setTab(TABS[0].id)} className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
            <div className="w-7 h-7 rounded border border-primary/40 bg-primary/10 flex items-center justify-center">
              <Swords size={14} className="text-primary"/>
            </div>
            <span className="text-base font-semibold hidden sm:block" style={{fontFamily:"'Spectral',serif"}}>RPG Quest Guide</span>
            {IS_STAGING && (
              <span className="ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide bg-amber-500/15 text-amber-400 border border-amber-500/30">Staging</span>
            )}
          </button>

          <nav className="hidden sm:flex items-center gap-1 bg-secondary/60 rounded-lg p-1 border border-border">
            {TABS.map(t=>(
              <button key={t.id} onClick={()=>setTab(t.id)}
                className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${tab===t.id?"bg-primary text-primary-foreground shadow":"text-muted-foreground hover:text-foreground"}`}>
                {t.icon} <span className="hidden sm:inline">{t.label}</span>
                {t.badge!==undefined&&(
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center border-2 border-background">
                    {t.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <span className="text-xs text-muted-foreground hidden md:block">
            {tab==="browse" && selectedGame!=="All"
              ? `${filtered.length} quest${filtered.length!==1?"s":""} · ${selectedGame}`
              : `${QUESTS.length} quests · ${Object.keys(GAMES).length} games`}
          </span>
        </div>
      </header>

      {/* ── Game page (overlays the tab content) ── */}
      {openGame ? (
        <GamePage game={openGame} onClose={()=>setOpenGame(null)} savedIds={savedIds} onSave={toggleSave} completedIds={completedIds} completedAt={completedAt} onComplete={toggleComplete} achievementsAt={achievementsAt} savedGames={savedGames} onToggleSavedGame={toggleSavedGame} games={games} onSetFinished={setGameFinished} wishlist={wishlist} onToggleWishlist={toggleWishlist}/>
      ) : (
      <>
      {/* ── Compact banner for non-home tabs ── */}
      {tab!=="home" && (
        <div className="border-b border-border bg-secondary/20">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-4">
            <div>
              <h1 className="text-lg font-bold text-foreground" style={{fontFamily:"'Spectral',serif"}}>
                {tab==="browse" ? (selectedGame!=="All" ? <><span style={{color:selectedMeta?.accent}}>{selectedGame}</span> — Quest Library</> : "Quest Library")
                 : tab==="news" ? "Latest Updates"
                 : tab==="progress" ? "Progress"
                 : tab==="settings" ? "Settings"
                 : "Saved Quests"}
              </h1>
              {tab==="browse" && selectedGame!=="All" && (
                <button onClick={()=>setOpenGame(selectedGame)} className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary hover:underline">
                  <Trophy size={12}/> Open game page — chapters &amp; achievements <ArrowRight size={11}/>
                </button>
              )}
              <p className="text-xs text-muted-foreground mt-0.5">
                {tab==="browse" ? `${filtered.length} quest${filtered.length!==1?"s":""}${selectedGame!=="All"?` in ${selectedGame}`:""}` :
                 tab==="news"   ? `${NEWS.length} updates` :
                 tab==="progress" ? `${completedIds.size} of ${QUESTS.length} completed` :
                 tab==="settings" ? "Reading, offline, and data preferences" :
                 `${savedIds.size} saved`}
              </p>
            </div>
            {tab==="browse" && selectedGame!=="All" && (()=>{
              const gameQuests = QUESTS.filter(q=>q.game===selectedGame);
              const done = gameQuests.filter(q=>completedIds.has(q.id)).length;
              const pct = gameQuests.length ? Math.round((done/gameQuests.length)*100) : 0;
              return (
                <div className="ml-auto flex items-center gap-3">
                  <ProgressRing pct={pct}/>
                  <div className="w-32 sm:w-40">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] text-muted-foreground whitespace-nowrap">{done} of {gameQuests.length} complete</span>
                      <span className="text-[11px] font-semibold text-emerald-400 shrink-0">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--card-2)] overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-400" style={{width:`${pct}%`}}/>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ── Home tab (full page, no extra padding wrapper) ── */}
      {tab==="home" && <HomeTab onGoTo={goTo} savedIds={savedIds} onSave={toggleSave} points={points} questsDone={completedIds.size} streak={streak} achievementsLabel={achievementsLabel}/>}

      {/* ── Other tabs ── */}
      {tab!=="home" && (
        <>
          {/* Game gallery + filters — browse only */}
          {tab==="browse" && (
            <>
              <div className="border-b border-border bg-secondary/10">
                <div className="max-w-7xl mx-auto px-6 py-4">
                  <div className="sm:hidden mb-4">{searchBox}</div>
                  <div className="flex items-center gap-3 mb-3">
                    <SectionEyebrow>Browse by Game</SectionEyebrow>
                    {selectedGame!=="All"&&<button onClick={()=>setSelectedGame("All")} className="text-[10px] text-primary hover:underline">↺ Show all</button>}
                  </div>
                  <GameGallery selectedGame={selectedGame} onSelect={setSelectedGame} completedIds={completedIds}/>
                  <div className="flex items-center gap-2 mt-3 overflow-x-auto flex-nowrap pb-0.5">
                    <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest mr-1">Difficulty</span>
                    {(["All","Low","Medium","High"] as DiffFilter[]).map(d=>(
                      <button key={d} onClick={()=>setDiffFilter(d)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${diffFilter===d?"bg-primary text-primary-foreground border-primary":"border-border text-muted-foreground hover:text-foreground hover:border-white/30"}`}>
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

            </>
          )}

          <main className="max-w-7xl mx-auto px-6 py-8 flex flex-col gap-6">
            {tab==="browse" && (
              <>
                {selectedGame==="All" && !search && typeFilter==="All" && diffFilter==="All" && lenFilter==="All" && videoFilter==="All" && !notStartedOnly && !missableOnly && (
                  <div className="rounded-xl border border-border bg-secondary/30 px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-foreground">{QUESTS.length.toLocaleString()} quests across {Object.keys(GAMES).length} RPGs — tips, videos, and step-by-step guides.</p>
                      <p className="text-xs text-muted-foreground mt-1">Pick a game above to browse its quests, or search for any quest by name.</p>
                    </div>
                    <Swords size={28} className="text-primary/30 flex-shrink-0 hidden sm:block"/>
                  </div>
                )}
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="hidden sm:block flex-1 max-w-md">{searchBox}</div>
                  <FiltersPopover activeFilters={activeFilters} onReset={resetFilters} resultCount={filtered.length}>
                    <div className="flex flex-col gap-1"><span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Type</span><div className="flex gap-1.5 flex-wrap">{pills(["All","main","side","optional"] as TypeFilter[],typeFilter,setTypeFilter,t=>t==="All"?"All":TYPE_BADGE[t].label)}</div></div>
                    <div className="flex flex-col gap-1"><span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Difficulty</span><div className="flex gap-1.5 flex-wrap">{pills(["All","Low","Medium","High"] as DiffFilter[],diffFilter,setDiffFilter)}</div></div>
                    <div className="flex flex-col gap-1"><span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Length</span><div className="flex gap-1.5 flex-wrap">{pills(["All","short","medium","long"] as LenFilter[],lenFilter,setLenFilter)}</div></div>
                    <div className="flex flex-col gap-1"><span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Walkthrough</span><div className="flex gap-1.5 flex-wrap">{pills(["All","Video Only","No Video"] as VideoFilter[],videoFilter,setVideoFilter)}</div></div>
                    {/* Category/Region are hidden when the chapter filter above
                        was derived from that same field — otherwise the panel
                        shows the same options twice (e.g. GoW Realms vs Region). */}
                    {subOptions.cats.length>1 && chapterSource!=="category" && (
                      <div className="flex flex-col gap-1"><span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Category</span><div className="flex gap-1.5 flex-wrap">{pills(["All",...subOptions.cats],catFilter,setCatFilter)}</div></div>
                    )}
                    {subOptions.chapters.length>1 && (
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">{chapterTerm(selectedGame,true)}</span>
                        <div className="flex gap-1.5 flex-wrap">
                          {[{id:"All",name:"All"},...subOptions.chapters].map(c=>(
                            <button key={c.id} onClick={()=>setChapterFilter(c.id)} className={`px-2.5 py-1 rounded text-xs border transition-all duration-150 ${chapterFilter===c.id?"bg-primary/15 text-primary border-primary/30 font-medium":"text-muted-foreground border-border hover:text-foreground hover:border-white/15"}`}>{c.name}</button>
                          ))}
                        </div>
                      </div>
                    )}
                    {subOptions.regions.length>1 && chapterSource!=="region" && (
                      <div className="flex flex-col gap-1"><span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Region</span><div className="flex gap-1.5 flex-wrap">{pills(["All",...subOptions.regions],regionFilter,setRegionFilter)}</div></div>
                    )}
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">More</span>
                      <div className="flex gap-1.5 flex-wrap">
                        <button onClick={()=>setNotStartedOnly(v=>!v)} className={`px-2.5 py-1 rounded text-xs border transition-all duration-150 ${notStartedOnly?"bg-primary/15 text-primary border-primary/30 font-medium":"text-muted-foreground border-border hover:text-foreground hover:border-white/15"}`}>Not started</button>
                        <button onClick={()=>setMissableOnly(v=>!v)} className={`px-2.5 py-1 rounded text-xs border transition-all duration-150 ${missableOnly?"bg-primary/15 text-primary border-primary/30 font-medium":"text-muted-foreground border-border hover:text-foreground hover:border-white/15"}`}>Missable</button>
                      </div>
                    </div>
                  </FiltersPopover>
                  <select value={sort} onChange={e=>setSort(e.target.value as SortOption)} aria-label="Sort quests" className="bg-secondary border border-border rounded-lg px-2.5 py-2 text-xs text-foreground outline-none focus:border-primary/50 transition-colors">
                    <option value="default">Sort: Default</option>
                    <option value="type">Sort: Type</option>
                    <option value="chapter">Sort: By {selectedGame!=="All"?chapterTerm(selectedGame):"Chapter"}</option>
                    <option value="difficulty">Sort: Difficulty</option>
                    <option value="length">Sort: Length</option>
                    <option value="game">Sort: By Game</option>
                    <option value="title">Sort: Title</option>
                  </select>
                  <span className="text-sm text-muted-foreground">{filtered.length} result{filtered.length!==1?"s":""}</span>
                </div>
                {filterChips.length>0 && (
                  <div className="flex items-center gap-1.5 flex-nowrap sm:flex-wrap overflow-x-auto -mt-2 pb-1 [scrollbar-width:none]">
                    {filterChips.map((c,i)=>(
                      <button key={i} onClick={c.onRemove} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap transition-opacity hover:opacity-80" style={chipTone[c.tone]}>
                        {c.label} <X size={10}/>
                      </button>
                    ))}
                    <button onClick={resetFilters} className="text-[11px] text-muted-foreground hover:text-primary transition-colors whitespace-nowrap shrink-0">Clear all</button>
                  </div>
                )}
                {filtered.length===0
                  ? <div className="flex flex-col items-center justify-center py-24 gap-4 text-center"><Swords size={32} className="text-muted-foreground/25"/><p className="text-muted-foreground text-sm">No quests match — reset filters.</p><button onClick={resetFilters} className="text-xs text-primary hover:underline">Reset filters</button></div>
                  : <QuestGrid filtered={filtered} visibleCount={visibleCount} setVisibleCount={setVisibleCount} savedIds={savedIds} toggleSave={toggleSave} completedIds={completedIds} completedAt={completedAt} toggleComplete={toggleComplete} selectedGame={selectedGame}/>
                }
              </>
            )}
            {tab==="news"  && <NewsTab/>}
            {tab==="saved" && <LibraryView savedIds={savedIds} onSave={toggleSave} completedIds={completedIds} completedAt={completedAt} onComplete={toggleComplete} onGoToLibrary={()=>setTab("browse")} savedGames={savedGames} onToggleSavedGame={toggleSavedGame} games={games} onOpenGame={setOpenGame} wishlist={wishlist} wishlistDates={wishlistDates} onToggleWishlist={toggleWishlist} onMoveWishlist={moveWishlist} onSetWishlistDate={setWishlistDate}/>}
            {tab==="progress" && <ProgressTab completedIds={completedIds} onGoTo={goTo} points={points} streak={streak} achievementsLabel={achievementsLabel}/>}
            {tab==="settings" && <SettingsTab hideSpoilers={hideSpoilers} setHideSpoilers={setHideSpoilers} autoplayVideo={autoplayVideo} setAutoplayVideo={setAutoplayVideo} defaultDifficulty={defaultDifficulty} setDefaultDifficulty={d=>{ setDefaultDifficulty(d); setDiffFilter(d); }} onResetProgress={resetProgress} canInstall={!!installPrompt} onInstall={promptInstall} theme={theme} setTheme={setTheme} offlineState={offlineState} onDownloadOffline={downloadOffline} userState={userState} setUserState={setUserState}/>}
          </main>
        </>
      )}
      </>
      )}

      {/* ── Footer ── */}
      <footer className="border-t border-border mt-8">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2"><Swords size={13} className="text-primary"/><span className="text-sm font-semibold" style={{fontFamily:"'Spectral',serif"}}>RPG Quest Guide</span></div>
          <div className="flex flex-col sm:items-end gap-1">
            <p className="text-[10px] text-muted-foreground/50">Fan-made · Not affiliated with any publisher or developer.</p>
            <ReportLink className="py-1 text-muted-foreground"/>
          </div>
        </div>
      </footer>

      <ChatWidget onOpenQuest={openQuestDialog}/>
      {TABS.length>0 && <MobileTabBar tabs={TABS} tab={tab} setTab={setTab}/>}

      {/* The one quest-detail dialog — opened from any quest card or a chat answer */}
      <Dialog open={!!openQuest} onOpenChange={o=>{ if(!o) closeQuest(); }}>
        <DialogContent className="w-full h-full max-w-none border-0 sm:border sm:w-[calc(100%-2rem)] sm:h-auto sm:max-w-4xl sm:max-h-[88vh] overflow-hidden p-0 gap-0 flex flex-col rounded-none sm:rounded-lg"
          onCloseAutoFocus={e=>{ const t=questTriggerRef.current; if(t?.isConnected){ e.preventDefault(); t.focus(); } }}>
          {openQuest && <QuestDetail key={openQuest.id} quest={openQuest} onClose={closeQuest} onSave={toggleSave} saved={savedIds.has(openQuest.id)} onComplete={toggleComplete} completed={completedIds.has(openQuest.id)} completedAt={completedAt[openQuest.id]} completedSteps={completedSteps[openQuest.id]} onToggleStep={i=>toggleStep(openQuest.id,i)} hideSpoilers={hideSpoilers} autoplayVideo={autoplayVideo} upNext={upNext} onOpenQuest={setOpenQuestId} onOpenGame={g=>{ setOpenQuestId(null); setOpenGame(g); }}/>}
        </DialogContent>
      </Dialog>

      {/* F11 — first-visit welcome sheet; waits until a quest
          opened from a shared link is closed */}
      {!welcomeDismissed && !openQuest && <WelcomeSheet onDismiss={dismissWelcome} onBrowse={()=>{ dismissWelcome(); goTo("browse"); }} canInstall={!!installPrompt} onInstall={promptInstall}/>}
    </div>
    </OpenQuestContext.Provider>
  );
}
