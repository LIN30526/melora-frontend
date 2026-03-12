import { ref } from 'vue'

// Custom lightweight color extractor using Canvas
const getAverageColor = (imgEl: HTMLImageElement): [number, number, number] => {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) return [20, 20, 20]
  
  const width = canvas.width = imgEl.naturalWidth || imgEl.width || 100
  const height = canvas.height = imgEl.naturalHeight || imgEl.height || 100
  context.drawImage(imgEl, 0, 0, width, height)
  
  try {
    const data = context.getImageData(0, 0, width, height).data
    let r = 0, g = 0, b = 0
    let count = 0
    // Skip pixels for performance
    for (let i = 0, len = data.length; i < len; i += 40) {
      r += data[i] ?? 0
      g += data[i + 1] ?? 0
      b += data[i + 2] ?? 0
      count++
    }
    return [Math.floor(r / count), Math.floor(g / count), Math.floor(b / count)]
  } catch (e) {
    // Fallback if cross-origin canvas read fails
    return [20, 20, 20]
  }
}

const colorCache = new Map<string, { dominant: string; accent: string }>()

export function useDynamicTheme() {
  const currentThemeColor = ref('rgba(255, 0, 85, 0.1)') // 默认品牌主题色 (暗色调)
  const currentAccentColor = ref('rgba(138, 43, 226, 0.1)') // 默认辅助色 (紫红色)

  const getColorsOnly = (imageUrl: string) => {
    if (colorCache.has(imageUrl)) {
      return Promise.resolve(colorCache.get(imageUrl)!)
    }

    return new Promise<{ dominant: string; accent: string }>((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'Anonymous'
      
      img.onload = () => {
        try {
          // 提取主色
          const dominantColor = getAverageColor(img)
          
          // 根据主色计算一个稍微偏移的辅色
          const accentColor = [
            Math.min(255, dominantColor[0] + 40),
            Math.max(0, dominantColor[1] - 20),
            Math.min(255, dominantColor[2] + 50)
          ]
          
          const darken = (rgb: number[], amount: number = 0.6) => {
             return rgb.map(c => Math.round(c * amount))
          }
          
          const darkDominant = darken(dominantColor, 0.4)
          const darkAccent = darken(accentColor, 0.3)

          const dominantRgba = `rgba(${darkDominant[0] ?? 20}, ${darkDominant[1] ?? 20}, ${darkDominant[2] ?? 20}, 0.5)`
          const accentRgba = `rgba(${darkAccent[0] ?? 20}, ${darkAccent[1] ?? 20}, ${darkAccent[2] ?? 20}, 0.4)`

          const result = { dominant: dominantRgba, accent: accentRgba }
          colorCache.set(imageUrl, result)
          resolve(result)
        } catch (error) {
          console.error('Error extracting color:', error)
          reject(error)
        }
      }

      img.onerror = (err) => {
        console.error('Failed to load image for color extraction', err)
        reject(err)
      }

      img.src = imageUrl + (imageUrl.includes('?') ? '&' : '?') + 'not-from-cache-please'
    })
  }

  const setGlobalThemeFromImage = async (imageUrl: string) => {
    try {
      const colors = await getColorsOnly(imageUrl)
      currentThemeColor.value = colors.dominant
      currentAccentColor.value = colors.accent
      document.documentElement.style.setProperty('--color-dynamic-main', colors.dominant)
      document.documentElement.style.setProperty('--color-dynamic-accent', colors.accent)
    } catch (e) {
      console.warn('Failed to set global theme', e)
    }
  }

  const resetTheme = () => {
    currentThemeColor.value = 'rgba(255, 0, 85, 0.1)'
    currentAccentColor.value = 'rgba(138, 43, 226, 0.1)'
    document.documentElement.style.removeProperty('--color-dynamic-main')
    document.documentElement.style.removeProperty('--color-dynamic-accent')
  }

  return {
    currentThemeColor,
    currentAccentColor,
    getColorsOnly,
    setGlobalThemeFromImage,
    resetTheme
  }
}
