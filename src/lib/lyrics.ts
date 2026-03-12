export interface LyricLine {
  time: number;
  text: string;
}

/**
 * Parses a standard LRC format string into an array of LyricLine objects.
 * Standard format: [mm:ss.xx] Lyric text
 * @param lrc Raw LRC string
 * @returns Array of LyricLine
 */
export function parseLRC(lrc: string): LyricLine[] {
  const lines = lrc.split('\n');
  const result: LyricLine[] = [];
  const timeRegex = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/;

  for (const line of lines) {
    const match = timeRegex.exec(line);
    if (match && match[1] && match[2] && match[3]) {
      const minutes = parseInt(match[1]);
      const seconds = parseInt(match[2]);
      const milliseconds = parseInt(match[3].padEnd(3, '0'));
      const time = minutes * 60 + seconds + milliseconds / 1000;
      const text = line.replace(timeRegex, '').trim();
      
      // Skip empty lyrics but keep "instrumental" indicators if they exist
      if (text || line.includes(']')) {
        result.push({ time, text });
      }
    }
  }

  // Sort by time just in case the LRC is out of order
  return result.sort((a, b) => a.time - b.time);
}
