<script lang="ts" setup>
import type { ToasterProps } from "vue-sonner"
import { CircleCheckIcon, Crown, Loader2Icon, OctagonXIcon, TriangleAlertIcon, XIcon } from "lucide-vue-next"
import { Toaster as Sonner } from "vue-sonner"
import { computed } from "vue"
import { cn } from "@/lib/utils"

const props = defineProps<ToasterProps>()

const mergedToastOptions = computed(() => ({
  ...props.toastOptions,
  classes: {
    toast: 'group toast !bg-background/80 !backdrop-blur-2xl !border-white/10 !shadow-2xl !rounded-2xl !p-6 !gap-4 !flex !items-center',
    title: '!text-foreground !font-bold !text-[15px] !tracking-tight !font-sans',
    description: '!text-foreground/60 !font-medium !text-[13px] !leading-relaxed',
    actionButton: 'group-[.toast]:!bg-brand group-[.toast]:!text-white group-[.toast]:!rounded-full group-[.toast]:!px-6 group-[.toast]:!h-10 group-[.toast]:!font-black group-[.toast]:!text-[11px] group-[.toast]:!tracking-[0.1em] group-[.toast]:!uppercase group-[.toast]:hover:brightness-110 group-[.toast]:!transition-all group-[.toast]:!shadow-[0_4px_20px_rgba(255,0,85,0.3)]',
    cancelButton: 'group-[.toast]:!bg-foreground/5 group-[.toast]:!text-foreground/50',
    ...props.toastOptions?.classes,
  },
}))
</script>

<template>
  <Sonner
    v-bind="props"
    :class="cn('toaster group', props.class)"
    :style="{
      '--normal-bg': 'var(--background)',
      '--normal-text': 'var(--foreground)',
      '--normal-border': 'var(--border)',
      '--border-radius': 'var(--radius)',
    }"
    position="top-center"
    :toast-options="mergedToastOptions"
  >
    <template #success-icon>
      <CircleCheckIcon class="size-5 text-emerald-500" />
    </template>
    <template #info-icon>
      <div class="bg-brand/10 p-2 rounded-xl">
        <Crown class="size-5 text-brand" />
      </div>
    </template>
    <template #warning-icon>
      <TriangleAlertIcon class="size-5 text-amber-500" />
    </template>
    <template #error-icon>
      <OctagonXIcon class="size-5 text-red-500" />
    </template>
    <template #loading-icon>
      <div>
        <Loader2Icon class="size-5 animate-spin text-brand" />
      </div>
    </template>
    <template #close-icon>
      <XIcon class="size-4 opacity-50 hover:opacity-100 transition-opacity" />
    </template>
  </Sonner>
</template>
