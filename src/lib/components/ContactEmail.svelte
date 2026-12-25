<script lang="ts">
  // Encoded and shown on request only, so that spam bots do not find it in the page or the code.
  const encoded = 'cGVkYWxwYWdlLmdpdGh1Yi5pb0BnbWFpbC5jb20=';
  let address = $state('');
</script>

{#if address}
  <a href="mailto:{address}">{address}</a>
{:else}
  <button type="button" onclick={() => (address = atob(encoded))}>Show the email address</button>
{/if}
