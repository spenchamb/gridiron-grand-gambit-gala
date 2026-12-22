"use client";

/* The League hub once the regular season is over: the playoffs while they run,
 * then the season in review for the rest of the offseason. */

import type { BracketMatch, LeagueFile, LeagueStanding } from "@/lib/data";
import { Headshot, PlayerLink, PosPill, TeamAvatar } from "@/components/gggg/primitives";
import { PowerChart } from "@/components/gggg/power-chart";
import { SectionLabel } from "@/components/gggg/league-sections";
import { isMine, useMe } from "@/lib/me";
import { cn } from "@/lib/utils";

const NUM = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];

/* ── Playoffs ───────────────────────────────────────────────────────────── */
/* Matches that lead to the title; the 3rd and 5th place games do not. */
const titlePath = (ms: BracketMatch[]) => ms.filter((m) => !m.place || m.place === 1);

function headline(ms: BracketMatch[]) {
  const path = titlePath(ms);
  const final = path.find((m) => m.place === 1);
  if (final?.winner && final.official) return null; // the champion banner says it
  if (final?.winner) return `${final.winner} beat ${final.loser} for the title, pending Sleeper's final scores.`;
  if (final?.t1 && final.t2) return `${final.t1} and ${final.t2} play for the title in week ${final.week}.`;
  const out = new Set(path.map((m) => m.loser).filter(Boolean));
  const alive = new Set(path.flatMap((m) => [m.t1, m.t2]).filter((t) => t && !out.has(t)));
  return `${NUM[alive.size] ?? alive.size} teams left.`;
}

function Match({
  m, all, teams,
}: { m: BracketMatch; all: BracketMatch[]; teams: Map<string, LeagueStanding> }) {
  const me = useMe();
  const from = (f: BracketMatch["t1_from"]) => {
    const src = all.find((x) => x.match === (f?.w ?? f?.l));
    if (!src?.t1 || !src.t2) return "To be decided";
    return `${f?.w ? "Winner" : "Loser"}: ${src.t1} / ${src.t2}`;
  };
  const row = (t: string | null, pts: number | null | undefined, f: BracketMatch["t1_from"]) => {
    const s = t ? teams.get(t) : undefined;
    const lost = m.loser != null && m.loser === t;
    return (
      <div className="flex min-h-9 items-center gap-2 px-3 py-1">
        {t ? (
          <>
            <span className="w-4 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{s?.rank}</span>
            <TeamAvatar src={s?.avatar} name={t} className="size-5" />
            <span
              className={cn(
                "line-clamp-2 min-w-0 flex-1 leading-tight",
                m.winner === t && "font-bold",
                lost && "text-muted-foreground",
                isMine(me, s?.owner_id ?? "") && "text-primary",
              )}
            >
              {t}
            </span>
            {pts != null && (
              <span className={cn("shrink-0 tabular-nums", m.winner === t ? "font-bold" : "text-muted-foreground")}>
                {pts.toFixed(2)}
              </span>
            )}
          </>
        ) : (
          <span className="line-clamp-2 min-w-0 pl-6 text-xs text-muted-foreground">{from(f)}</span>
        )}
      </div>
    );
  };
  return (
    <div className="divide-y rounded-lg border bg-card text-sm">
      {row(m.t1, m.pts1, m.t1_from)}
      {row(m.t2, m.pts2, m.t2_from)}
    </div>
  );
}

function Rounds({ ms, teams }: { ms: BracketMatch[]; teams: Map<string, LeagueStanding> }) {
  const path = titlePath(ms);
  const rounds = [...new Set(path.map((m) => m.round))].sort((a, b) => a - b);
  const last = rounds[rounds.length - 1];
  const placement = ms.filter((m) => m.place && m.place !== 1);
  const name = (r: number) => (r === last ? "Final" : r === last - 1 ? "Semifinals" : `Round ${r}`);
  return (
    <>
      {/* Three columns beside the feed leave no room for avatars; the names matter more. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:auto-cols-fr md:grid-flow-col md:grid-cols-none md:[&_img]:hidden">
        {rounds.map((r) => {
          const inRound = path.filter((m) => m.round === r);
          return (
            <div key={r} className="flex min-w-0 flex-col">
              <h3 className="mb-2 font-brand text-base tracking-tight">
                {name(r)}
                {inRound[0].week && (
                  <span className="ml-2 font-sans text-xs font-normal tracking-normal text-muted-foreground">
                    Week {inRound[0].week}
                  </span>
                )}
              </h3>
              <div className="flex flex-1 flex-col justify-around gap-3">
                {inRound.map((m) => <Match key={m.match} m={m} all={ms} teams={teams} />)}
              </div>
            </div>
          );
        })}
      </div>
      {placement.length > 0 && (
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
          {placement.map((m) => (
            <div key={m.match} className="min-w-0">
              <h3 className="mb-2 text-sm font-bold text-muted-foreground">
                {m.place === 3 ? "3rd" : `${m.place}th`} place{m.week ? `, week ${m.week}` : ""}
              </h3>
              <Match m={m} all={ms} teams={teams} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function Playoffs({ league }: { league: LeagueFile }) {
  const { winners, losers, toilet_bowl } = league.bracket;
  if (!winners?.length) return null;
  const teams = new Map(league.standings.map((s) => [s.team, s]));
  const lead = headline(winners);
  const pending = [...winners, ...losers].some((m) => m.winner && m.official === false);
  return (
    <section className="mb-10">
      <SectionLabel>The playoffs</SectionLabel>
      {lead && <p className="mb-5 font-brand text-2xl leading-snug tracking-tight sm:text-3xl">{lead}</p>}
      <Rounds ms={winners} teams={teams} />
      {losers?.length > 0 && (
        <details className="mt-4 rounded-lg border">
          <summary className="cursor-pointer px-4 py-3 text-sm font-bold">
            {toilet_bowl ? "Toilet bowl" : "Consolation bracket"}
          </summary>
          <div className="border-t p-3 sm:p-4">
            {toilet_bowl && (
              <p className="mb-3 text-xs text-muted-foreground">The low score advances. Nobody wants to win this one.</p>
            )}
            <Rounds ms={losers} teams={teams} />
          </div>
        </details>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        Numbers beside the teams are seeds.
        {pending && " The latest results come from the final scores; Sleeper has not confirmed them yet, and a stat correction could still change one."}
      </p>
    </section>
  );
}

/* ── The season in review ───────────────────────────────────────────────── */
type Eff = { team: string; pct: number; left: number };

export function SeasonReview({ league }: { league: LeagueFile }) {
  const me = useMe();
  const st = league.standings;
  const rv = league.season_review;
  if (!st.length) return null;
  const top = st[0];
  const last = st[st.length - 1];
  const best = [...st].sort((a, b) => b.all_play_pct - a.all_play_pct)[0];
  const rec = (s: LeagueStanding) => `${s.wins}-${s.losses}${s.ties ? `-${s.ties}` : ""}`;

  const r = rv?.records ?? {};
  const eff = [...((league.manager_efficiency ?? []) as Eff[])].sort((a, b) => b.pct - a.pct);
  const n = (v: unknown, d = 1) => Number(v).toFixed(d);
  const awards: [string, string, string, string][] = [];
  const add = (label: string, team: unknown, figure: string, note = "") =>
    team && awards.push([label, String(team), figure, note]);
  add("Highest score", r.highest_score?.team, n(r.highest_score?.pts), `week ${r.highest_score?.week}`);
  add("Lowest score", r.lowest_score?.team, n(r.lowest_score?.pts), `week ${r.lowest_score?.week}`);
  add("Biggest blowout", r.biggest_blowout?.team, `+${n(r.biggest_blowout?.margin)}`, `over ${r.biggest_blowout?.opp}, week ${r.biggest_blowout?.week}`);
  /* The closest-game record can be stored from the loser's side. */
  const cg = r.closest_game as { team: string; opp: string; pts: number; opp_pts: number; margin: number; week: number } | undefined;
  if (cg) {
    const [w, l] = cg.pts > cg.opp_pts ? [cg.team, cg.opp] : [cg.opp, cg.team];
    add("Closest game", w, `+${n(cg.margin, 2)}`, `over ${l}, week ${cg.week}`);
  }
  add("Longest win streak", r.longest_streak?.team, `${r.longest_streak?.len} straight`);
  add("Most points", r.most_pf?.team, n(r.most_pf?.pf, 0));
  add("Luckiest", r.luckiest?.team, `+${n(r.luckiest?.luck)}`, "wins above all-play");
  add("Unluckiest", r.unluckiest?.team, n(r.unluckiest?.luck), "wins below all-play");
  if (eff.length) {
    const bench = [...eff].sort((a, b) => b.left - a.left)[0];
    add("Best lineup setter", eff[0].team, `${n(eff[0].pct)}%`, "share of the best lineup");
    add("Most left on the bench", bench.team, n(bench.left, 0), "points");
  }

  return (
    <>
      <section className="mb-10">
        <SectionLabel>{`The ${league.meta.season} season`}</SectionLabel>
        <p className="font-brand text-2xl leading-snug tracking-tight sm:text-3xl">
          {top.team} took the top seed at {rec(top)}.
        </p>
        <p className="mt-3 text-[15px] leading-snug text-muted-foreground">
          <strong className="text-foreground">{best.team}</strong> had the best all-play record, {best.all_play}
          {best === top ? "." : `, and finished ${rec(best)} for the No. ${best.rank} seed.`}
        </p>
        <p className="mt-5 text-sm text-muted-foreground">The punishment went to</p>
        <p className="font-brand text-2xl leading-tight tracking-tight text-punish sm:text-3xl">{last.team}</p>
        <p className="mt-1 text-sm text-muted-foreground">Dead last at {rec(last)}.</p>
        {league.power_history && <PowerChart history={league.power_history} />}
      </section>

      {rv && (
        <>
          <section className="mb-10">
            <SectionLabel sub="regular season">Season superlatives</SectionLabel>
            <dl className="grid rounded-lg border bg-card sm:grid-cols-2 sm:gap-x-px">
              {awards.map(([label, team, figure, note]) => (
                <div key={label} className="flex items-center justify-between gap-3 border-b px-3 py-2.5 last:border-b-0 sm:px-4 sm:[&:nth-last-child(2):nth-child(odd)]:border-b-0">
                  <dt className="min-w-0">
                    <span className="block text-xs text-muted-foreground">{label}{note && `, ${note}`}</span>
                    <span className="block truncate text-sm font-bold">{team}</span>
                  </dt>
                  <dd className="shrink-0 text-lg font-bold tabular-nums">{figure}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mb-10">
            <SectionLabel sub="points scored in a starting lineup, regular season">Season MVPs</SectionLabel>
            <ol className="rounded-lg border bg-card">
              {rv.mvps.map((p, i) => (
                <li key={`${p.pid}-${p.team}`} className="flex items-center gap-2.5 border-b px-3 py-2 text-sm last:border-b-0">
                  <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{i + 1}</span>
                  <Headshot pid={p.pid} pos={p.pos} nflTeam={p.nfl_team} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <PlayerLink pid={p.pid} className="truncate font-bold">{p.player}</PlayerLink>
                      <PosPill pos={p.pos} />
                    </div>
                    <div className="truncate text-xs text-muted-foreground">{p.team}</div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <div className="font-bold">{p.pts.toFixed(1)}</div>
                    <div className="text-xs text-muted-foreground">{p.starts} starts</div>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="mb-10">
            <SectionLabel sub="the top score and the closest game each week">Week by week</SectionLabel>
            <ol className="rounded-lg border bg-card">
              {rv.weeks.map((w) => (
                <li key={w.week} className="flex gap-3 border-b px-3 py-2 text-sm last:border-b-0">
                  <span className="w-5 shrink-0 text-right font-bold tabular-nums">{w.week}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3">
                      <span className={cn("truncate font-bold", isMine(me, st.find((s) => s.team === w.high.team)?.owner_id ?? "") && "text-primary")}>
                        {w.high.team}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums">{w.high.pts.toFixed(1)}</span>
                    </div>
                    {w.closest && (
                      <div className="flex justify-between gap-3 text-xs text-muted-foreground">
                        <span className="min-w-0">{w.closest.winner} over {w.closest.loser}</span>
                        <span className="shrink-0 tabular-nums">by {w.closest.margin.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </>
  );
}
