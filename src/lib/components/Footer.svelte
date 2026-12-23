<script lang="ts">
  import { resolve } from '$app/paths';
</script>

<footer>
  <a href={resolve('/about')}>About</a>
  <a href={resolve('/privacy')}>Privacy</a>
  <a href={resolve('/terms')}>Terms</a>
</footer>

<style>
  footer {
    display: flex;
    gap: 20px;
    margin-top: 24px;
    padding: 12px 16px;
    border-top: 1px solid var(--border);
    color: var(--muted);
    font-size: 15px;
  }
</style>
