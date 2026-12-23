<script lang="ts">
  import { SITE_URL } from '#lib/links';

  interface Props {
    title: string;
    description: string;
    /** Address of the page below the site's own. */
    path: string;
  }
  let { title, description, path }: Props = $props();
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href="{SITE_URL}/{path}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="PedalPage" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content="{SITE_URL}/{path}" />
  <meta property="og:image" content="{SITE_URL}/landing/share.png" />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>
