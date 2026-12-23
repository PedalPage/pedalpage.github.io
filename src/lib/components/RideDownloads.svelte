<script lang="ts">
  import { buildRideFile, type RideFormat } from '#lib/core/export/ride-file';
  import type { RecordedSample, RecordedSession } from '#lib/core/recording';
  import { download } from '#lib/services/files';
  import { simulated } from '#lib/simulator';

  let { session, samples }: { session: RecordedSession; samples: RecordedSample[] } = $props();

  function save(format: RideFormat) {
    // The offset of the ride's own date, so a summer ride keeps its time in winter.
    const utcOffsetMinutes = -new Date(session.startedAt).getTimezoneOffset();
    const file = buildRideFile(session, samples, format, { utcOffsetMinutes, simulated });
    download(file.name, file.data, file.type);
  }
</script>

<p>
  <button onclick={() => save('fit')}>Download .fit</button>
  <button onclick={() => save('tcx')}>Download .tcx</button>
</p>
