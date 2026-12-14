import type { MpVote } from "./mp-stats";
import { normalize, percent } from "./civic";

export function compareRecords(histories: MpVote[][], query = "", sitting = 0) {
  const events = new Map<string, { event: MpVote; votes: (string | null)[] }>();
  histories.forEach((votes, index) => {
    for (const event of votes) {
      if (sitting && event.sitting !== sitting) continue;
      const key = event.sitting + "/" + event.votingNumber;
      const row = events.get(key) ?? {event, votes: Array<string|null>(histories.length).fill(null)};
      row.votes[index] = event.vote;
      events.set(key, row);
    }
  });
  const term = normalize(query);
  const rows = [...events].filter(([key,{event}]) =>
    normalize([key,event.title,event.topic].join(" ")).includes(term)
  ).map(([key,{event,votes}]) => {
    const complete = votes.every(v => v === "YES" || v === "NO" || v === "ABSTAIN");
    return {key,event,votes,complete,unanimous:complete && new Set(votes).size === 1};
  }).sort((a,b) => b.event.sitting-a.event.sitting || b.event.votingNumber-a.event.votingNumber);
  const comparable = rows.filter(r=>r.complete);
  const same = comparable.filter(r=>r.unanimous).length;
  return { rows, same, total: comparable.length, rate: percent(same,comparable.length) };
}

export function recentParticipation(history: MpVote[], limit=20) {
  const known = history.filter(row => ["YES","NO","ABSTAIN","ABSENT","NO_VOTE"].includes(row.vote)).slice(0,limit);
  const present = known.filter(row => ["YES","NO","ABSTAIN"].includes(row.vote)).length;
  return { known, present };
}
