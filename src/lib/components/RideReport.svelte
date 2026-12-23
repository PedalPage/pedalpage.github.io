<script lang="ts">
  import BlockAverages from '#lib/components/BlockAverages.svelte';
  import FtpResult from '#lib/components/FtpResult.svelte';
  import RideComparison from '#lib/components/RideComparison.svelte';
  import RideQuestions from '#lib/components/RideQuestions.svelte';
  import RideSummary from '#lib/components/RideSummary.svelte';
  import RideChart from '#lib/components/RideChart.svelte';
  import ZoneChip from '#lib/components/ZoneChip.svelte';
  import { aerobicStats, type AerobicStats } from '#lib/core/aerobic';
  import { summarize } from '#lib/core/export/activity';
  import { ftpTestResult } from '#lib/core/ftp-test';
  import { toActivity, type RecordedSample, type RecordedSession } from '#lib/core/recording';
  import { formatSteps, pausesOf, targetSteps } from '#lib/core/ridden';
  import { adjustBlocks } from '#lib/core/session/adjustments';
  import { blockStatsOf } from '#lib/core/session/block-stats';
  import { blockName, formatDuration, formatTarget } from '#lib/core/workout/describe';
  import { flatten } from '#lib/core/workout/workout';

  let { session, samples }: { session: RecordedSession; samples: RecordedSample[] } = $props();

  const planned = $derived(flatten(session.workout));
  const blocks = $derived(
    adjustBlocks(planned, session.blockDeltas, session.ftpW, session.lengthDeltas),
  );
  const stats = $derived(blockStatsOf(samples));
  const pauses = $derived(pausesOf(samples));
  const ftpTest = $derived(ftpTestResult(samples, planned));
  const aerobic = $derived(planned.map((block) => aerobicStats(samples, block, session.ftpW)));
  const anyEnd = $derived(aerobic.some((a) => a.endHrBpm !== null));
  const anyDecoupling = $derived(aerobic.some((a) => a.decoupling !== null));

  function target(index: number): string {
    const steps = targetSteps(samples, planned[index], session.ftpW);
    return steps ? formatSteps(steps) : formatTarget(blocks[index], session.ftpW);
  }
</script>

{#if samples.length > 0}
  {#if ftpTest}<FtpResult result={ftpTest} />{/if}
  <RideSummary summary={summarize(toActivity(session, samples, 0))} weightKg={session.weightKg} />
  <RideChart {samples} {blocks} ftpW={session.ftpW} />
  <RideQuestions {session} {samples} />
  <div class="scroll">
    <table>
      <thead>
        <tr>
          <th>Zone</th><th>Block</th><th>Target</th><th>Length</th><th>Average</th>
          {#if anyEnd}<th>Last 4 min</th>{/if}
          {#if anyDecoupling}<th>Decoupling</th>{/if}
        </tr>
      </thead>
      <tbody>
        {#each blocks as block (block.index)}
          <tr>
            <td><ZoneChip {block} /></td>
            <td>{blockName(block)}</td>
            <td>{target(block.index)}</td>
            <td>{formatDuration(block.durationS)}</td>
            <td><BlockAverages {stats} index={block.index} /></td>
            {#if anyEnd}
              <td>{@render endOfBlock(aerobic[block.index])}</td>
            {/if}
            {#if anyDecoupling}
              <td>{@render drift(aerobic[block.index].decoupling)}</td>
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if anyDecoupling}
    <p class="hint">
      Decoupling: power per heartbeat lost from the first half to the second, without the first 10
      minutes. Under 5% is good.
    </p>
  {/if}
  <RideComparison {session} {samples} />
  {#if pauses.length > 0}
    <p>
      Paused {pauses.length === 1 ? 'once' : `${pauses.length} times`},
      {formatDuration(pauses.reduce((sum, p) => sum + p.lengthS, 0))} in total:
    </p>
    <ul>
      {#each pauses as { atS, blockIndex, blockOffsetS, lengthS } (atS)}
        <li>
          {formatDuration(lengthS)} at {formatDuration(atS)}, {blockName(blocks[blockIndex])}
          {#if blockOffsetS !== undefined}({formatDuration(blockOffsetS)} into the block){/if}
        </li>
      {/each}
    </ul>
  {/if}
{:else}
  <p>No data was recorded.</p>
{/if}

{#snippet endOfBlock({ endHrBpm, doubts }: AerobicStats)}
  {#if endHrBpm !== null}{endHrBpm.toFixed(1)} bpm{/if}
  {#if doubts.length > 0}<span class="doubt">{doubts.join(', ')}</span>{/if}
{/snippet}

{#snippet drift(decoupling: number | null)}
  {#if decoupling !== null}
    <span class={{ good: decoupling < 5 }}>{decoupling.toFixed(1)}%</span>
  {/if}
{/snippet}

<style>
  .doubt {
    color: var(--notice);
    font-size: 14px;
  }

  .good {
    color: var(--ok);
  }

  .hint {
    color: var(--muted);
    font-size: 14px;
  }

  p,
  ul {
    margin: 8px 0;
  }

  ul {
    columns: 340px;
    padding-left: 20px;
  }

  table {
    border-collapse: collapse;
  }

  th,
  td {
    padding: 6px 24px 6px 0;
    border-bottom: 1px solid var(--border);
    text-align: left;
  }

  th {
    color: var(--muted);
    font-size: 13px;
  }
</style>
