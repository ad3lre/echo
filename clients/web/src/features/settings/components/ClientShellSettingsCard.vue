<script setup lang="ts">
import { computed } from 'vue';
import {
  readUiShellPreference,
  switchUiShell,
  type UiShellId,
} from '@/features/settings/uiShellPreference';

const activeShell = computed<UiShellId>(() => readUiShellPreference());

function selectShell(shell: UiShellId) {
  if (shell === activeShell.value) return;
  switchUiShell(shell);
}
</script>

<template>
  <div class="settings-card rounded-2xl p-6">
    <div class="settings-label mb-2">Client shell</div>
    <p class="mb-4 text-sm text-muted">
      Switch between classic Echo and the modern React shell. Preference is
      saved for this browser.
    </p>
    <div class="flex flex-wrap gap-3">
      <button
        type="button"
        class="rounded-xl border px-4 py-3 text-sm font-semibold transition-colors"
        :class="
          activeShell === 'classic'
            ? 'border-indigo-500/40 bg-indigo-500/10 text-foreground'
            : 'border-border bg-scrim-1 text-muted hover:bg-glass-1'
        "
        @click="selectShell('classic')"
      >
        Classic
      </button>
      <button
        type="button"
        class="rounded-xl border px-4 py-3 text-sm font-semibold transition-colors"
        :class="
          activeShell === 'modern'
            ? 'border-indigo-500/40 bg-indigo-500/10 text-foreground'
            : 'border-border bg-scrim-1 text-muted hover:bg-glass-1'
        "
        @click="selectShell('modern')"
      >
        Modern
      </button>
    </div>
  </div>
</template>
