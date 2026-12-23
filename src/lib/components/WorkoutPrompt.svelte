<script lang="ts">
  const PROMPT = `Write an indoor cycling workout as a Zwift .zwo file.

My goal: [sweet spot, 60 minutes, medium hard]

Rules:
- Valid XML: <workout_file> with <author>, <name>, <description>, <sportType>bike</sportType> and <workout>.
- Use only these blocks: Warmup, SteadyState, IntervalsT, Cooldown, FreeRide.
- Durations are in seconds. Power is a fraction of FTP: 0.90 means 90%.
- Warmup and Cooldown use PowerLow and PowerHigh, SteadyState uses Power.
- IntervalsT uses Repeat, OnDuration, OffDuration, OnPower, OffPower.
- Add Cadence where it matters, and CadenceResting for the easy parts.
- Put short messages inside blocks: <textevent timeoffset="0" message="..."/>
- Start with a warm-up, end with a cool-down, and check that the blocks add up to the length I asked for.

Give me the file to download as workout.zwo, or only the XML.`;

  let status = $state('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(PROMPT);
      status = 'Copied.';
    } catch {
      status = 'Copying did not work. Select the text and copy it.';
    }
  }
</script>

<div class="prompt">
  <pre>{PROMPT}</pre>
  <button onclick={copy}>Copy the prompt</button>
  <span role="status">{status}</span>
</div>

<style>
  .prompt {
    max-width: 760px;
    margin: 16px 0;
    padding: 18px 20px;
    border: 1px solid var(--border);
    border-radius: 14px;
    background: var(--bg);
  }

  pre {
    margin: 0 0 14px;
    font-family: ui-monospace, Consolas, monospace;
    font-size: 15px;
    line-height: 1.5;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  span {
    margin-left: 10px;
  }
</style>
