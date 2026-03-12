import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Song } from '@/api/types'

export const useFavoritesStore = defineStore('favorites', () => {
  const favoriteSongs = ref<Song[]>([])

  const isFavorite = (songId: string) => {
    return favoriteSongs.value.some(s => s.id === songId)
  }

  const toggleFavorite = (song: Song) => {
    const index = favoriteSongs.value.findIndex(s => s.id === song.id)
    if (index > -1) {
      favoriteSongs.value.splice(index, 1)
    } else {
      favoriteSongs.value.unshift(song)
    }
  }

  const removeFavorite = (songId: string) => {
    const index = favoriteSongs.value.findIndex(s => s.id === songId)
    if (index > -1) {
      favoriteSongs.value.splice(index, 1)
    }
  }

  return {
    favoriteSongs,
    isFavorite,
    toggleFavorite,
    removeFavorite
  }
}, {
  persist: true
})
